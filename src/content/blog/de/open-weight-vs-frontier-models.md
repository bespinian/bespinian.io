---
title: "Open-Weight-Modelle vs. GPT/Claude"
author: Lena Fuhrimann
pubDate: 2026-12-03
tags: ["ai", "llm", "open-weight", "data-sovereignty", "architecture"]
description:
  "Wann reicht ein offenes Modell, und wann brauchst du GPT oder Claude? Ein
  Vergleich von Qualität, Kosten, Kontrolle und Datenschutz."
image: ../../../assets/blog/servers.jpg
draft: true
---

Vor zwei Jahren war die Wahl einfach. Wer gute Ergebnisse wollte, nutzte GPT
oder Claude. Offene Modelle waren eher etwas für Forschung und Experimente. Das
hat sich geändert. Offene Modelle sind für viele Aufgaben gut genug geworden.
Und für viele Schweizer Firmen ist es wichtiger geworden, wo ihre Daten
bearbeitet werden.

In diesem Beitrag vergleichen wir die beiden Möglichkeiten.

## Die Begriffe

GPT (OpenAI), Claude (Anthropic) und Gemini (Google) sind geschlossene Modelle.
Wir nennen sie hier auch Frontier-Modelle, weil sie bei den schwierigsten
Aufgaben vorne liegen. Du nutzt sie über eine Schnittstelle oder eine Chat-App
des Anbieters. Das Modell selbst bekommst du nie.

Bei Open-Weight-Modellen wird das Modell selbst veröffentlicht. Du kannst es
herunterladen und auf deinen eigenen Servern oder bei einem Anbieter deiner Wahl
laufen lassen. Bekannte Beispiele sind Llama (Meta), Mistral, Qwen (Alibaba),
DeepSeek, Gemma (Google) und gpt-oss (OpenAI).

Open Weight heisst nicht automatisch Open Source. Bei den meisten Modellen ist
nicht bekannt, mit welchen Daten sie trainiert wurden. Eine Ausnahme ist
Apertus. Das Schweizer Modell wurde 2025 von der EPFL, der ETH Zürich und dem
Nationalen Hochleistungsrechenzentrum (CSCS) veröffentlicht. Bei Apertus sind
auch die Trainingsdaten und der Trainingsprozess offen.

Auch die Lizenzen sind sehr unterschiedlich. Manche Modelle darfst du frei
nutzen, auch für kommerzielle Zwecke. Andere haben eigene Lizenzen mit
Einschränkungen. Lies die Lizenz, bevor du ein Modell in ein Produkt einbaust.

## Wie gut sind offene Modelle?

Frontier-Modelle sind bei schwierigen Aufgaben immer noch besser. Das gilt zum
Beispiel für:

- komplexe Probleme, die viele Denkschritte brauchen
- Programmieren in grossen Codebasen
- lange Aufgaben, bei denen ein Agent viele Werkzeuge nacheinander nutzt
- sehr lange Texte, die das Modell wirklich verstehen muss

Bei vielen alltäglichen Aufgaben ist der Unterschied aber klein. Oft merkst du
ihn gar nicht:

- Dokumente und Protokolle zusammenfassen
- Informationen aus E-Mails oder Rechnungen herauslesen
- Fragen zu euren eigenen Dokumenten beantworten
- Texte übersetzen und umformulieren
- Entwürfe für Texte und Antworten schreiben

Ranglisten im Internet geben dir einen ersten Eindruck. Sie testen aber nicht
deine Aufgaben. Nimm deshalb zwanzig bis fünfzig echte Beispiele aus eurem
Alltag und probiere mehrere Modelle damit aus. So siehst du am schnellsten,
welches Modell für dich reicht.

## Was kostet das?

Frontier-Modelle bezahlst du pro Token, also ungefähr pro Wortteil. Du hast
keine Fixkosten und brauchst keine eigene Hardware. Bei vielen Anfragen oder bei
Agents, die viel Text verarbeiten, wird das aber schnell teuer.

Wenn du ein offenes Modell selbst betreibst, brauchst du GPUs. Die kosten Geld,
auch wenn gerade niemand eine Anfrage schickt. Kleine Modelle laufen auf einer
einzigen GPU. Die grössten offenen Modelle brauchen mehrere teure GPUs.
Ausserdem musst du dich um Betrieb, Updates und Störungen kümmern. Das lohnt
sich, wenn deine GPUs gut ausgelastet sind. Oder wenn du aus rechtlichen Gründen
gar keine andere Wahl hast.

Es gibt auch einen Mittelweg. Ein Schweizer Anbieter betreibt offene Modelle für
dich, und du zahlst pro Token.

## Kontrolle über deine Daten

Hier liegt der grösste Unterschied.

