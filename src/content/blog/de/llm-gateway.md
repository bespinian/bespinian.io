---
title: "Was ist ein LLM-Gateway?"
author: Lena Fuhrimann
pubDate: 2026-12-03
tags: ["ai", "llm", "llm-gateway", "governance", "architecture"]
description:
  "Ein LLM-Gateway ist eine zentrale Stelle zwischen deinen Anwendungen und den
  KI-Modellen. Wir erklären, was es macht und wann du eines brauchst."
image: ../../../assets/blog/router.jpg
draft: true
---

Viele Firmen fangen mit KI gleich an. Jemand holt sich einen API-Key bei OpenAI
und baut einen ersten Prototyp. Ein paar Monate später nutzen mehrere Teams
mehrere Anbieter. Die Keys liegen in vielen verschiedenen Repositories. Niemand
weiss genau, wer wie viel ausgibt. Und niemand kann sagen, welche Daten an
welches Modell gehen.

Ein LLM-Gateway bringt hier Ordnung rein.

## Was ist ein LLM-Gateway?

LLM steht für Large Language Model, also ein Sprachmodell wie GPT oder Claude.
Ein Gateway ist ein Dienst, der zwischen deinen Anwendungen und diesen Modellen
sitzt. Deine Anwendungen schicken ihre Anfragen nicht mehr direkt an OpenAI oder
Anthropic. Sie schicken sie an das Gateway, und das Gateway leitet sie weiter.

```
  Chat-App ─┐                      ┌─► GPT (OpenAI)
  Agent ────┼─►  LLM-Gateway  ─────┼─► Claude (Anthropic)
  IDE ──────┤                      ├─► Offenes Modell in der Schweiz
  Backend ──┘                      └─► Modell im eigenen Cluster
```

Weil alle Anfragen über diese eine Stelle laufen, kannst du dort auch steuern,
wer was darf, was es kostet und wohin die Daten gehen.

Für deine Anwendungen ändert sich dabei wenig. Die meisten Gateways sprechen
dieselbe Schnittstelle wie OpenAI, viele auch die von Anthropic. Du änderst also
nur die Adresse und den Key in deiner Konfiguration.

## Was ein Gateway macht

### Eine Adresse für alle Modelle

Jeder Anbieter hat sein eigenes API-Format. Das Gateway übersetzt zwischen
diesen Formaten. Deine Teams müssen sich also nur eine Schnittstelle merken.
Wenn du später das Modell wechseln willst, änderst du das im Gateway und musst
keinen Code anpassen.

Viele Gateways kennen auch Namen wie `default` oder `coding`. Welches Modell
dahintersteckt, legst du zentral fest.

### Zugriff an einem Ort verwalten

Die echten API-Keys der Anbieter liegen nur noch im Gateway. Teams und
Anwendungen bekommen eigene Keys vom Gateway, oder sie melden sich mit ihrem
Firmenlogin an. Wenn jemand die Firma verlässt oder ein Key öffentlich wird,
sperrst du ihn an einer einzigen Stelle.

### Kosten im Griff behalten

Sprachmodelle werden nach Tokens abgerechnet. Ein Token ist ungefähr ein
Wortteil. Ein schlecht konfigurierter Agent kann über Nacht viel Geld
verbrauchen. Das Gateway zählt die Tokens pro Team oder Projekt. Du kannst
Budgets festlegen und siehst jederzeit, wer wie viel ausgibt.

### Ausweichen, wenn ein Anbieter ausfällt

Wenn ein Anbieter überlastet ist, kann das Gateway die Anfrage an ein anderes
Modell schicken. Du kannst auch nach Kosten steuern. Einfache Aufgaben gehen
dann an ein kleines, günstiges Modell und schwierige an ein grosses.

### Regeln für Daten durchsetzen

Für viele Schweizer Firmen ist das der wichtigste Punkt. Das Gateway sieht jede
Anfrage und kann Regeln anwenden, zum Beispiel:

- Vertrauliche Daten dürfen nur an Modelle, die in der Schweiz laufen.
- Ein bestimmtes Team darf nur freigegebene Modelle nutzen.
- Anfragen mit Namen oder Telefonnummern werden blockiert oder anonymisiert.

So wird aus deiner KI-Richtlinie etwas, das auch technisch gilt.

### Nachvollziehen, was passiert ist

