---
title: "AWS-Workloads auf die OTel-Art instrumentieren"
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
  "Instrumentiere zwei Lambda-Services mit OpenTelemetry, verfolge eine
  Bestellung über eine SQS-Queue und eine Account-Grenze hinweg und finde sie
  über ihre Bestell-ID wieder."
image: ../../../assets/blog/coffee-handoff.jpg
draft: true
---

<!-- "draft: true" entfernen und pubDate setzen, sobald der Beitrag bereit ist. -->

In [No Account Left Behind](/de/blog/no-account-left-behind/) haben wir jeden
Workload-Account mit einem zentralen Observability-Account verlinkt. Die
Accounts waren verbunden, doch die Workloads hatten wenig zu erzählen: eine
Logzeile pro Aufruf.

In diesem Beitrag geben wir ihnen etwas zu erzählen. Wir instrumentieren den
Coffee Shop mit OpenTelemetry und verfolgen eine Bestellung vom `order`-Service
über eine SQS-Queue und eine Account-Grenze hinweg bis in den `barista`-Service.

## Herausforderung

Zwei Lambda-Funktionen in zwei Accounts, nur durch eine Queue verbunden:

- **Keine Traces:** Jede Funktion loggt ihren eigenen Lauf. Nichts verbindet
  zwei Aufrufe mit derselben Bestellung.
- **Keine Business-Metriken:** CloudWatch meldet Aufrufe und Fehler, nicht
  erstellte oder fehlgeschlagene Bestellungen.
- **Die Queue verdeckt den Fluss:** Producer und Consumer rufen einander nie
  auf, eine Service Map zeigt also zwei Funktionen ohne Zusammenhang.
- **Keine Möglichkeit, eine Bestellung zu finden:** Der Support fragt «Was ist
  mit Bestellung X passiert?», und die Antwort liegt verteilt über zwei
  Accounts.

## Lösung

![Architektur](../../../assets/blog/instrumenting-aws-workloads-the-otel-way/architecture.jpg)

Wir fügen beiden Funktionen den AWS Lambda Layer for OpenTelemetry hinzu und
schreiben die Business-Spans und -Metriken gegen die OpenTelemetry-API. Jeder
Service zeichnet seinen eigenen Trace auf, und X-Ray verlinkt die beiden über
die Queue hinweg.

Am Ende dieses Beitrags kannst du im Observability-Account:

- Den Fluss `order → SQS → barista` auf der Trace Map sehen.
- Eine Bestellung öffnen und die Arbeit beider Services sehen, als zwei
  verlinkte Traces, jeder in seinem eigenen Account.
- Eine Bestellung über ihre ID finden.
- Eigene Metriken wie `orders.created` lesen, aufgeschlüsselt nach Kaffeesorte.
- Logzeilen lesen, die die Trace-ID tragen.

