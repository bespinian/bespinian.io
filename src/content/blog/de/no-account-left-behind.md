---
title:
  "No Account Left Behind: Cross-Account-Observability in AWS automatisieren"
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
  "Lerne, wie AWS OAM, StackSets und Delegated Administration eine vollständig
  automatisierte Cross-Account-Observability über all deine
  AWS-Workload-Accounts hinweg ermöglichen."
image: ../../../assets/blog/lighthouse.jpg
---

_Aktualisiert im Dezember 2026: an das aktuelle AWS-Verhalten und das
überarbeitete Repository angepasst._

Wenn du eine Multi-Account-AWS-Architektur betreibst, ist nicht die Frage, ob du
zentralisierte Observability brauchst – sondern wie du sie erreichst, ohne in
manueller Konfiguration zu versinken.

## Herausforderung

Eine Multi-Account-Strategie (wie das AWS-Landing-Zone-Pattern) bietet
hervorragende Isolation und Sicherheit, bringt aber erhebliche betriebliche
Reibung mit sich:

- **Datenfragmentierung:** Telemetrie liegt verstreut über Dutzende von
  Accounts, sodass Engineers zwischen Konsolen wechseln müssen, um eine einzige
  Transaktion zu debuggen.
- **Manueller Aufwand:** Jedes Mal, wenn ein neuer Workload-Account entsteht,
  muss jemand von Hand Log-Subscriptions und Berechtigungen konfigurieren.
- **Skalierung und Wartung:** Wenn Unternehmen auf Hunderte von Accounts
  wachsen, wird es zum Governance-Albtraum, sicherzustellen, dass wirklich jeder
  einzelne korrekt ans Monitoring-System angebunden ist.

## Lösung

![Zentrales Monitoring](../../../assets/blog/no-account-left-behind/central-monitoring.jpg)

Das Ergebnis ist ein einheitliches «Single Pane of Glass», mit dem wir Logs,
Metriken und Traces über die gesamte Organisation hinweg an einem Ort einsehen
können.

Es verursacht keine zusätzlichen Infrastrukturkosten und erfordert null
manuelles Setup für neue Accounts.

