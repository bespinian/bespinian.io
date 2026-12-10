---
title: "Instrumenting AWS Workloads the OTel Way"
author: Denis Kovachevich
pubDate: 2026-12-15
tags:
  [
    "opentelemetry",
    "aws-lambda",
    "aws-xray",
    "aws-cloudwatch",
    "aws-sqs",
    "terraform",
  ]
description:
  "Instrument two Lambda services with OpenTelemetry, follow one order across an
  SQS queue and an account boundary, and find it again by its order ID."
image: ../../../assets/blog/coffee-handoff.jpg
draft: true
---

<!-- Remove "draft: true" and set pubDate when the post is ready. -->

In [No Account Left Behind](/en/blog/no-account-left-behind/) we linked every
workload account to a central Observability account. The accounts were
connected, but the workloads had little to say: one log line per invocation.

This post gives them something to say. We instrument the Coffee Shop with
OpenTelemetry and follow one order from the `order` service, across an SQS queue
and an account boundary, into the `barista` service.

## Challenge

Two Lambda functions in two accounts, connected only by a queue:

- **No traces:** each function logs its own run. Nothing ties two invocations to
  the same order.
- **No business metrics:** CloudWatch reports invocations and errors, not orders
  created or failed.
- **The queue hides the flow:** producer and consumer never call each other, so
  a service map shows two unrelated functions.
- **No way to find an order:** support asks "what happened to order X?", and the
  answer is spread over two accounts.

## Solution

![Architecture](../../../assets/blog/instrumenting-aws-workloads-the-otel-way/architecture.jpg)

We add the AWS Lambda Layer for OpenTelemetry to both functions and write the
business spans and metrics against the OpenTelemetry API. Each service records
its own trace, and X-Ray links the two across the queue.

At the end of this post, in the Observability account, you can:

- See the flow `order → SQS → barista` on the trace map.
- Open one order and see both services' work, as two linked traces, each in its
  own account.
- Find an order by its ID.
- Read custom metrics such as `orders.created`, split by coffee type.
- Read log lines that carry the trace ID.

