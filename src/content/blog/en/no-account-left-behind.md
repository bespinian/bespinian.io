---
title: "No Account Left Behind: Automating Cross-Account Observability in AWS"
author: Denis Kovachevich
pubDate: 2025-12-15
tags:
  [
    "aws-organizations",
    "aws-cloudwatch",
    "aws-oam",
    "aws-stacksets",
    "aws-multiaccount",
    "terraform",
  ]
description:
  "Learn how AWS OAM, StackSets, and Delegated Administration enable fully
  automated cross-account observability across all your AWS workload accounts."
image: ../../../assets/blog/lighthouse.jpg
---

_Updated December 2026 for current AWS behaviour and the reworked repository._

When you're running a multi-account AWS architecture, the question isn't if you
need centralized observability, it's how you'll achieve it without drowning in
manual configuration.

## Challenge

Adopting a multi-account strategy (like the AWS Landing Zone pattern) offers
great isolation and security, but it introduces significant operational
friction:

- **Data Fragmentation:** Telemetry is scattered across dozens of accounts,
  forcing engineers to context-switch between consoles to debug a single
  transaction.
- **Manual Overhead:** Every time a new workload account is created, an engineer
  must manually configure log subscriptions and permissions.
- **Scaling and Maintenance:** As enterprises scale to hundreds of accounts,
  ensuring every single one is correctly linked to the monitoring system becomes
  a governance nightmare.

## Solution

![Central Monitoring](../../../assets/blog/no-account-left-behind/central-monitoring.jpg)

The result is a unified "Single Pane of Glass" experience that allows us to view
logs, metrics, and traces across the entire organization from one place.

It comes with no additional infrastructure cost and zero manual setup for new
accounts.