Das Gateway schreibt für jede Anfrage auf, wer welches Modell genutzt hat, wie
viele Tokens das waren und wie lange es gedauert hat. Das hilft bei der
Fehlersuche und bei Audits.

Pass auf, wenn du auch den Inhalt der Anfragen speicherst. Dann enthalten deine
Logs oft Personendaten und vertrauliche Informationen. Überleg dir gut, was du
wie lange aufbewahrst und wer es sehen darf.

## Ein Beispiel im Code

Mit dem OpenAI-SDK für Python sieht das so aus:

```python
import os
from openai import OpenAI

client = OpenAI(
    base_url="https://llm.example.ch/v1",
    api_key=os.environ["GATEWAY_API_KEY"],
)

response = client.chat.completions.create(
    model="default",
    messages=[{"role": "user", "content": "Fasse dieses Protokoll zusammen: ..."}],
)
print(response.choices[0].message.content)
```

Auch Claude Code kannst du über das Gateway laufen lassen. Dafür setzt du zwei
Umgebungsvariablen:

```bash
export ANTHROPIC_BASE_URL="https://llm.example.ch"
export ANTHROPIC_AUTH_TOKEN="$GATEWAY_API_KEY"
claude
```

Welches Modell hinter `default` steckt, bestimmt das Gateway. Dein Code muss das
nicht wissen.

## Reicht nicht unser bestehendes API-Gateway?

Vielleicht habt ihr schon ein API-Gateway wie Kong oder Apigee. Diese Produkte
sind für normale APIs gebaut. Bei Sprachmodellen gibt es ein paar
Besonderheiten:

- Abgerechnet wird nach Tokens und nicht nach Anfragen.
- Antworten kommen Stück für Stück (Streaming) und können lange dauern.
- Die wichtigen Infos stehen im Inhalt der Anfrage, zum Beispiel welches Modell
  gewünscht ist.
- Jeder Anbieter hat ein anderes Format.

Einige API-Gateways haben inzwischen Erweiterungen für KI. Ob die reichen, hängt
davon ab, was du brauchst.

## Wann brauchst du ein LLM-Gateway?

Für einen einzelnen Prototyp brauchst du keines. Es lohnt sich, sobald einer
dieser Punkte zutrifft:

- Mehrere Teams oder Anwendungen nutzen KI.
- Ihr nutzt mehr als einen Anbieter.
- Die Kosten werden spürbar und niemand weiss, woher sie kommen.
- Ihr arbeitet mit Personendaten oder vertraulichen Informationen.
- Ihr wollt KI-Agents einsetzen, die selbstständig viele Anfragen schicken.

## Worauf du bei der Auswahl achten solltest

Es gibt Open-Source-Projekte wie LiteLLM oder Envoy AI Gateway, die du selbst
betreiben kannst. Es gibt auch fertige Angebote, die jemand für dich betreibt.

Denk daran, dass das Gateway jede einzelne Anfrage sieht. Damit ist es der
heikelste Teil deiner KI-Umgebung. Frag deshalb auch, wo das Gateway läuft und
wem der Betreiber gehört. Ein Gateway, das deine Regeln durchsetzt, aber selbst
bei einer US-Firma läuft, löst nur einen Teil des Problems. Warum das so ist,
erklären wir im Beitrag [CLOUD Act und KI](/de/blog/cloud-act-ai/).

Weitere Fragen für die Auswahl:

- Unterstützt es die Schnittstellen von OpenAI und Anthropic, inklusive
  Streaming und Tool Calls?
- Kann es an euren bestehenden Login angebunden werden?
- Kannst du Regeln pro Team und pro Art von Daten festlegen?
- Was passiert, wenn das Gateway ausfällt? Dann steht jede KI-Anwendung still.

## Fazit

Ein LLM-Gateway ist eine zentrale Stelle für Zugriff, Kosten und Regeln rund um
KI. Je früher du es einführst, desto weniger musst du später aufräumen.

Wir haben selbst ein solches Gateway gebaut.
[Keera Gateway](https://keera.ch/?utm_source=bespinian_blog&utm_medium=blog&utm_campaign=llm_gateway)
bietet eine OpenAI- und Anthropic-kompatible Schnittstelle für offene Modelle in
der Schweiz und für Modelle wie GPT und Claude. Budgets, Regeln für Datenflüsse
und ein Log für jede Anfrage sind dabei. Entwickelt haben wir es in Bern.