The OAM link from part 1 carries all of it. Two things are added to it:
[Transaction Search](#transaction-search), which makes every span attribute
searchable, and the sharing of Application Signals services.

## What Changed Since Part 1

Two Python services replace the placeholder Lambda:

- `coffeeshop-order` creates an order and sends it to an SQS queue it owns.
- `coffeeshop-barista` is triggered by that queue and prepares the order.

```txt
03-workloads/
├── coffeeshop-order/
│   ├── coffeeshop_order/              # Lambda source
│   │   ├── handler.py                 # spans + metrics
│   │   └── tasks/send_order_to_queue_task.py  # sends the message
│   ├── terraform/                     # shared module: Lambda, SQS queue, DLQ
│   │   ├── dev/                       # root module for the dev account
│   │   └── staging/                   # root module for the staging account
│   ├── tests/
│   ├── build-uv-locked.sh             # builds lambda-deployment.zip
│   └── Justfile
└── coffeeshop-barista/
    ├── coffeeshop_barista/
    │   └── handler.py                 # one span per SQS message
    ├── terraform/
    │   ├── dev/
    │   └── staging/
    ├── tests/
    ├── build-uv-locked.sh
    └── Justfile
```

## The Lambda Layer for OpenTelemetry

AWS publishes two layer families for Python. We use the newer one, the
[AWS Lambda Layer for OpenTelemetry](https://aws-otel.github.io/docs/getting-started/lambda):

- It auto-instruments the function and the AWS SDK calls it makes.
- It has no Collector inside. Spans go to X-Ray through the agent that Lambda
  already runs, so there is no Collector configuration to ship.
- It supports Application Signals out of the box.

```hcl
locals {
  adot_layer_arn = "arn:aws:lambda:${data.aws_region.current.region}:615299751070:layer:AWSOpenTelemetryDistroPython:33"
}

module "lambda" {
  # ...
  layers = [local.adot_layer_arn]

  environment_variables = {
    AWS_LAMBDA_EXEC_WRAPPER = "/opt/otel-instrument"

    # Trace every invocation
    OTEL_TRACES_SAMPLER = "always_on"

    # Custom metrics as EMF log events, in a namespace named after the function
    OTEL_METRICS_EXPORTER           = "awsemf"
    OTEL_EXPORTER_OTLP_LOGS_HEADERS = "x-aws-metric-namespace=${local.function_name}"

    # Application logs as JSON records that carry traceId and spanId
    OTEL_LOGS_EXPORTER                               = "console"
    OTEL_PYTHON_LOGGING_AUTO_INSTRUMENTATION_ENABLED = "true"
  }

  tracing_mode                  = "Active"
  logging_log_format            = "JSON"
  logging_application_log_level = "INFO"

  attach_tracing_policy = true

  attach_policy = true
  policy        = "arn:aws:iam::aws:policy/CloudWatchLambdaApplicationSignalsExecutionRolePolicy"
}
```

| Setting                                              | Effect                                                              |
| ---------------------------------------------------- | ------------------------------------------------------------------- |
| `AWS_LAMBDA_EXEC_WRAPPER`                            | Starts the function through the layer: SDK and auto-instrumentation |
| `OTEL_TRACES_SAMPLER`                                | `always_on` traces every invocation. Use a ratio for real traffic   |
| `OTEL_METRICS_EXPORTER`                              | Without it, custom metrics are not exported at all                  |
| `OTEL_LOGS_EXPORTER` and the logging instrumentation | Log records gain `traceId` and `spanId`                             |
| Managed policy                                       | Lets the function write traces and Application Signals data         |

> Do not package the OpenTelemetry libraries into the deployment zip. The layer
> brings its own, and a second copy in the zip shadows them and breaks the cold
> start with an `ImportError`. In this repository they are development
> dependencies only, used by the tests.

## Custom Spans and Metrics

Auto-instrumentation covers the invocation and the SQS call. The business view
is added by hand, against the vendor-neutral OpenTelemetry API:

```python
from opentelemetry import metrics, trace

tracer = trace.get_tracer(__name__)
meter = metrics.get_meter(__name__)

orders_created_counter = meter.create_counter(
    name="orders.created",
    description="Number of orders created",
    unit="1",
)


def lambda_handler(event, _context):
    order_input = OrderInput(**event)

    with tracer.start_as_current_span("process_order") as span:
        order = process_order(order_input)

        span.set_attribute("order.id", order.id)
        span.set_attribute("order.type", order.type)
        span.set_attribute("order.size", order.size)
        # X-Ray indexes only the attributes listed here, which makes the
        # order ID a filter on the Traces page
        span.set_attribute("aws.xray.annotations", ["order.id"])

    orders_created_counter.add(
        1,
        attributes={
            "service": get_config().service_name,
            "order.type": order.type,
            "order.size": order.size,
        },
    )
```

The `aws.xray.annotations` line matters. Without it, X-Ray stores `order.id`
with the trace but does not index it, and a search for the order on the Traces
page returns nothing.

| Service   | Metric             | Counts                               |
| --------- | ------------------ | ------------------------------------ |
| `order`   | `orders.created`   | Orders created and sent to the queue |
| `order`   | `orders.error`     | Requests that failed                 |
| `barista` | `orders.processed` | Orders processed                     |
| `barista` | `orders.failed`    | Messages that failed and are retried |

## Crossing the Queue

Producer and consumer share only a message. How does the trace get across?

For SQS and Lambda, X-Ray does it without any code: it
[links](https://docs.aws.amazon.com/xray/latest/devguide/xray-tracelinking.html)
the trace of the sender to the trace of the Lambda invocation that received the
message. One order is then two traces, one per service, and the console shows
them together.

There is one catch. The link is carried by an SQS system attribute named
`AWSTraceHeader`, and with the OpenTelemetry layer that header names the `order`
**Lambda function**, not its call to SQS. The trace map then draws the link from
function to function and leaves the queue as a dead end.

### Producer: name the SQS call

A small hook fixes this. It is registered with botocore, which runs it after the
layer has opened the span for the SQS call, so the header names that span:

```python
from opentelemetry import trace
from opentelemetry.propagators.aws.aws_xray_propagator import (
    TRACE_HEADER_KEY,
    AwsXRayPropagator,
)

tracer = trace.get_tracer(__name__)


def set_aws_trace_header(params, **_):
    carrier = {}
    AwsXRayPropagator().inject(carrier)
    header = carrier.get(TRACE_HEADER_KEY)
    if header:
        params["MessageSystemAttributes"] = {
            "AWSTraceHeader": {"DataType": "String", "StringValue": header}
        }


def send_order_to_queue(order):
    client = get_sqs_client()
    client.meta.events.register(
        "before-parameter-build.sqs.SendMessage",
        set_aws_trace_header,
        unique_id="aws-trace-header",
    )

    with tracer.start_as_current_span("send_order_to_queue"):
        return client.send_message(
            QueueUrl=get_config().order_queue_url,
            MessageBody=order.to_message_body(),
        )
```

With the header naming the SQS call, the link starts at the SQS node, and the
map reads `order → SQS → barista`.

### Consumer: one span per message

The barista extracts nothing. Lambda has already linked the invocation to the
orders in the batch. The handler adds one span per message and puts the order ID
on it:

```python
for record in event.get("Records", []):
    with tracer.start_as_current_span("process_message") as span:
        span.set_attribute("message.id", record["messageId"])

        # Parsed inside the span, so an unreadable message fails the span
        order = Order.from_message_body(record["body"])
        span.set_attribute("order.id", order.id)
        span.set_attribute("aws.xray.annotations", ["order.id"])

        process_order_action(order)
```

One invocation receives up to 10 messages, each from a different order. That is
why the order ID belongs on the message span and not on the invocation.

> **Why not `traceparent`?** The W3C way is to write the
> [`traceparent`](https://www.w3.org/TR/trace-context/#traceparent-header)
> header into the message attributes and continue the same trace in the
> consumer. OpenTelemetry calls this
> [context propagation](https://opentelemetry.io/docs/concepts/context-propagation/).
> It works on AWS, and it is what you need when the consumer is not a Lambda
> function, or the backend is not X-Ray. We tried it here: X-Ray then draws a
> direct arrow from `order` to `barista` that bypasses the queue, and the trace
> view gets crowded as soon as orders share a batch. For SQS to Lambda, the
> built-in link gives the clearer picture with less code.

## Transaction Search

By default X-Ray lets you filter traces by a small set of fields plus the
annotations you declare. Transaction Search goes further: X-Ray writes every
span to a CloudWatch log group named `aws/spans`, and **every span attribute**
becomes searchable with a Logs Insights query.

It is an account setting. `02-observability` now enables it everywhere: in each
workload account through the StackSet from part 1, and in the Observability
account itself, so that the console there can search the spans of the linked
accounts.

```hcl
# In the StackSet template: runs in every workload account
TransactionSearchConfig = {
  Type      = "AWS::XRay::TransactionSearchConfig"
  DependsOn = "TransactionSearchLogsPolicy"
  Properties = {
    IndexingPercentage = var.trace_indexing_percentage
  }
}
```

```hcl
# In the Observability account
resource "aws_xray_trace_segment_destination" "cloudwatch_logs" {
  destination = "CloudWatchLogs"
}

resource "aws_xray_indexing_rule" "default" {
  name = "Default"

  rule {
    probabilistic {
      desired_sampling_percentage = var.trace_indexing_percentage
    }
  }
}
```

Both need a log resource policy that lets X-Ray write to `aws/spans`; it is in
the same file.

### What it costs

Transaction Search changes how tracing is billed, so check the numbers before
enabling it for real traffic:

- **Spans** are billed by the gigabyte ingested into `aws/spans`, at their own
  rate, separate from log ingestion.
- **Indexing:** 1% of spans are indexed as trace summaries at no extra charge. A
  higher percentage is billed per indexed span.
- **Retention** of `aws/spans` is 30 days by default.

This tutorial sets `trace_indexing_percentage = 100`, so that every order shows
up on the Traces page. With a handful of test orders that costs next to nothing.
For production traffic, start from the 1% default and see the
[CloudWatch pricing page](https://aws.amazon.com/cloudwatch/pricing/) for
current prices.

## Deploying

### Prerequisites

- [Part 1](/en/blog/no-account-left-behind/) is deployed: the Organization and
  `02-observability`.
- [uv](https://docs.astral.sh/uv/), [just](https://just.systems/) and `zip`, in
  addition to the tools from part 1.

All paths below are relative to the repository root. Everything runs in
`us-east-1`: the Region is a variable in `02-observability`, but it is set in
the provider block of each workload root, as in part 1.

### Coming from Part 1

The part 1 workloads are placeholders and live in a different directory layout.
Destroy them while you are still on the part 1 tag, as described in
[part 1's Cleanup](/en/blog/no-account-left-behind/#cleanup), but **only the
four `03-workloads` roots**. Keep the Organization and `02-observability`.

Then switch to this post's tag:

```shell
git fetch --tags
git checkout v2.0-otel
```

The old `dev` and `staging` folders directly under `03-workloads/coffeeshop-*`
stay on disk, because their local state and build files are not tracked. Once
the destroy has succeeded, delete them; the roots of this post are under
`terraform/`.

### Update the Observability Account

> Use observability account administrator credentials

```shell
cd 02-observability
terraform init -upgrade
terraform plan
terraform apply
```

`-upgrade` matters: the Transaction Search resources need version 6.46 or later
of the AWS provider, and a plain `init` keeps the version you locked in part 1.

This enables Transaction Search in all accounts and adds Application Signals
services to the OAM link. The StackSet update takes a minute or two.

### Run the Tests

No AWS access is needed.

```shell
cd 03-workloads/coffeeshop-order
just install
just test

cd ../coffeeshop-barista
just install
just test
```

### Deploy coffeeshop-order-dev

> Use coffeeshop-order-dev administrator account credentials

```shell
cd 03-workloads/coffeeshop-order

# Build lambda-deployment.zip with Lambda-compatible wheels
bash build-uv-locked.sh

cd terraform/dev
terraform init
terraform apply -var barista_account_id=<barista_dev_account_id>
```

`barista_account_id` goes into the queue's resource policy. The barista reads
the queue from another account, which SQS only permits when the queue allows
that account. To look the ID up, run this with coffeeshop-barista-dev
credentials:

```shell
aws sts get-caller-identity --query Account --output text
```

The barista needs the queue's ARN:

```shell
terraform output orders_queue_arn
```

### Deploy coffeeshop-barista-dev

> Use coffeeshop-barista-dev administrator account credentials

```shell
cd 03-workloads/coffeeshop-barista
bash build-uv-locked.sh

cd terraform/dev
terraform init
terraform apply -var orders_queue_arn=<orders_queue_arn>
```

To move the state of both roots into S3, see
[Terraform: chicken/egg problem](/en/blog/no-account-left-behind/#terraform-chickenegg-problem)
in part 1.

## Following One Order

### Place an order

> Use coffeeshop-order-dev administrator account credentials

```shell
aws lambda invoke \
    --function-name coffeeshop-order-dev \
    --payload '{"type": "latte", "size": "medium"}' \
    --cli-binary-format raw-in-base64-out \
    /dev/stdout
```

The `order_id` is inside the `body` of the response. Note it:

```json
{
  "statusCode": 200,
  "headers": { "Content-Type": "application/json" },
  "body": "{\"message\": \"Order created successfully\", \"order_id\": \"4c7a1af6-...\"}"
}
```

The rest of this section happens in the **Observability account**. Give the data
about a minute to arrive. Right after Transaction Search is first enabled, spans
can take up to 10 minutes to become searchable.

### The flow on the trace map

Open CloudWatch > Application Signals > Trace Map. The default time range is the
last 5 minutes.

![Trace map: order, SQS, barista](../../../assets/blog/instrumenting-aws-workloads-the-otel-way/trace-map-single-order.jpg)

Follow the top row to the right, then the dashed edge back to the bottom row:

- **Client → `coffeeshop-order-dev`:** the invocation, drawn as three nodes: the
  Lambda service (_Lambda Context_), the function (_Lambda Function_), and our
  code.
- **→ SQS:** the send call.
- **SQS ┄ `coffeeshop-barista-dev`:** the dashed edge is X-Ray's link. It starts
  at SQS because of the hook.
- **`coffeeshop-barista-dev`:** again three nodes, in the other account.
- **The second Client:** the barista's invocation is a trace of its own, so the
  map gives it its own caller. The dashed edge is what ties the two rows
  together.

Select the dashed edge. The panel names it a _Linked edge_ from SQS to
`coffeeshop-barista-dev` and charts the _received event age_: how long messages
waited in the queue. With a single order there is one value, so the chart is a
flat line; it becomes a distribution as orders come in.

![Received event age](../../../assets/blog/instrumenting-aws-workloads-the-otel-way/trace-map-received-event-age.jpg)

### Find the order by its ID

Open CloudWatch > Application Signals > Traces and run:

```txt
annotation[order.id] = "<order_id>"
```

![Traces filtered by order ID](../../../assets/blog/instrumenting-aws-workloads-the-otel-way/traces-filter-by-order-id.jpg)

Two traces come back: the order's, and the barista invocation that processed it.
Both carry the order ID, because both services set the annotation.

### Open the order's trace

Open the trace of `coffeeshop-order-dev`. The header says _This trace is part of
a linked set of traces_.

![Trace details: order trace and linked barista trace](../../../assets/blog/instrumenting-aws-workloads-the-otel-way/trace-details-order.jpg)

Each box is one trace. The left box is the order, ending at SQS. The right box
is the barista's invocation, joined by the dashed edge.

Below the map, the timeline lists the spans of both traces:

![Span timeline across both services](../../../assets/blog/instrumenting-aws-workloads-the-otel-way/trace-timeline-order.jpg)

- In the order's trace: `process_order` → `send_order_to_queue` → the SQS call.
- In the linked trace: `process_message` → `process_order_action`.

The gap between the two is the time the message spent in the queue, about 20
seconds in this run.

## How Batches Look

One order per invocation is the simple case. Now send five at once:

> Use coffeeshop-order-dev administrator account credentials

```shell
for i in 1 2 3 4 5; do
  aws lambda invoke \
      --function-name coffeeshop-order-dev \
      --payload '{"type": "latte", "size": "small"}' \
      --cli-binary-format raw-in-base64-out \
      /dev/null &
done; wait
```

Five orders produce five order traces. The number of barista traces depends on
how SQS batches the messages: an invocation takes up to 10 of them. In our run,
one barista invocation handled three orders. Yours will differ.

On the Traces page, find a `coffeeshop-barista-dev` trace that handled more than
one order and open it:

![A barista invocation linked to three orders](../../../assets/blog/instrumenting-aws-workloads-the-otel-way/trace-details-batch.jpg)

- **Stacked box:** the orders of the batch share one box, labelled _Linked
  traces. 3 traces_. The picture stays one line however large the batch.
- **Select trace:** picks one of the orders and shows its details.
- **In the timeline:** the invocation holds one `process_message` span per
  order. Their `order.id` annotation tells them apart.

Opened from the other side, an order from that batch looks exactly like the
single order before: its own trace and the one invocation that processed it.

## Searching Any Attribute

The annotation filter covers the order ID. For everything else there is
Transaction Search. Open CloudWatch > Logs > Logs Insights and select the
`aws/spans` log groups of **both workload accounts**. The Observability account
has an `aws/spans` log group of its own, which holds no workload spans; with
only that one selected, the query returns nothing.

```txt
fields @timestamp, traceId, name, attributes.order.type, attributes.order.size
| filter attributes.order.id = "<order_id>"
| sort @timestamp asc
```

> The console may open the newer _Log Analytics_ view, as in the screenshots
> here. It lists the selected log groups as `SOURCE` lines above the query; the
> query itself is the same.

![Transaction Search by order ID](../../../assets/blog/instrumenting-aws-workloads-the-otel-way/transaction-search-order-id.jpg)

Three spans carry the order ID: `process_order` in the order service, and
`process_message` and `process_order_action` in the barista.

Any attribute works the same way, for example all large lattes:
`filter attributes.order.type = "latte" and attributes.order.size = "large"`.

## Metrics and Logs

### Custom metrics

Open CloudWatch > Metrics > All metrics. Each function has a custom namespace
named after it: `coffeeshop-order-dev` and `coffeeshop-barista-dev`.

![orders.created by coffee type](../../../assets/blog/instrumenting-aws-workloads-the-otel-way/metrics-orders-created.jpg)

`order.type` and `order.size` are dimensions, next to `service`, so there is one
series per combination, and a spike can be traced to a kind of order. The
screenshot shows the orders of this walkthrough plus one small espresso, with
the series labels shortened by hand. From there, the Transaction Search query
above finds the orders behind it.

### Logs for one order

Both services log the order ID, so one query returns the log lines of an order
from both accounts. Open Logs Insights, select the two
`/aws/lambda/coffeeshop-*-dev` log groups and run:

```txt
fields @timestamp, @log, traceId, body
| filter @message like "<order_id>"
| sort @timestamp asc
```

![Log lines of one order from both accounts](../../../assets/blog/instrumenting-aws-workloads-the-otel-way/logs-by-order-id.jpg)

Each line appears twice. One is Lambda's own JSON record; it has its text in a
`message` field, so the `traceId` and `body` columns stay empty for it. The
other is written by the layer as an OpenTelemetry record, and that one carries
`traceId` and `spanId`.

The duplicate is expected: Lambda and the layer each write the same log call.
AWS documents this as the option with the best performance, and a separate log
group for the OpenTelemetry records as
[the alternative](https://aws-otel.github.io/docs/getting-started/lambda#logs-exporter).

The trace ID differs between the two services, because each has its own trace.
It is the ID from the Traces page without the leading `1-` and the dash, so a
log line leads straight to its trace, and a trace to its log lines.

## Cleanup

Destroy the barista before the order service: its trigger depends on the order
queue. `destroy` asks for the same variables as `apply`.

- Delete coffeeshop-barista-dev Resources:

  > Use coffeeshop-barista-dev administrator account credentials

  ```shell
  cd 03-workloads/coffeeshop-barista/terraform/dev

  # only if you moved the state to S3: migrate it back to local
  rm backend_override.tf
  terraform init -migrate-state

  # run
  terraform destroy -var orders_queue_arn=<orders_queue_arn>
  ```

- Delete coffeeshop-order-dev Resources:

  > Use coffeeshop-order-dev administrator account credentials

  ```shell
  cd 03-workloads/coffeeshop-order/terraform/dev

  # only if you moved the state to S3: migrate it back to local
  rm backend_override.tf
  terraform init -migrate-state

  # run
  terraform destroy -var barista_account_id=<barista_dev_account_id>
  ```

- Repeat both for the `staging` roots if you deployed them.
- Delete the Observability resources and the Organization as in
  [part 1's Cleanup](/en/blog/no-account-left-behind/#cleanup).

> Destroying `02-observability` does not switch Transaction Search off in the
> Observability account, and the `aws/spans` log groups remain; only their
> events expire with the retention. Accounts you close take both with them.

## Key Takeaways

- **One layer, no Collector:** the AWS Lambda Layer for OpenTelemetry
  instruments the function; a handful of environment variables configure it.
- **Mostly vendor-neutral code:** spans and metrics are written against the
  OpenTelemetry API. Only the annotation attribute and the trace-header hook are
  X-Ray-specific.
- **SQS to Lambda is linked for free:** two traces per order, shown together.
  One small hook puts the queue on the map.
- **Declare what you search for:** `aws.xray.annotations` makes the order ID a
  filter; Transaction Search covers every other attribute, at a price.
- **One span per message** keeps batches readable.
- **The OAM link from part 1** carries all of it to one account.

## Git Repository

[aws-terraform-observability-bootstrap](https://github.com/bespinian/aws-terraform-observability-bootstrap),
tag
[`v2.0-otel`](https://github.com/bespinian/aws-terraform-observability-bootstrap/tree/v2.0-otel).

Interested in a similar setup? Check out our
[Serverless Application Acceleration](/en/services/serverless-application-acceleration/?utm_source=bespinian_blog&utm_medium=blog&utm_campaign=instrumenting_aws_workloads_the_otel_way).