CloudWatch offers
[three ways to monitor across accounts](https://docs.aws.amazon.com/AmazonCloudWatch/latest/monitoring/CloudWatch-Cross-Account-Methods.html):

| Option                                | How it works                                                            | Scope                          |
| ------------------------------------- | ----------------------------------------------------------------------- | ------------------------------ |
| **Cross-account observability (OAM)** | Shares metrics and logs in place; copies traces (first copy free)       | One Region                     |
| Cross-account cross-Region console    | Switches into source accounts through an IAM role                       | Metrics and traces, any Region |
| Centralization rules                  | Copy logs and metrics to a central account; storage is charged per copy | Any Region                     |

This post uses OAM: logs and metrics are not stored twice, traces are included,
and AWS recommends it within a Region.

> **Part 1 of a series.** Next:
> [Instrumenting AWS Workloads the OTel Way](/en/blog/instrumenting-aws-workloads-the-otel-way/).
>
> This post matches the tag
> [`v1.0-oam-foundation`](https://github.com/bespinian/aws-terraform-observability-bootstrap/tree/v1.0-oam-foundation)
> of the repository. Check out that tag to follow along: later parts restructure
> `03-workloads/`, so the workload paths below do not exist on `main`.

In this post, we will build a fully automated solution using:

- AWS Organizations for Organization structure.
- CloudWatch Observability Access Manager (OAM) for the cross-account data link.
- CloudFormation StackSets (Managed via Terraform) to automatically deploy the
  link to every new account.
- Sample Lambda workload that writes a log line. This will allow us to verify
  the end-to-end flow and query data in the central account immediately after a
  new account is created. The link already shares traces; the workloads start
  producing them in [part 2](/en/blog/instrumenting-aws-workloads-the-otel-way/)
  (OpenTelemetry).

> We will implement this using **Delegated Administration**, ensuring we don't
> need to use the Management account for daily operations.

## The "Coffee Shop" Architecture

We will follow the journey of a fictional "Coffee Shop" application with
multiple workloads deployed across separate AWS accounts.

Our Goal: To centralize logs, traces, and metrics into a dedicated Observability
Account automatically.

![AWS Architecture](../../../assets/blog/no-account-left-behind/aws-architecture.jpg)

The application consists of two core microservices:

- **Order Workload**: Handles customer orders
- **Barista Workload**: Processes coffee preparation

Each microservice runs in its own dedicated account to simulate a real-world
use-case scenario.

Our Organizational Unit (OU) structure looks like this:

```txt
AWS Organization (r-coffee)
│
├── workloads OU
│   ├── dev OU
│   │   ├── coffeeshop-order-dev
│   │   └── coffeeshop-barista-dev
│   ├── staging OU
│   │   ├── coffeeshop-order-staging    <-- (Added later to prove automation)
│   │   └── coffeeshop-barista-staging  <-- (Added later to prove automation)
│   └── prod OU
│       └── ...
│
└── shared-services OU
    └── observability (Delegated Admin) <-- The Central Monitoring Hub
```

We will start by deploying the infrastructure for the Dev workloads.

Once that is running, we will add the Staging accounts to demonstrate how the
system automatically detects, links, and ingests telemetry from new accounts.

## Bootstrap the AWS Organization

### Prerequisites

Get the code:

```shell
git clone https://github.com/bespinian/aws-terraform-observability-bootstrap.git
cd aws-terraform-observability-bootstrap
git checkout v1.0-oam-foundation  # the tag for this post
```

All paths below are relative to the repository root.

Tools on your machine:

- Terraform >= 1.11 (OpenTofu works too)
- AWS CLI v2
- Python >= 3.6, which the Lambda module uses to package the function code

Everything runs in `us-east-1`, and OAM works within one Region. To use another
one, change `region` in the `terraform.tfvars` of `01-org-bootstrap` and
`02-observability`, in the provider block of each workload root, and in every
`backend_override.tf`.

#### 1. AWS Organization Must Exist

Before running this Terraform configuration, you must create an AWS
Organization:

Follow the AWS documentation to create an organization:
https://docs.aws.amazon.com/organizations/latest/userguide/orgs_manage_org_create.html

#### 2. Enable CloudFormation StackSets Access

> Use management account administrator credentials

Activate trusted access between StackSets and Organizations, so the Delegated
Administrator (Observability account) can deploy StackSets to member accounts.

```shell
aws cloudformation activate-organizations-access
```

#### 3. Archive OU Must Exist (Required for Safe Teardown)

Terraform does not create or manage the Archive OU.

You must create it manually once, under the Root OU.

The Archive OU is used to move all workload accounts before destroying the
organization structure.

> Use management account administrator credentials

```shell
# Get your Root OU ID:
aws organizations list-roots
# Create the Archive OU:
aws organizations create-organizational-unit \
    --parent-id <root_id> \
    --name archive
```

#### 4. Enable Service Control Policies (SCPs)

Terraform reads the Organization through a data source, so it cannot enable
policy types itself.

Organizations created in the console after July 10, 2026 already have SCPs
enabled. Check first:

```shell
aws organizations list-roots
# Root ID:  "Id": "r-1234"
# Enabled:  "PolicyTypes": [{"Type": "SERVICE_CONTROL_POLICY", "Status": "ENABLED"}]
```

If `PolicyTypes` is empty (organization created with the CLI, or before that
date), enable them:

```shell
aws organizations enable-policy-type \
    --root-id <root_id> \
    --policy-type SERVICE_CONTROL_POLICY
```

> `PolicyTypeAlreadyEnabledException` means SCPs were already enabled; ignore
> it.

### Terraform: chicken/egg problem

Terraform should keep its state in an S3 bucket, but that bucket is itself
created by Terraform. So the first apply runs with local state, and the state
moves into the bucket afterwards.

1. Run the initial deployment. No backend is configured, so the state is stored
   locally.

   ```shell
   cd 01-org-bootstrap
   cp terraform.tfvars.example terraform.tfvars
   # update terraform.tfvars: every account needs its own root email,
   # and archive_ou_id is the OU ID from prerequisite 3
   terraform init
   terraform plan
   terraform apply
   ```

   Terraform creates:
   - **Organizational Units (OUs)**: Separate OUs for workloads and shared
     services
   - **3 AWS Accounts**: One observability account + Two workload accounts
     (order, barista) in dev environment
   - **Delegated Administration**: Grants the observability account permission
     to deploy StackSets across all workload accounts
   - **Service Control Policy (SCP)**: Restricts StackSet execution roles to the
     workloads OU only
   - **S3 bucket**: For storing the terraform state

2. Add the S3 backend. Every root ships a `backend_override.tf.example`:

   ```shell
   cp backend_override.tf.example backend_override.tf
   # set 'bucket' to the tf_state_bucket_name output, e.g. org-state-123456789012
   terraform init -migrate-state
   ```

   Terraform merges `backend_override.tf` into the configuration. The file is
   gitignored, so your account ID stays out of the repository.

   Terraform asks `Do you want to copy existing state to the new backend?` Type
   `yes`.

3. Confirm with `terraform plan`: it reports `No changes`. The local
   `terraform.tfstate` and `terraform.tfstate.backup` are no longer used and can
   be deleted.

> Result: Our state is now securely stored in S3 with locking enabled.

### Overview of the AWS Organizational Units

In the previous Terraform run, we established a clean, scalable hierarchy.

Rather than placing all accounts in the Root, we created a structure designed
for security isolation and automated targeting.

![AWS Organization](../../../assets/blog/no-account-left-behind/aws-organization.jpg)

### Delegated Administration

Delegated administration allows you to assign specific AWS Organization-wide
responsibilities to a trusted member account instead of relying on the
management account.

This reduces risk and operational overhead by following the principle of least
privilege: only the delegated account receives the permissions needed for its
function.

In this architecture, the `Observability` account is the delegated administrator
for CloudFormation StackSets.

It can manage StackSet deployments into `workload` accounts, while having no
ability to deploy into accounts outside the workloads OU.

This ensures controlled, auditable automation without exposing high-risk
privileges in the management account.

```hcl
resource "aws_organizations_delegated_administrator" "stacksets" {
  account_id        = aws_organizations_account.observability.id
  service_principal = "member.org.stacksets.cloudformation.amazonaws.com"
}
```

### Security Hardening with SCPs

Delegated administration empowers the Observability account to manage
CloudFormation StackSets across the organization, but we must ensure this power
is limited to the correct OU.

A Service Control Policy (SCP) acts as an organizational guardrail that prevents
StackSet execution roles from being used in accounts outside the workloads OU,
such as `shared-services`.

This SCP denies any CloudFormation actions performed by the service-managed
StackSets execution role unless the target account is inside the Workloads OU.
This ensures that delegated automation cannot accidentally modify shared
services.

> SCPs do not apply to the management account.

```hcl
  # Block Service-Managed StackSets (the automation role) from running outside the Workloads OU.
  statement {
    sid       = "DenyStackSetExecOutsideWorkloads"
    effect    = "Deny"
    actions   = ["cloudformation:*"]
    resources = ["*"]

    # Target the auto-generated StackSet roles
    condition {
      test     = "StringLike"
      variable = "aws:PrincipalArn"
      values   = ["arn:aws:iam::*:role/stacksets-exec-*"]
    }

    # Exception: Allow if the account is in the Workloads OU path
    condition {
      test     = "ForAnyValue:StringNotLike"
      variable = "aws:PrincipalOrgPaths"
      values = [
        "${data.aws_organizations_organization.main.id}/${data.aws_organizations_organization.main.roots[0].id}/${aws_organizations_organizational_unit.workloads.id}/*"
      ]
    }
  }
```

## Setup Central Observability Account

Next, we will set up CloudWatch Observability Access Manager (OAM) in the
central observability account and automatically deploy OAM links to all workload
accounts using CloudFormation StackSets.

### Prerequisites

- Organization Bootstrap `01-org-bootstrap` Must Be Deployed
- Get Required Values from Bootstrap, will be used in
  `02-observability/terraform.tfvars`
  ```shell
  cd 01-org-bootstrap
  terraform output workloads_ou_id
  ```

### Initialize and Apply

This configuration must be applied with credentials for the
`observability account`, not the `management` account.

```shell
cd 02-observability
cp terraform.tfvars.example terraform.tfvars
terraform init
terraform plan
terraform apply
```

This will:

- Create the OAM Sink in the observability account
- Attach a sink policy that:
  - Allows `oam:CreateLink` and `oam:UpdateLink`
  - Restricts principals to accounts whose `aws:PrincipalOrgPaths` match the
    Workloads OU path
  - Limits allowed resource types to Metrics, Logs, and Traces
- Create a CloudFormation StackSet that:
  - Uses `permission_model = "SERVICE_MANAGED"`
  - Uses `call_as = "DELEGATED_ADMIN"`
  - Deploys an `AWS::Oam::Link` resource in each workload account
- Create StackSet instances targeting the Workloads OU with auto-deployment
  enabled

```hcl
resource "aws_cloudformation_stack_set" "oam_links" {
  name             = "observability-oam-links"
  permission_model = "SERVICE_MANAGED"
  call_as          = "DELEGATED_ADMIN"

  auto_deployment {
    enabled                          = true
    retain_stacks_on_account_removal = false
  }
  # ...
}

resource "aws_cloudformation_stack_set_instance" "workloads_ou" {
  stack_set_name = aws_cloudformation_stack_set.oam_links.name
  call_as        = "DELEGATED_ADMIN"

  deployment_targets {
    organizational_unit_ids = [var.workloads_ou_id]
  }
  # ...
}
```

`auto_deployment` together with the OU target is what makes every account
created under `workloads` receive the link.

### Verify Deployment

After deployment, use the verification commands from the Terraform outputs:

```shell
terraform output verification_commands
```

- `list_attached_links` command should return `coffeeshop-order-dev` and
  `coffeeshop-barista-dev`
- `list_sinks` command should return `central-observability-sink`

### Migrate Terraform state to S3

See [Terraform: chicken/egg problem](#terraform-chickenegg-problem)

## Deploying Coffee Shop Microservices

With Organization infrastructure initialized and our Cross-Account Observability
automation listening for new accounts, it is time to deploy the actual "Coffee
Shop" Microservices.

### Workloads Directory Structure

```txt
03-workloads/
├── coffeeshop-order/
│   ├── dev/
│   ├── staging/
├── coffeeshop-barista/
│   ├── dev/
│   ├── staging/
└── modules/
    └── serverless-app/
```

### Workload Dev Deployment

- coffeeshop-order-dev

  > Use coffeeshop-order-dev administrator account credentials

  ```shell
  cd 03-workloads/coffeeshop-order/dev
  terraform init
  terraform plan
  terraform apply
  ```

- coffeeshop-barista-dev
  > Use coffeeshop-barista-dev administrator account credentials
  ```shell
  cd 03-workloads/coffeeshop-barista/dev
  terraform init
  terraform plan
  terraform apply
  ```

#### Migrate Terraform state to S3

See [Terraform: chicken/egg problem](#terraform-chickenegg-problem)

### Testing Lambda Functions

Once deployed, you can invoke the Lambda functions to generate logs:

#### Test coffeeshop-order-dev Lambda

```shell
aws lambda invoke \
    --function-name coffeeshop-order-dev \
    /dev/stdout
```

#### Test coffeeshop-barista-dev Lambda

```shell
aws lambda invoke \
    --function-name coffeeshop-barista-dev \
    /dev/stdout
```

### Verifying Logs in Observability Account

After invoking the Lambda functions, logs will be available in the observability
account.

> A newly linked account's log groups can take several minutes to become
> readable there.

In the console of the observability account, open CloudWatch > Logs > Log
groups:

![observability-account-dev-log-groups](../../../assets/blog/no-account-left-behind/observability-account-dev-log-groups.jpg)

Or check from the CLI:

> Use observability account administrator credentials

```shell
aws logs describe-log-groups \
    --include-linked-accounts \
    --log-group-name-prefix /aws/lambda/coffeeshop \
    --query 'logGroups[].logGroupArn'
```

It returns one log group ARN per workload account, each with that account's ID.

## Automatically Monitor new accounts within the workload OU

### Add Staging Organizational Unit and AWS Accounts

Update `01-org-bootstrap/terraform.tfvars`.

Add a `staging` line with its root email to each workload in
`workload_accounts`:

```hcl
workload_accounts = {
  coffeeshop = {
    order = {
      dev     = "aws-coffeeshop-order-dev@example.com"
      staging = "aws-coffeeshop-order-staging@example.com"
    }
    barista = {
      dev     = "aws-coffeeshop-barista-dev@example.com"
      staging = "aws-coffeeshop-barista-staging@example.com"
    }
  }
}
```

> Use management account administrator credentials

```shell
cd 01-org-bootstrap
terraform init
terraform plan
terraform apply
```

This will create Staging OU and AWS Accounts as follows:

```txt
AWS Organization (r-coffee)
│
├── workloads OU
│   ├── dev OU
│   │   ├── coffeeshop-order-dev
│   │   └── coffeeshop-barista-dev
│   ├── staging OU
│   │   ├── coffeeshop-order-staging
│   │   └── coffeeshop-barista-staging
│   └── prod OU
│       └── ...
│
└── shared-services OU
    └── observability (Delegated Admin) <-- The Central Monitoring Hub
```

### Verify the new accounts were linked automatically

Nothing was applied in `02-observability`. A few minutes after the accounts are
created, the StackSet has deployed the link to each of them.

> Use observability account administrator credentials

```shell
cd 02-observability
terraform output verification_commands
```

- `list_attached_links` command should now also return
  `coffeeshop-order-staging` and `coffeeshop-barista-staging`

### Workload Staging Deployment

- coffeeshop-order-staging

  > Use coffeeshop-order-staging administrator account credentials

  ```shell
  cd 03-workloads/coffeeshop-order/staging
  terraform init
  terraform plan
  terraform apply
  ```

- coffeeshop-barista-staging
  > Use coffeeshop-barista-staging administrator account credentials
  ```shell
  cd 03-workloads/coffeeshop-barista/staging
  terraform init
  terraform plan
  terraform apply
  ```

#### Migrate Terraform state to S3

See [Terraform: chicken/egg problem](#terraform-chickenegg-problem)

Once deployed, you can invoke the Lambda functions to generate logs:

#### Test coffeeshop-order-staging Lambda

```shell
aws lambda invoke \
    --function-name coffeeshop-order-staging \
    /dev/stdout
```

#### Test coffeeshop-barista-staging Lambda

```shell
aws lambda invoke \
    --function-name coffeeshop-barista-staging \
    /dev/stdout
```

### Verify Dev and Staging Logs in Central Observability Account

![observability-account-staging-log-groups](../../../assets/blog/no-account-left-behind/observability-account-staging-log-groups.jpg)

The `describe-log-groups` command from
[Verifying Logs in Observability Account](#verifying-logs-in-observability-account)
now also returns the staging log groups.

## Cleanup

- Delete coffeeshop-order-dev Resources:
  > Use coffeeshop-order-dev administrator account credentials
  ```shell
  cd 03-workloads/coffeeshop-order/dev/

  # migrate terraform state to local
  rm backend_override.tf
  terraform init -migrate-state

  # run
  terraform destroy
  ```
- Repeat the same commands for
  - `03-workloads/coffeeshop-order/staging/`
  - `03-workloads/coffeeshop-barista/dev/`
  - `03-workloads/coffeeshop-barista/staging/`
- Delete Observability Resources:

  > Use observability account administrator credentials

  ```shell
  cd 02-observability

  # migrate terraform state to local
  rm backend_override.tf
  terraform init -migrate-state

  # run
  terraform destroy
  ```

- Close AWS Accounts and Delete Organizational Units:

  > Use management account administrator credentials

  > Quota: 250 account closures per 30 days (organizations under 1,250
  > accounts), three in progress at a time.
  >
  > A closed account counts against the account quota (default 10) until it is
  > permanently closed, about 90 days later.
  >
  > The root email of a closed account cannot be reused for a new account.

  ```shell
  cd 01-org-bootstrap

  # Move all workload + observability accounts to archive OU
  terraform apply -var archive_accounts=true

  # migrate terraform state to local
  rm backend_override.tf
  terraform init -migrate-state

  # review what will be closed and deleted, then run
  terraform plan -destroy
  terraform destroy
  ```

## Key Takeaways

- **Delegated administration** lets you manage observability without management
  account credentials
- **Service-managed StackSets** eliminate IAM role boilerplate
- **SCPs** provide guardrails to prevent misconfiguration
- **OAM** shares logs and metrics in place and copies traces to the monitoring
  account; the first trace copy is free
- **Infrastructure as Code** makes this pattern repeatable and testable

## Git Repository

[aws-terraform-observability-bootstrap](https://github.com/bespinian/aws-terraform-observability-bootstrap),
tag
[`v1.0-oam-foundation`](https://github.com/bespinian/aws-terraform-observability-bootstrap/tree/v1.0-oam-foundation).

Interested in a similar setup? Check out our
[Serverless Application Acceleration](/en/services/serverless-application-acceleration/?utm_source=bespinian_blog&utm_medium=blog&utm_campaign=no_account_left_behind).