CloudWatch bietet
[drei Wege für accountübergreifendes Monitoring](https://docs.aws.amazon.com/AmazonCloudWatch/latest/monitoring/CloudWatch-Cross-Account-Methods.html):

| Option                                | Funktionsweise                                                                                             | Umfang                                |
| ------------------------------------- | ---------------------------------------------------------------------------------------------------------- | ------------------------------------- |
| **Cross-Account-Observability (OAM)** | Teilt Metriken und Logs, ohne sie zu kopieren; kopiert Traces (erste Kopie kostenlos)                      | Eine Region                           |
| Cross-Account-Cross-Region-Konsole    | Wechselt über eine IAM-Rolle in die Source Accounts                                                        | Metriken und Traces, beliebige Region |
| Centralization Rules                  | Kopieren Logs und Metriken in einen zentralen Account; erste Kopie kostenlos, Backup-Kopie kostenpflichtig | Beliebige Region                      |

Dieser Beitrag verwendet OAM: Logs und Metriken werden nicht doppelt
gespeichert, Traces sind dabei, und AWS empfiehlt es innerhalb einer Region.

> **Teil 1 einer Serie.** Weiter mit:
> [AWS-Workloads auf die OTel-Art instrumentieren](/de/blog/instrumenting-aws-workloads-the-otel-way/).
>
> Dieser Beitrag entspricht dem Tag
> [`v1.0-oam-foundation`](https://github.com/bespinian/aws-terraform-observability-bootstrap/tree/v1.0-oam-foundation)
> des Repositorys. Checke diesen Tag aus, um mitzumachen: Spätere Teile
> strukturieren `03-workloads/` um, die Workload-Pfade unten gibt es auf `main`
> also nicht.

In diesem Beitrag bauen wir eine vollständig automatisierte Lösung mit:

- AWS Organizations für die Organisationsstruktur.
- CloudWatch Observability Access Manager (OAM) für die
  Cross-Account-Datenverbindung.
- CloudFormation StackSets (über Terraform verwaltet), um den Link automatisch
  in jeden neuen Account auszurollen.
- Einem Lambda-Beispiel-Workload, der eine Logzeile schreibt. Damit können wir
  den End-to-End-Fluss verifizieren und unmittelbar nach dem Erstellen eines
  neuen Accounts Daten im zentralen Account abfragen. Der Link teilt Traces
  bereits; die Workloads erzeugen sie in
  [Teil 2](/de/blog/instrumenting-aws-workloads-the-otel-way/) (OpenTelemetry).

> Wir setzen das mit **Delegated Administration** um und stellen so sicher, dass
> wir den Management-Account nicht für den Tagesbetrieb brauchen.

## Die «Coffee Shop»-Architektur

Wir verfolgen den Weg einer fiktiven «Coffee Shop»-Applikation mit mehreren
Workloads, die über separate AWS-Accounts verteilt sind.

Unser Ziel: Logs, Traces und Metriken automatisch in einem dedizierten
Observability-Account zusammenzuführen.

![AWS-Architektur](../../../assets/blog/no-account-left-behind/aws-architecture.jpg)

Die Applikation besteht aus zwei zentralen Microservices:

- **Order Workload**: Verarbeitet Kundenbestellungen
- **Barista Workload**: Kümmert sich um die Kaffeezubereitung

Jeder Microservice läuft in seinem eigenen dedizierten Account, um ein
realitätsnahes Szenario zu simulieren.

Unsere Organizational-Unit-Struktur (OU) sieht so aus:

```txt
AWS Organization (r-coffee)
│
├── workloads OU
│   ├── dev OU
│   │   ├── coffeeshop-order-dev
│   │   └── coffeeshop-barista-dev
│   ├── staging OU
│   │   ├── coffeeshop-order-staging    <-- (später ergänzt, als Beweis für die Automatisierung)
│   │   └── coffeeshop-barista-staging  <-- (später ergänzt, als Beweis für die Automatisierung)
│   └── prod OU
│       └── ...
│
└── shared-services OU
    └── observability (Delegated Admin) <-- der zentrale Monitoring-Hub
```

Wir beginnen damit, die Infrastruktur für die Dev-Workloads zu deployen.

Sobald das läuft, fügen wir die Staging-Accounts hinzu, um zu zeigen, wie das
System neue Accounts automatisch erkennt, verbindet und deren Telemetrie
aufnimmt.

## Die AWS Organization bootstrappen

### Voraussetzungen

Hol dir den Code:

```shell
git clone https://github.com/bespinian/aws-terraform-observability-bootstrap.git
cd aws-terraform-observability-bootstrap
git checkout v1.0-oam-foundation  # der Tag zu diesem Beitrag
```

Alle Pfade unten sind relativ zum Repository-Root.

Tools auf deiner Maschine:

- Terraform >= 1.11 (OpenTofu funktioniert ebenfalls)
- AWS CLI v2
- Python >= 3.6; das Lambda-Modul paketiert damit den Funktionscode

Alles läuft in `us-east-1`, und OAM funktioniert innerhalb einer Region. Für
eine andere Region änderst du `region` in den `terraform.tfvars` von
`01-org-bootstrap` und `02-observability`, im Provider-Block jedes
Workload-Roots und in jedem `backend_override.tf`.

#### 1. Eine AWS Organization muss existieren

Bevor du diese Terraform-Konfiguration ausführst, musst du eine AWS Organization
erstellen:

Folge der AWS-Dokumentation, um eine Organization zu erstellen:
https://docs.aws.amazon.com/organizations/latest/userguide/orgs_manage_org_create.html

#### 2. Zugriff für CloudFormation StackSets aktivieren

> Verwende die Administrator-Credentials des Management-Accounts

Aktiviere den Trusted Access zwischen StackSets und Organizations, damit der
Delegated Administrator (Observability-Account) StackSets in Member Accounts
deployen kann.

```shell
aws cloudformation activate-organizations-access
```

#### 3. Die Archive-OU muss existieren (nötig für einen sicheren Rückbau)

Terraform erstellt und verwaltet die Archive-OU nicht.

Du musst sie einmalig manuell unter der Root-OU anlegen.

Die Archive-OU dient dazu, alle Workload-Accounts zu verschieben, bevor die
Organisationsstruktur zerstört wird.

> Verwende die Administrator-Credentials des Management-Accounts

```shell
# Root-OU-ID ermitteln:
aws organizations list-roots
# Die Archive-OU erstellen:
aws organizations create-organizational-unit \
    --parent-id <root_id> \
    --name archive
```

#### 4. Service Control Policies (SCPs) aktivieren

Terraform liest die Organization über eine Data Source und kann Policy-Typen
deshalb nicht selbst aktivieren.

Organizations, die nach dem 10. Juli 2026 in der Konsole erstellt wurden, haben
SCPs bereits aktiviert. Prüfe zuerst:

```shell
aws organizations list-roots
# Root-ID:   "Id": "r-1234"
# Aktiviert: "PolicyTypes": [{"Type": "SERVICE_CONTROL_POLICY", "Status": "ENABLED"}]
```

Ist `PolicyTypes` leer (Organization per CLI oder vor diesem Datum erstellt),
aktiviere sie:

```shell
aws organizations enable-policy-type \
    --root-id <root_id> \
    --policy-type SERVICE_CONTROL_POLICY
```

> `PolicyTypeAlreadyEnabledException` bedeutet, dass SCPs bereits aktiviert
> waren; ignoriere die Meldung.

### Terraform: Henne-Ei-Problem

Terraform soll seinen State in einem S3-Bucket ablegen, doch diesen Bucket
erstellt Terraform selbst. Der erste Apply läuft deshalb mit lokalem State, und
der State wandert danach in den Bucket.

1. Führe das initiale Deployment aus. Es ist kein Backend konfiguriert, der
   State liegt also lokal.

   ```shell
   cd 01-org-bootstrap
   cp terraform.tfvars.example terraform.tfvars
   # terraform.tfvars anpassen: Jeder Account braucht eine eigene Root-E-Mail,
   # und archive_ou_id ist die OU-ID aus Voraussetzung 3
   terraform init
   terraform plan
   terraform apply
   ```

   Terraform erstellt:
   - **Organizational Units (OUs)**: Separate OUs für Workloads und Shared
     Services
   - **3 AWS-Accounts**: Einen Observability-Account + zwei Workload-Accounts
     (Order, Barista) in der Dev-Umgebung
   - **Delegated Administration**: Gibt dem Observability-Account die
     Berechtigung, StackSets über alle Workload-Accounts hinweg zu deployen
   - **Service Control Policy (SCP)**: Beschränkt StackSet-Execution-Rollen
     ausschliesslich auf die Workloads-OU
   - **S3-Bucket**: Für die Ablage des Terraform-State

2. Füge das S3-Backend hinzu. Jedes Root bringt ein
   `backend_override.tf.example` mit:

   ```shell
   cp backend_override.tf.example backend_override.tf
   # 'bucket' auf den Output tf_state_bucket_name setzen, z.B. org-state-123456789012
   terraform init -migrate-state
   ```

   Terraform führt `backend_override.tf` mit der Konfiguration zusammen. Die
   Datei steht in `.gitignore`, deine Account-ID bleibt also ausserhalb des
   Repositorys.

   Terraform fragt `Do you want to copy existing state to the new backend?`
   Tippe `yes`.

3. Bestätige mit `terraform plan`: Es meldet `No changes`. Die lokalen Dateien
   `terraform.tfstate` und `terraform.tfstate.backup` werden nicht mehr
   verwendet und können gelöscht werden.

> Ergebnis: Unser State liegt jetzt sicher in S3, mit aktiviertem Locking.

### Überblick über die AWS Organizational Units

Im vorherigen Terraform-Durchlauf haben wir eine saubere, skalierbare Hierarchie
erstellt.

Statt alle Accounts im Root zu halten, haben wir eine Struktur geschaffen, die
auf Sicherheitsisolation und automatisiertes Targeting ausgelegt ist.

![AWS Organization](../../../assets/blog/no-account-left-behind/aws-organization.jpg)

### Delegated Administration

Delegated Administration erlaubt dir, bestimmte organisationsweite
Verantwortlichkeiten an einen vertrauenswürdigen Member Account zu übertragen,
statt auf den Management-Account angewiesen zu sein.

Das senkt Risiko und Betriebsaufwand, weil es dem Prinzip der geringsten Rechte
folgt: Nur der delegierte Account erhält die für seine Funktion nötigen
Berechtigungen.

In dieser Architektur ist der `Observability`-Account der Delegated
Administrator für CloudFormation StackSets.

Er kann StackSet-Deployments in `workload`-Accounts verwalten, hat aber keine
Möglichkeit, in Accounts ausserhalb der Workloads-OU zu deployen.

Das sorgt für kontrollierte, auditierbare Automatisierung, ohne
Hochrisiko-Privilegien im Management-Account offenzulegen.

```hcl
resource "aws_organizations_delegated_administrator" "stacksets" {
  account_id        = aws_organizations_account.observability.id
  service_principal = "member.org.stacksets.cloudformation.amazonaws.com"
}
```

### Security-Hardening mit SCPs

Delegated Administration befähigt den Observability-Account, CloudFormation
StackSets organisationsweit zu verwalten – wir müssen aber sicherstellen, dass
diese Macht auf die richtige OU beschränkt bleibt.

Eine Service Control Policy (SCP) wirkt als organisatorische Leitplanke, die
verhindert, dass StackSet-Execution-Rollen in Accounts ausserhalb der
Workloads-OU verwendet werden, etwa in `shared-services`.

Diese SCP verweigert sämtliche CloudFormation-Aktionen der service-managed
StackSets-Execution-Rolle, sofern der Ziel-Account nicht innerhalb der
Workloads-OU liegt. So kann delegierte Automatisierung nicht versehentlich
Shared Services verändern.

> SCPs gelten nicht für den Management-Account.

```hcl
  # Verhindert, dass Service-Managed StackSets (die Automatisierungsrolle) ausserhalb der Workloads-OU laufen.
  statement {
    sid       = "DenyStackSetExecOutsideWorkloads"
    effect    = "Deny"
    actions   = ["cloudformation:*"]
    resources = ["*"]

    # Zielt auf die automatisch erzeugten StackSet-Rollen
    condition {
      test     = "StringLike"
      variable = "aws:PrincipalArn"
      values   = ["arn:aws:iam::*:role/stacksets-exec-*"]
    }

    # Ausnahme: Erlaubt, wenn der Account im Pfad der Workloads-OU liegt
    condition {
      test     = "ForAnyValue:StringNotLike"
      variable = "aws:PrincipalOrgPaths"
      values = [
        "${data.aws_organizations_organization.main.id}/${data.aws_organizations_organization.main.roots[0].id}/${aws_organizations_organizational_unit.workloads.id}/*"
      ]
    }
  }
```

## Zentralen Observability-Account aufsetzen

Als Nächstes richten wir den CloudWatch Observability Access Manager (OAM) im
zentralen Observability-Account ein und rollen OAM-Links über CloudFormation
StackSets automatisch in alle Workload-Accounts aus.

### Voraussetzungen

- Das Organization-Bootstrap `01-org-bootstrap` muss deployt sein
- Hole die benötigten Werte aus dem Bootstrap; sie werden in
  `02-observability/terraform.tfvars` verwendet
  ```shell
  cd 01-org-bootstrap
  terraform output workloads_ou_id
  ```

### Initialisieren und anwenden

Diese Konfiguration muss mit den Credentials des Observability-Accounts
angewendet werden, nicht mit jenen des Management-Accounts.

```shell
cd 02-observability
cp terraform.tfvars.example terraform.tfvars
terraform init
terraform plan
terraform apply
```

Das wird:

- Den OAM Sink im Observability-Account erstellen
- Eine Sink Policy anhängen, die:
  - `oam:CreateLink` und `oam:UpdateLink` erlaubt
  - Principals auf Accounts beschränkt, deren `aws:PrincipalOrgPaths` zum Pfad
    der Workloads-OU passen
  - Die erlaubten Resource Types auf Metrics, Logs und Traces begrenzt
- Ein CloudFormation StackSet erstellen, das:
  - `permission_model = "SERVICE_MANAGED"` verwendet
  - `call_as = "DELEGATED_ADMIN"` verwendet
  - Eine `AWS::Oam::Link`-Ressource in jedem Workload-Account deployt
- StackSet-Instanzen erstellen, die auf die Workloads-OU zielen, mit aktiviertem
  Auto-Deployment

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

`auto_deployment` zusammen mit dem OU-Ziel sorgt dafür, dass jeder Account, der
unter `workloads` erstellt wird, den Link erhält.

### Deployment verifizieren

Nutze nach dem Deployment die Verifizierungsbefehle aus den Terraform-Outputs:

```shell
terraform output verification_commands
```

- Der Befehl `list_attached_links` sollte `coffeeshop-order-dev` und
  `coffeeshop-barista-dev` zurückgeben
- Der Befehl `list_sinks` sollte `central-observability-sink` zurückgeben

### Terraform-State nach S3 migrieren

Siehe [Terraform: Henne-Ei-Problem](#terraform-henne-ei-problem)

## Die Coffee-Shop-Microservices deployen

Da die Organisations-Infrastruktur initialisiert ist und unsere
Cross-Account-Observability-Automatisierung auf neue Accounts lauscht, ist es
Zeit, die eigentlichen «Coffee Shop»-Microservices zu deployen.

### Verzeichnisstruktur der Workloads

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

### Deployment der Dev-Workloads

- coffeeshop-order-dev

  > Verwende die Administrator-Credentials von coffeeshop-order-dev

  ```shell
  cd 03-workloads/coffeeshop-order/dev
  terraform init
  terraform plan
  terraform apply
  ```

- coffeeshop-barista-dev
  > Verwende die Administrator-Credentials von coffeeshop-barista-dev
  ```shell
  cd 03-workloads/coffeeshop-barista/dev
  terraform init
  terraform plan
  terraform apply
  ```

#### Terraform-State nach S3 migrieren

Siehe [Terraform: Henne-Ei-Problem](#terraform-henne-ei-problem)

### Lambda-Funktionen testen

Nach dem Deployment kannst du die Lambda-Funktionen aufrufen, um Logs zu
erzeugen:

#### Lambda coffeeshop-order-dev testen

```shell
aws lambda invoke \
    --function-name coffeeshop-order-dev \
    /dev/stdout
```

#### Lambda coffeeshop-barista-dev testen

```shell
aws lambda invoke \
    --function-name coffeeshop-barista-dev \
    /dev/stdout
```

### Logs im Observability-Account prüfen

Nach dem Aufruf der Lambda-Funktionen sind die Logs im Observability-Account
verfügbar.

> Bis die Log Groups eines neu verlinkten Accounts dort lesbar sind, kann es
> einige Minuten dauern.

Öffne in der Konsole des Observability-Accounts CloudWatch > Logs > Log groups:

![observability-account-dev-log-groups](../../../assets/blog/no-account-left-behind/observability-account-dev-log-groups.jpg)

Oder prüfe über die CLI:

> Verwende die Administrator-Credentials des Observability-Accounts

```shell
aws logs describe-log-groups \
    --include-linked-accounts \
    --log-group-name-prefix /aws/lambda/coffeeshop \
    --query 'logGroups[].logGroupArn'
```

Der Befehl gibt pro Workload-Account eine Log-Group-ARN zurück, jeweils mit der
ID dieses Accounts.

## Neue Accounts in der Workload-OU automatisch überwachen

### Staging-Organizational-Unit und AWS-Accounts hinzufügen

Passe `01-org-bootstrap/terraform.tfvars` an.

Ergänze in `workload_accounts` bei jedem Workload eine Zeile `staging` mit
dessen Root-E-Mail:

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

> Verwende die Administrator-Credentials des Management-Accounts

```shell
cd 01-org-bootstrap
terraform init
terraform plan
terraform apply
```

Damit entstehen die Staging-OU und die AWS-Accounts wie folgt:

```txt
AWS Organization (r-coffee)
│
├── workloads OU
│   ├── dev OU
│   │   ├── coffeeshop-order-dev
│   │   └── coffeeshop-barista-dev
│   └── staging OU
│       ├── coffeeshop-order-staging
│       └── coffeeshop-barista-staging
│
└── shared-services OU
    └── observability (Delegated Admin) <-- der zentrale Monitoring-Hub
```

### Prüfen, dass die neuen Accounts automatisch verlinkt wurden

In `02-observability` wurde nichts angewendet. Wenige Minuten nach dem Erstellen
der Accounts hat das StackSet den Link in jeden von ihnen deployt.

> Verwende die Administrator-Credentials des Observability-Accounts

```shell
cd 02-observability
terraform output verification_commands
```

- Der Befehl `list_attached_links` sollte nun auch `coffeeshop-order-staging`
  und `coffeeshop-barista-staging` zurückgeben

### Deployment der Staging-Workloads

- coffeeshop-order-staging

  > Verwende die Administrator-Credentials von coffeeshop-order-staging

  ```shell
  cd 03-workloads/coffeeshop-order/staging
  terraform init
  terraform plan
  terraform apply
  ```

- coffeeshop-barista-staging
  > Verwende die Administrator-Credentials von coffeeshop-barista-staging
  ```shell
  cd 03-workloads/coffeeshop-barista/staging
  terraform init
  terraform plan
  terraform apply
  ```

#### Terraform-State nach S3 migrieren

Siehe [Terraform: Henne-Ei-Problem](#terraform-henne-ei-problem)

Nach dem Deployment kannst du die Lambda-Funktionen aufrufen, um Logs zu
erzeugen:

#### Lambda coffeeshop-order-staging testen

```shell
aws lambda invoke \
    --function-name coffeeshop-order-staging \
    /dev/stdout
```

#### Lambda coffeeshop-barista-staging testen

```shell
aws lambda invoke \
    --function-name coffeeshop-barista-staging \
    /dev/stdout
```

### Dev- und Staging-Logs im zentralen Observability-Account prüfen

![observability-account-staging-log-groups](../../../assets/blog/no-account-left-behind/observability-account-staging-log-groups.jpg)

Der Befehl `describe-log-groups` aus
[Logs im Observability-Account prüfen](#logs-im-observability-account-prüfen)
gibt nun auch die Staging-Log-Groups zurück.

## Aufräumen

- Ressourcen von coffeeshop-order-dev löschen:

  > Verwende die Administrator-Credentials von coffeeshop-order-dev

  ```shell
  cd 03-workloads/coffeeshop-order/dev/

  # Terraform-State nach lokal migrieren
  rm backend_override.tf
  terraform init -migrate-state

  # ausführen
  terraform destroy
  ```

- Wiederhole dieselben Befehle für
  - `03-workloads/coffeeshop-order/staging/`
  - `03-workloads/coffeeshop-barista/dev/`
  - `03-workloads/coffeeshop-barista/staging/`
- Observability-Ressourcen löschen:

  > Verwende die Administrator-Credentials des Observability-Accounts

  ```shell
  cd 02-observability

  # Terraform-State nach lokal migrieren
  rm backend_override.tf
  terraform init -migrate-state

  # ausführen
  terraform destroy
  ```

- AWS-Accounts schliessen und Organizational Units löschen:

  > Verwende die Administrator-Credentials des Management-Accounts

  > Quota: 250 Account-Schliessungen pro 30 Tage (Organisationen mit weniger als
  > 1'250 Accounts), drei gleichzeitig.
  >
  > Ein geschlossener Account zählt weiter zur Account-Quota (Standard 10), bis
  > er rund 90 Tage später endgültig geschlossen ist.
  >
  > Die Root-E-Mail eines geschlossenen Accounts kann nicht für einen neuen
  > Account wiederverwendet werden.

  ```shell
  cd 01-org-bootstrap

  # Alle Workload- und Observability-Accounts in die Archive-OU verschieben
  terraform apply -var archive_accounts=true

  # Terraform-State nach lokal migrieren
  rm backend_override.tf
  terraform init -migrate-state

  # prüfen, was geschlossen und gelöscht wird, dann ausführen
  terraform plan -destroy
  terraform destroy
  ```

## Die wichtigsten Erkenntnisse

- **Delegated Administration** lässt dich Observability ohne Credentials des
  Management-Accounts verwalten
- **Service-managed StackSets** machen IAM-Rollen-Boilerplate überflüssig
- **SCPs** liefern Leitplanken gegen Fehlkonfigurationen
- **OAM** teilt Logs und Metriken, ohne sie zu kopieren, und kopiert Traces in
  den Monitoring-Account; die erste Trace-Kopie ist kostenlos
- **Infrastructure as Code** macht dieses Pattern wiederholbar und testbar

## Git-Repository

[aws-terraform-observability-bootstrap](https://github.com/bespinian/aws-terraform-observability-bootstrap),
Tag
[`v1.0-oam-foundation`](https://github.com/bespinian/aws-terraform-observability-bootstrap/tree/v1.0-oam-foundation).

Interessiert an einem ähnlichen Setup? Schau dir unseren Service
[Serverless Application Acceleration](/de/services/serverless-application-acceleration/?utm_source=bespinian_blog&utm_medium=blog&utm_campaign=no_account_left_behind)
an.