Der OAM-Link aus Teil 1 transportiert all das. Zwei Dinge kommen beim Link
hinzu: [Transaction Search](#transaction-search), das jedes Span-Attribut
durchsuchbar macht, und das Teilen der Application-Signals-Services.

## Was sich seit Teil 1 geändert hat

Zwei Python-Services ersetzen das Platzhalter-Lambda:

- `coffeeshop-order` erstellt eine Bestellung und sendet sie an eine SQS-Queue,
  die ihm gehört.
- `coffeeshop-barista` wird von dieser Queue ausgelöst und bereitet die
  Bestellung zu.

```txt
03-workloads/
├── coffeeshop-order/
│   ├── coffeeshop_order/              # Lambda-Quellcode
│   │   ├── handler.py                 # Spans + Metriken
│   │   └── tasks/send_order_to_queue_task.py  # sendet die Nachricht
│   ├── terraform/                     # gemeinsames Modul: Lambda, SQS-Queue, DLQ
│   │   ├── dev/                       # Root-Modul für den Dev-Account
│   │   └── staging/                   # Root-Modul für den Staging-Account
│   ├── tests/
│   ├── build-uv-locked.sh             # baut lambda-deployment.zip
│   └── Justfile
└── coffeeshop-barista/
    ├── coffeeshop_barista/
    │   └── handler.py                 # ein Span pro SQS-Nachricht
    ├── terraform/
    │   ├── dev/
    │   └── staging/
    ├── tests/
    ├── build-uv-locked.sh
    └── Justfile
```

## Der Lambda Layer for OpenTelemetry

AWS veröffentlicht zwei Layer-Familien für Python. Wir verwenden die neuere, den
[AWS Lambda Layer for OpenTelemetry](https://aws-otel.github.io/docs/getting-started/lambda):

- Er instrumentiert die Funktion und ihre AWS-SDK-Calls automatisch.
- Er enthält keinen Collector. Spans gelangen über den Agent, den Lambda ohnehin
  betreibt, zu X-Ray; du musst also keine Collector-Konfiguration ausliefern.
- Er unterstützt Application Signals von Haus aus.

```hcl
locals {
  adot_layer_arn = "arn:aws:lambda:${data.aws_region.current.region}:615299751070:layer:AWSOpenTelemetryDistroPython:33"
}

module "lambda" {
  # ...
  layers = [local.adot_layer_arn]

  environment_variables = {
    AWS_LAMBDA_EXEC_WRAPPER = "/opt/otel-instrument"

    # Jeden Aufruf aufzeichnen
    OTEL_TRACES_SAMPLER = "always_on"

    # Eigene Metriken als EMF-Log-Events, in einem nach der Funktion benannten Namespace
    OTEL_METRICS_EXPORTER           = "awsemf"
    OTEL_EXPORTER_OTLP_LOGS_HEADERS = "x-aws-metric-namespace=${local.function_name}"

    # Applikationslogs als JSON-Records mit traceId und spanId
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

| Einstellung                                           | Wirkung                                                                        |
| ----------------------------------------------------- | ------------------------------------------------------------------------------ |
| `AWS_LAMBDA_EXEC_WRAPPER`                             | Startet die Funktion über den Layer: SDK und Auto-Instrumentierung             |
| `OTEL_TRACES_SAMPLER`                                 | `always_on` zeichnet jeden Aufruf auf. Für echten Traffic eine Ratio verwenden |
| `OTEL_METRICS_EXPORTER`                               | Ohne ihn werden eigene Metriken gar nicht exportiert                           |
| `OTEL_LOGS_EXPORTER` und die Logging-Instrumentierung | Log-Records erhalten `traceId` und `spanId`                                    |
| Managed Policy                                        | Erlaubt der Funktion, Traces und Application-Signals-Daten zu schreiben        |

> Packe die OpenTelemetry-Bibliotheken nicht ins Deployment-Zip. Der Layer
> bringt seine eigenen mit, und eine zweite Kopie im Zip überdeckt sie und lässt
> den Cold Start mit einem `ImportError` scheitern. In diesem Repository sind
> sie reine Entwicklungsabhängigkeiten, die nur die Tests verwenden.

## Eigene Spans und Metriken

Die Auto-Instrumentierung deckt den Aufruf und den SQS-Call ab. Die
Business-Sicht kommt von Hand dazu, gegen die herstellerneutrale
OpenTelemetry-API:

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
        # X-Ray indexiert nur die hier aufgeführten Attribute; das macht die
        # Bestell-ID zu einem Filter auf der Traces-Seite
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

Die Zeile mit `aws.xray.annotations` ist entscheidend. Ohne sie speichert X-Ray
`order.id` zwar mit dem Trace, indexiert das Attribut aber nicht, und eine Suche
nach der Bestellung auf der Traces-Seite liefert nichts.

| Service   | Metrik             | Zählt                                                      |
| --------- | ------------------ | ---------------------------------------------------------- |
| `order`   | `orders.created`   | Erstellte und an die Queue gesendete Bestellungen          |
| `order`   | `orders.error`     | Fehlgeschlagene Anfragen                                   |
| `barista` | `orders.processed` | Verarbeitete Bestellungen                                  |
| `barista` | `orders.failed`    | Nachrichten, die fehlgeschlagen sind und wiederholt werden |

## Über die Queue hinweg

Producer und Consumer teilen nur eine Nachricht. Wie kommt der Trace hinüber?

Für SQS und Lambda erledigt X-Ray das ganz ohne Code: Es
[verlinkt](https://docs.aws.amazon.com/xray/latest/devguide/xray-tracelinking.html)
den Trace des Senders mit dem Trace des Lambda-Aufrufs, der die Nachricht
empfangen hat. Eine Bestellung besteht dann aus zwei Traces, einem pro Service,
und die Konsole zeigt sie zusammen an.

Einen Haken gibt es. Den Link trägt ein SQS-Systemattribut namens
`AWSTraceHeader`, und mit dem OpenTelemetry-Layer verweist dieser Header auf die
**Lambda-Funktion** `order`, nicht auf deren SQS-Call. Die Trace Map zeichnet
den Link dann von Funktion zu Funktion und lässt die Queue als Sackgasse stehen.

### Producer: auf den SQS-Call verweisen

Ein kleiner Hook behebt das. Er wird bei botocore registriert, das ihn ausführt,
nachdem der Layer den Span für den SQS-Call geöffnet hat; der Header verweist
also auf diesen Span:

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

Verweist der Header auf den SQS-Call, beginnt der Link beim SQS-Knoten, und die
Map liest sich als `order → SQS → barista`.

### Consumer: ein Span pro Nachricht

Der Barista extrahiert nichts. Lambda hat den Aufruf bereits mit den
Bestellungen im Batch verlinkt. Der Handler fügt pro Nachricht einen Span hinzu
und setzt die Bestell-ID darauf:

```python
for record in event.get("Records", []):
    with tracer.start_as_current_span("process_message") as span:
        span.set_attribute("message.id", record["messageId"])

        # Im Span geparst, damit eine unlesbare Nachricht den Span fehlschlagen lässt
        order = Order.from_message_body(record["body"])
        span.set_attribute("order.id", order.id)
        span.set_attribute("aws.xray.annotations", ["order.id"])

        process_order_action(order)
```

Ein Aufruf erhält bis zu 10 Nachrichten, jede von einer anderen Bestellung.
Deshalb gehört die Bestell-ID auf den Span der Nachricht und nicht auf den
Aufruf.

> **Warum nicht `traceparent`?** Der W3C-Weg besteht darin, den Header
> [`traceparent`](https://www.w3.org/TR/trace-context/#traceparent-header) in
> die Message Attributes zu schreiben und denselben Trace im Consumer
> fortzusetzen. OpenTelemetry nennt das
> [Context Propagation](https://opentelemetry.io/docs/concepts/context-propagation/).
> Das funktioniert auf AWS, und du brauchst es, wenn der Consumer keine
> Lambda-Funktion oder das Backend nicht X-Ray ist. Wir haben es hier
> ausprobiert: X-Ray zeichnet dann einen direkten Pfeil von `order` zu
> `barista`, der die Queue umgeht, und die Trace-Ansicht wird unübersichtlich,
> sobald sich Bestellungen einen Batch teilen. Für SQS zu Lambda liefert der
> eingebaute Link das klarere Bild mit weniger Code.

## Transaction Search

Standardmässig lässt dich X-Ray Traces nach einer kleinen Auswahl von Feldern
filtern, plus den Annotationen, die du deklarierst. Transaction Search geht
weiter: X-Ray schreibt jeden Span in eine CloudWatch Log Group namens
`aws/spans`, und **jedes Span-Attribut** wird mit einer Logs-Insights-Query
durchsuchbar.

Es ist eine Account-Einstellung. `02-observability` aktiviert sie nun überall:
in jedem Workload-Account über das StackSet aus Teil 1 und im
Observability-Account selbst, damit die Konsole dort die Spans der verlinkten
Accounts durchsuchen kann.

```hcl
# Im StackSet-Template: läuft in jedem Workload-Account
TransactionSearchConfig = {
  Type      = "AWS::XRay::TransactionSearchConfig"
  DependsOn = "TransactionSearchLogsPolicy"
  Properties = {
    IndexingPercentage = var.trace_indexing_percentage
  }
}
```

```hcl
# Im Observability-Account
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

Beide brauchen eine Log Resource Policy, die X-Ray das Schreiben nach
`aws/spans` erlaubt; sie steht in derselben Datei.

### Was es kostet

Transaction Search ändert, wie Tracing verrechnet wird. Prüfe also die Zahlen,
bevor du es für echten Traffic aktivierst:

- **Spans** werden pro Gigabyte verrechnet, das in `aws/spans` aufgenommen wird,
  zu einem eigenen Tarif, getrennt von der Log-Ingestion.
- **Indexierung:** 1 % der Spans wird ohne Aufpreis als Trace Summaries
  indexiert. Ein höherer Prozentsatz wird pro indexiertem Span verrechnet.
- **Aufbewahrung:** `aws/spans` wird standardmässig 30 Tage aufbewahrt.

Dieses Tutorial setzt `trace_indexing_percentage = 100`, damit jede Bestellung
auf der Traces-Seite erscheint. Mit einer Handvoll Testbestellungen kostet das
so gut wie nichts. Für produktiven Traffic gehst du vom Standardwert von 1 % aus
und schaust dir die aktuellen Preise auf der
[CloudWatch-Preisseite](https://aws.amazon.com/cloudwatch/pricing/) an.

## Deployment

### Voraussetzungen

- [Teil 1](/de/blog/no-account-left-behind/) ist deployt: die Organization und
  `02-observability`.
- [uv](https://docs.astral.sh/uv/), [just](https://just.systems/) und `zip`,
  zusätzlich zu den Tools aus Teil 1.

Alle Pfade unten sind relativ zum Repository-Root. Alles läuft in `us-east-1`:
In `02-observability` ist die Region eine Variable, in jedem Workload-Root ist
sie jedoch wie in Teil 1 im Provider-Block gesetzt.

### Wenn du von Teil 1 kommst

Die Workloads aus Teil 1 sind Platzhalter und liegen in einer anderen
Verzeichnisstruktur. Zerstöre sie, solange du noch auf dem Tag von Teil 1 bist,
wie im Abschnitt
[Aufräumen von Teil 1](/de/blog/no-account-left-behind/#aufräumen) beschrieben,
aber **nur die vier `03-workloads`-Roots**. Behalte die Organization und
`02-observability`.

Wechsle danach auf den Tag dieses Beitrags:

```shell
git fetch --tags
git checkout v2.0-otel
```

Die alten Ordner `dev` und `staging` direkt unter `03-workloads/coffeeshop-*`
bleiben auf der Festplatte liegen, weil ihr lokaler State und ihre Build-Dateien
nicht versioniert sind. Lösche sie, sobald der Destroy erfolgreich war; die
Roots dieses Beitrags liegen unter `terraform/`.

### Observability-Account aktualisieren

> Verwende die Administrator-Credentials des Observability-Accounts

```shell
cd 02-observability
terraform init -upgrade
terraform plan
terraform apply
```

`-upgrade` ist wichtig: Die Transaction-Search-Ressourcen benötigen Version 6.46
oder neuer des AWS-Providers, und ein einfaches `init` behält die Version, die
seit Teil 1 im Lockfile steht.

Das aktiviert Transaction Search in allen Accounts und nimmt die
Application-Signals-Services in den OAM-Link auf. Das StackSet-Update dauert ein
bis zwei Minuten.

### Tests ausführen

Dafür ist kein AWS-Zugriff nötig.

```shell
cd 03-workloads/coffeeshop-order
just install
just test

cd ../coffeeshop-barista
just install
just test
```

### coffeeshop-order-dev deployen

> Verwende die Administrator-Credentials von coffeeshop-order-dev

```shell
cd 03-workloads/coffeeshop-order

# lambda-deployment.zip mit Lambda-kompatiblen Wheels bauen
bash build-uv-locked.sh

cd terraform/dev
terraform init
terraform apply -var barista_account_id=<barista_dev_account_id>
```

`barista_account_id` fliesst in die Resource Policy der Queue ein. Der Barista
liest die Queue aus einem anderen Account, und das lässt SQS nur zu, wenn die
Queue diesen Account erlaubt. Um die ID nachzuschlagen, führe Folgendes mit den
Credentials von coffeeshop-barista-dev aus:

```shell
aws sts get-caller-identity --query Account --output text
```

Der Barista braucht den ARN der Queue:

```shell
terraform output orders_queue_arn
```

### coffeeshop-barista-dev deployen

> Verwende die Administrator-Credentials von coffeeshop-barista-dev

```shell
cd 03-workloads/coffeeshop-barista
bash build-uv-locked.sh

cd terraform/dev
terraform init
terraform apply -var orders_queue_arn=<orders_queue_arn>
```

Wie du den State beider Roots nach S3 verschiebst, steht in Teil 1 unter
[Terraform: Henne-Ei-Problem](/de/blog/no-account-left-behind/#terraform-henne-ei-problem).

## Einer Bestellung folgen

### Eine Bestellung aufgeben

> Verwende die Administrator-Credentials von coffeeshop-order-dev

```shell
aws lambda invoke \
    --function-name coffeeshop-order-dev \
    --payload '{"type": "latte", "size": "medium"}' \
    --cli-binary-format raw-in-base64-out \
    /dev/stdout
```

Die `order_id` steht im `body` der Antwort. Notiere sie dir:

```json
{
  "statusCode": 200,
  "headers": { "Content-Type": "application/json" },
  "body": "{\"message\": \"Order created successfully\", \"order_id\": \"4c7a1af6-...\"}"
}
```

Der Rest dieses Abschnitts spielt sich im **Observability-Account** ab. Gib den
Daten etwa eine Minute Zeit, bis sie ankommen. Unmittelbar nach dem erstmaligen
Aktivieren von Transaction Search kann es bis zu 10 Minuten dauern, bis Spans
durchsuchbar sind.

### Der Fluss auf der Trace Map

Öffne CloudWatch > Application Signals > Trace Map. Der Standardzeitraum sind
die letzten 5 Minuten.

![Trace Map: order, SQS, barista](../../../assets/blog/instrumenting-aws-workloads-the-otel-way/trace-map-single-order.jpg)

Folge der oberen Reihe nach rechts und dann der gestrichelten Kante zurück zur
unteren Reihe:

- **Client → `coffeeshop-order-dev`:** der Aufruf, dargestellt als drei Knoten:
  der Lambda-Service (_Lambda Context_), die Funktion (_Lambda Function_) und
  unser Code.
- **→ SQS:** der Send-Call.
- **SQS ┄ `coffeeshop-barista-dev`:** Die gestrichelte Kante ist der Link von
  X-Ray. Dank dem Hook beginnt sie bei SQS.
- **`coffeeshop-barista-dev`:** wieder drei Knoten, im anderen Account.
- **Der zweite Client:** Der Aufruf des Barista ist ein eigener Trace, die Map
  gibt ihm also einen eigenen Aufrufer. Die gestrichelte Kante hält die beiden
  Reihen zusammen.

Wähle die gestrichelte Kante aus. Das Panel bezeichnet sie als _Linked edge_ von
SQS zu `coffeeshop-barista-dev` und stellt die _received event age_ als Diagramm
dar: wie lange Nachrichten in der Queue gewartet haben. Bei einer einzelnen
Bestellung gibt es nur einen Wert, das Diagramm ist also eine flache Linie; mit
weiteren Bestellungen wird daraus eine Verteilung.

![Received event age](../../../assets/blog/instrumenting-aws-workloads-the-otel-way/trace-map-received-event-age.jpg)

### Die Bestellung über ihre ID finden

Öffne CloudWatch > Application Signals > Traces und führe aus:

```txt
annotation[order.id] = "<order_id>"
```

![Traces, gefiltert nach Bestell-ID](../../../assets/blog/instrumenting-aws-workloads-the-otel-way/traces-filter-by-order-id.jpg)

Zwei Traces kommen zurück: der der Bestellung und der Barista-Aufruf, der sie
verarbeitet hat. Beide tragen die Bestell-ID, weil beide Services die Annotation
setzen.

### Den Trace der Bestellung öffnen

Öffne den Trace von `coffeeshop-order-dev`. Im Header steht _This trace is part
of a linked set of traces_.

![Trace-Details: Trace der Bestellung und verlinkter Barista-Trace](../../../assets/blog/instrumenting-aws-workloads-the-otel-way/trace-details-order.jpg)

Jede Box ist ein Trace. Die linke Box ist die Bestellung, die bei SQS endet. Die
rechte Box ist der Aufruf des Barista, verbunden über die gestrichelte Kante.

Unterhalb der Map listet die Timeline die Spans beider Traces auf:

![Span-Timeline über beide Services hinweg](../../../assets/blog/instrumenting-aws-workloads-the-otel-way/trace-timeline-order.jpg)

- Im Trace der Bestellung: `process_order` → `send_order_to_queue` → der
  SQS-Call.
- Im verlinkten Trace: `process_message` → `process_order_action`.

Die Lücke zwischen den beiden ist die Zeit, die die Nachricht in der Queue
verbracht hat, in diesem Durchlauf rund 20 Sekunden.

## Wie Batches aussehen

Eine Bestellung pro Aufruf ist der einfache Fall. Sende nun fünf auf einmal:

> Verwende die Administrator-Credentials von coffeeshop-order-dev

```shell
for i in 1 2 3 4 5; do
  aws lambda invoke \
      --function-name coffeeshop-order-dev \
      --payload '{"type": "latte", "size": "small"}' \
      --cli-binary-format raw-in-base64-out \
      /dev/null &
done; wait
```

Fünf Bestellungen erzeugen fünf Bestell-Traces. Die Anzahl der Barista-Traces
hängt davon ab, wie SQS die Nachrichten bündelt: Ein Aufruf nimmt bis zu 10
davon entgegen. In unserem Durchlauf hat ein Barista-Aufruf drei Bestellungen
verarbeitet. Bei dir wird es anders aussehen.

Suche auf der Traces-Seite einen Trace von `coffeeshop-barista-dev`, der mehr
als eine Bestellung verarbeitet hat, und öffne ihn:

![Ein Barista-Aufruf, verlinkt mit drei Bestellungen](../../../assets/blog/instrumenting-aws-workloads-the-otel-way/trace-details-batch.jpg)

- **Gestapelte Box:** Die Bestellungen des Batches teilen sich eine Box mit der
  Beschriftung _Linked traces. 3 traces_. Das Bild bleibt eine einzige Linie,
  egal wie gross der Batch ist.
- **Select trace:** wählt eine der Bestellungen aus und zeigt ihre Details.
- **In der Timeline:** Der Aufruf enthält einen `process_message`-Span pro
  Bestellung. Ihre Annotation `order.id` unterscheidet sie.

Von der anderen Seite her geöffnet, sieht eine Bestellung aus diesem Batch genau
so aus wie die einzelne Bestellung zuvor: ihr eigener Trace und der eine Aufruf,
der sie verarbeitet hat.

## Nach beliebigen Attributen suchen

Der Annotations-Filter deckt die Bestell-ID ab. Für alles andere gibt es
Transaction Search. Öffne CloudWatch > Logs > Logs Insights und wähle die Log
Groups `aws/spans` **beider Workload-Accounts** aus. Der Observability-Account
hat eine eigene Log Group `aws/spans`, die keine Workload-Spans enthält; ist nur
diese ausgewählt, liefert die Query nichts.

```txt
fields @timestamp, traceId, name, attributes.order.type, attributes.order.size
| filter attributes.order.id = "<order_id>"
| sort @timestamp asc
```

> Die Konsole öffnet möglicherweise die neuere Ansicht _Log Analytics_, wie in
> den Screenshots hier. Sie führt die ausgewählten Log Groups als
> `SOURCE`-Zeilen oberhalb der Query auf; die Query selbst ist dieselbe.

![Transaction Search nach Bestell-ID](../../../assets/blog/instrumenting-aws-workloads-the-otel-way/transaction-search-order-id.jpg)

Drei Spans tragen die Bestell-ID: `process_order` im Order-Service sowie
`process_message` und `process_order_action` im Barista.

Jedes Attribut funktioniert auf dieselbe Weise, zum Beispiel alle grossen
Lattes:
`filter attributes.order.type = "latte" and attributes.order.size = "large"`.

## Metriken und Logs

### Eigene Metriken

Öffne CloudWatch > Metrics > All metrics. Jede Funktion hat einen eigenen, nach
ihr benannten Namespace: `coffeeshop-order-dev` und `coffeeshop-barista-dev`.

![orders.created nach Kaffeesorte](../../../assets/blog/instrumenting-aws-workloads-the-otel-way/metrics-orders-created.jpg)

`order.type` und `order.size` sind Dimensionen, neben `service`. Es gibt also
eine Serie pro Kombination, und ein Ausschlag lässt sich auf eine Art von
Bestellung zurückführen. Der Screenshot zeigt die Bestellungen dieses
Walkthroughs plus einen kleinen Espresso; die Beschriftungen der Serien sind von
Hand gekürzt. Von dort aus findet die Transaction-Search-Query oben die
Bestellungen dahinter.

### Logs zu einer Bestellung

Beide Services loggen die Bestell-ID, eine einzige Query liefert also die
Logzeilen einer Bestellung aus beiden Accounts. Öffne Logs Insights, wähle die
beiden Log Groups `/aws/lambda/coffeeshop-*-dev` aus und führe aus:

```txt
fields @timestamp, @log, traceId, body
| filter @message like "<order_id>"
| sort @timestamp asc
```

![Logzeilen einer Bestellung aus beiden Accounts](../../../assets/blog/instrumenting-aws-workloads-the-otel-way/logs-by-order-id.jpg)

Jede Zeile erscheint zweimal. Die eine ist der JSON-Record von Lambda selbst;
sein Text steht in einem Feld `message`, die Spalten `traceId` und `body`
bleiben für ihn also leer. Die andere schreibt der Layer als
OpenTelemetry-Record, und diese trägt `traceId` und `spanId`.

Das Duplikat ist zu erwarten: Lambda und der Layer schreiben jeweils denselben
Log-Call. AWS dokumentiert das als die Option mit der besten Performance und
eine separate Log Group für die OpenTelemetry-Records als
[die Alternative](https://aws-otel.github.io/docs/getting-started/lambda#logs-exporter).

Die Trace-ID unterscheidet sich zwischen den beiden Services, weil jeder seinen
eigenen Trace hat. Sie entspricht der ID von der Traces-Seite ohne das führende
`1-` und den Bindestrich. Eine Logzeile führt also direkt zu ihrem Trace und ein
Trace zu seinen Logzeilen.

## Aufräumen

Zerstöre den Barista vor dem Order-Service: Sein Trigger hängt von der
Order-Queue ab. `destroy` verlangt dieselben Variablen wie `apply`.

- Ressourcen von coffeeshop-barista-dev löschen:

  > Verwende die Administrator-Credentials von coffeeshop-barista-dev

  ```shell
  cd 03-workloads/coffeeshop-barista/terraform/dev

  # nur wenn du den State nach S3 verschoben hast: zurück nach lokal migrieren
  rm backend_override.tf
  terraform init -migrate-state

  # ausführen
  terraform destroy -var orders_queue_arn=<orders_queue_arn>
  ```

- Ressourcen von coffeeshop-order-dev löschen:

  > Verwende die Administrator-Credentials von coffeeshop-order-dev

  ```shell
  cd 03-workloads/coffeeshop-order/terraform/dev

  # nur wenn du den State nach S3 verschoben hast: zurück nach lokal migrieren
  rm backend_override.tf
  terraform init -migrate-state

  # ausführen
  terraform destroy -var barista_account_id=<barista_dev_account_id>
  ```

- Wiederhole beides für die `staging`-Roots, falls du sie deployt hast.
- Lösche die Observability-Ressourcen und die Organization wie im Abschnitt
  [Aufräumen von Teil 1](/de/blog/no-account-left-behind/#aufräumen)
  beschrieben.

> Das Zerstören von `02-observability` schaltet Transaction Search im
> Observability-Account nicht aus, und die Log Groups `aws/spans` bleiben
> bestehen; nur ihre Events laufen mit der Aufbewahrungsfrist ab. Accounts, die
> du schliesst, nehmen beides mit.

## Die wichtigsten Erkenntnisse

- **Ein Layer, kein Collector:** Der AWS Lambda Layer for OpenTelemetry
  instrumentiert die Funktion; eine Handvoll Umgebungsvariablen konfiguriert
  ihn.
- **Weitgehend herstellerneutraler Code:** Spans und Metriken werden gegen die
  OpenTelemetry-API geschrieben. Nur das Annotations-Attribut und der
  Trace-Header-Hook sind X-Ray-spezifisch.
- **SQS zu Lambda wird gratis verlinkt:** zwei Traces pro Bestellung, zusammen
  angezeigt. Ein kleiner Hook bringt die Queue auf die Map.
- **Deklariere, wonach du suchst:** `aws.xray.annotations` macht die Bestell-ID
  zu einem Filter; Transaction Search deckt jedes andere Attribut ab, gegen
  Aufpreis.
- **Ein Span pro Nachricht** hält Batches lesbar.
- **Der OAM-Link aus Teil 1** transportiert all das in einen einzigen Account.

## Git-Repository

[aws-terraform-observability-bootstrap](https://github.com/bespinian/aws-terraform-observability-bootstrap),
Tag
[`v2.0-otel`](https://github.com/bespinian/aws-terraform-observability-bootstrap/tree/v2.0-otel).

Interessiert an einem ähnlichen Setup? Schau dir unseren Service
[Serverless Application Acceleration](/de/services/serverless-application-acceleration/?utm_source=bespinian_blog&utm_medium=blog&utm_campaign=instrumenting_aws_workloads_the_otel_way)
an.