Wenn ein offenes Modell bei dir oder bei einem Schweizer Anbieter ohne US-Bezug
läuft, bleiben deine Anfragen in der Schweiz. Der US CLOUD Act gilt dann nicht.
Warum das bei KI besonders wichtig ist, erklären wir im Beitrag
[CLOUD Act und KI](/de/blog/cloud-act-ai/).

Die Anbieter von Frontier-Modellen ändern ihre Modelle und stellen ältere
Versionen ein, wann sie wollen. Eine Anfrage, die heute gut funktioniert, kann
nach einem Update andere Antworten liefern. Ein offenes Modell, das du selbst
betreibst, bleibt so, wie es ist, bis du es selbst wechselst.

Offene Modelle kannst du ausserdem mit deinen eigenen Daten nachtrainieren. Die
Daten müssen dafür nicht zu einem anderen Anbieter.

Und du bist weniger abhängig. Wer nur einen Anbieter nutzt, muss dessen Preise
und Bedingungen akzeptieren. Offene Modelle laufen bei vielen Anbietern und mit
vielen Tools.

Dafür bist du selbst verantwortlich für Sicherheit, Verfügbarkeit und Updates,
wenn du ein Modell selbst betreibst.

## Der Vergleich

|                           | GPT, Claude               | Offenes Modell, gehostet in CH | Offenes Modell, eigener Cluster |
| ------------------------- | ------------------------- | ------------------------------ | ------------------------------- |
| Schwierige Aufgaben       | Am besten                 | Gut, je nach Modell            | Gut, je nach Modell             |
| Alltägliche Aufgaben      | Sehr gut                  | Sehr gut                       | Sehr gut                        |
| Kosten                    | Pro Token                 | Pro Token                      | Fixkosten für GPUs              |
| Aufwand für Betrieb       | Keiner                    | Klein                          | Gross                           |
| Wo liegen die Daten?      | Beim Anbieter, oft EU/USA | Schweiz                        | Bei dir                         |
| CLOUD Act                 | Gilt                      | Hängt vom Anbieter ab          | Gilt nicht                      |
| Wer bestimmt die Version? | Der Anbieter              | Du wählst                      | Du                              |

## Meistens ist die Antwort: beides

In der Praxis entscheiden sich nur wenige Firmen für nur eine Seite. Die meisten
nutzen beides. Welche Daten im Spiel sind und wie schwierig die Aufgabe ist,
bestimmt dann das Modell:

| Datenklasse        | Beispiel                               | Modell                            |
| ------------------ | -------------------------------------- | --------------------------------- |
| Öffentlich, intern | Code ohne Geheimnisse, Recherche       | GPT oder Claude                   |
| Vertraulich        | Kundendossiers, Verträge, Personal     | Offenes Modell in der Schweiz     |
| Geheim             | Berufsgeheimnis, strategische Projekte | Offenes Modell im eigenen Cluster |

Damit diese Tabelle nicht nur in einer Richtlinie steht, brauchst du eine
Stelle, die sie durchsetzt. Das macht ein [LLM-Gateway](/de/blog/llm-gateway/).
Alle Anwendungen schicken ihre Anfragen an das Gateway, und das Gateway
entscheidet, welches Modell sie bekommt.

## Fragen für deine Entscheidung

Stell dir für jeden Anwendungsfall diese Fragen:

1. Welche Daten kommen in die Anfragen? Sind Personendaten, Berufsgeheimnisse
   oder Firmengeheimnisse dabei?
2. Wie schwierig ist die Aufgabe? Reicht ein gutes Modell, oder brauchst du das
   beste?
3. Wie viele Anfragen erwartest du? Ein paar hundert pro Tag oder Millionen?
4. Wie wichtig ist es, dass sich die Antworten nicht plötzlich ändern?
5. Wer in deinem Team kümmert sich um die GPUs, wenn nachts etwas ausfällt?

Wenn du offene Modelle selbst betreiben willst, zeigt dir unser Beitrag
[LLMs auf Kubernetes betreiben](/de/blog/llms-on-kubernetes/), wie das mit
Ollama und vLLM geht.

## Fazit

Bei den schwierigsten Aufgaben sind GPT und Claude weiterhin vorne. Offene
Modelle reichen aber für viele Aufgaben in einer Firma. Dazu hast du bei ihnen
die volle Kontrolle darüber, wo deine Daten bearbeitet werden. Du musst dich
nicht für eine Seite entscheiden. Nutze beide dort, wo sie am besten passen.

Dabei hilft dir
[Keera](https://keera.ch/?utm_source=bespinian_blog&utm_medium=blog&utm_campaign=open_weight_vs_frontier_models).
Keera bietet offene Modelle in der Schweiz und Modelle wie GPT und Claude über
ein einziges Gateway an. Regeln für Datenflüsse und Budgets sind dabei. Mit
Keera Engine laufen offene Modelle auf Kubernetes, auf Schweizer GPUs oder in
deinem eigenen Cluster.
