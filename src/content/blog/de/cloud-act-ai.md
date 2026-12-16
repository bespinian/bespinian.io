---
title: "CLOUD Act und KI"
author: Lena Fuhrimann
pubDate: 2026-12-03
tags: ["ai", "llm", "cloud-act", "data-sovereignty", "compliance"]
description:
  "Dass deine Daten in Europa liegen, heisst nicht, dass niemand sonst darauf
  zugreifen kann. Was der US CLOUD Act ist, warum er bei KI besonders wichtig
  ist und was Schweizer Firmen tun können."
image: ../../../assets/blog/observe.jpg
draft: true
---

Wenn du einen KI-Anbieter fragst, wo deine Daten liegen, bekommst du meistens
eine beruhigende Antwort. In Frankfurt, in Dublin oder sogar in Zürich. Damit
weisst du aber nur, wo die Daten gespeichert sind. Wichtiger ist, wer darauf
zugreifen kann. Darum geht es beim US CLOUD Act.

Dieser Beitrag ist keine Rechtsberatung. Er soll dir helfen, das Thema richtig
einzuschätzen.

## Was ist der CLOUD Act?

Der CLOUD Act ist ein US-Gesetz aus dem Jahr 2018. Vorher gab es einen
Rechtsstreit, weil Microsoft E-Mails nicht an US-Behörden herausgeben wollte.
Die E-Mails lagen auf Servern in Irland.

Das Gesetz verpflichtet US-Anbieter von Cloud- und Kommunikationsdiensten, Daten
an US-Behörden herauszugeben. Das gilt für alle Daten, die der Anbieter
kontrolliert, auch wenn sie im Ausland gespeichert sind.

Der Standort des Rechenzentrums spielt also keine grosse Rolle. Es kommt darauf
an, wer die Daten kontrolliert. Das betrifft US-Firmen und meistens auch ihre
Tochterfirmen im Ausland. Wenn eine Firma wie «Microsoft Schweiz» oder «OpenAI
Ireland» zu einem US-Konzern gehört, gilt der CLOUD Act auch für sie.

Im Juni 2025 hat der Rechtschef von Microsoft France das vor dem französischen
Senat unter Eid bestätigt. Er sagte, er könne nicht garantieren, dass Daten von
französischen Kunden nicht an US-Behörden gehen.

### Was ist mit FISA 702?

Neben dem CLOUD Act gibt es ein zweites Gesetz, Section 702 des Foreign
Intelligence Surveillance Act. Es erlaubt US-Geheimdiensten, die Kommunikation
von Menschen ausserhalb der USA zu überwachen. US-Anbieter müssen dabei helfen,
und die Betroffenen erfahren nichts davon. Section 702 ist in den USA politisch
umstritten. Für deine Risikoanalyse ist es aber genauso wichtig wie der CLOUD
Act.

### Kann sich ein Anbieter wehren?

Ein Anbieter kann sich gegen eine Anordnung wehren, wenn sie gegen das Recht
eines anderen Landes verstösst. Das geht aber nur bei Ländern, die mit den USA
ein spezielles Abkommen haben. Die Schweiz hat kein solches Abkommen.

## Warum das bei KI besonders wichtig ist

Bei normalem Cloud-Speicher gibt es eine gute Lösung. Du verschlüsselst die
Daten mit einem Schlüssel, den nur du hast. Der Anbieter sieht dann nur
unlesbare Daten. Bei KI funktioniert das so nicht.

### Das Modell muss den Text lesen können

Ein Sprachmodell kann mit verschlüsseltem Text nichts anfangen. Während das
Modell deine Anfrage bearbeitet, liegt sie unverschlüsselt im Speicher beim
Anbieter. Dein eigener Schlüssel schützt die Daten auf der Festplatte, aber
nicht während der Verarbeitung. Es gibt Techniken, die auch das schützen sollen
(Confidential Computing). Die grossen KI-Anbieter bieten sie bisher aber kaum so
an, dass du es überprüfen kannst.

### In Anfragen steckt viel

Mitarbeitende kopieren Verträge, Strategiepapiere, Code, Personalfälle und
Kundenmails in ihre Anfragen. Genau dafür nutzen sie KI ja. Heute passen sogar
ganze Codebasen oder viele Dokumente in eine einzige Anfrage. Deshalb verraten
die Anfragen an eine KI oft mehr als ein Ordner auf einem Fileserver.

### Agents holen sich selbst Daten

Ein KI-Agent kann selbst auf SharePoint, das CRM, das Ticketsystem oder Git
zugreifen. Er sammelt dort Informationen und schickt sie an das Modell. Welche
Daten dabei die Firma verlassen, ist schwerer zu kontrollieren, als wenn ein
Mensch selbst einen Text einfügt.

### Kein Training heisst nicht, dass nichts gespeichert wird

Viele Anbieter nutzen deine Daten nicht zum Training. Trotzdem speichern sie die
Daten oft eine Weile, zum Beispiel um Missbrauch zu erkennen. Damit gar nichts
gespeichert wird, brauchst du meistens eine spezielle Vereinbarung.

## Wie gross ist das Risiko?

Für die meisten Geschäftsdaten ist das Risiko eher klein. Die US-Behörden
interessieren sich kaum gezielt für die Offerte eines Schweizer KMU. Seit
September 2024 dürfen Personendaten ausserdem an US-Firmen gehen, die beim
Swiss-U.S. Data Privacy Framework mitmachen.

Für manche Organisationen geht es aber um klare Regeln, die sie einhalten
müssen:

- **Behörden:** Die Schweizer Datenschutzbeauftragten (privatim) haben im
  November 2025 eine Empfehlung veröffentlicht. Behörden sollen besonders heikle
  Personendaten meistens nicht in Cloud-Software grosser internationaler
  Anbieter auslagern. Eine Ausnahme gibt es nur, wenn die Behörde die Daten
  selbst verschlüsselt und der Anbieter keinen Zugriff auf den Schlüssel hat.
  Bei KI ist das kaum möglich.
- **Anwältinnen, Ärzte und Treuhänder:** Hier gilt das Berufsgeheimnis. Ein
  Verstoss ist strafbar.
- **Banken und Versicherungen:** Hier gelten das Bankkundengeheimnis und die
  Regeln der FINMA zur Auslagerung.
- **Kritische Infrastruktur und Rüstung:** Hier geht es um Sicherheit.
- **Firmen mit wertvollem Wissen:** Zum Beispiel in Forschung, Pharma und
  Industrie.

## Was der Speicherort bringt

Viele Anbieter werben damit, dass die Daten in der EU oder in der Schweiz
liegen. Das hilft beim Datenschutz und bei einigen Vorschriften. Gegen den CLOUD
Act hilft es nicht, wenn der Anbieter oder seine Mutterfirma aus den USA kommt.
Schau dir deshalb immer an, wem der Anbieter gehört. Das gilt auch für Schweizer
Anbieter, deren Server bei Amazon, Microsoft oder Google laufen.

## Was du tun kannst

### Daten einteilen

Nicht jede Anfrage ist heikel. Die Übersetzung einer Medienmitteilung kann ohne
Weiteres an ein US-Modell gehen. Ein Bericht über eine Firmenübernahme sollte
das nicht. Teil deine Daten deshalb in Klassen ein und leg fest, welche Modelle
für welche Klasse erlaubt sind.

### Regeln technisch durchsetzen

Regeln auf Papier werden schnell vergessen. Ein
[LLM-Gateway](/de/blog/llm-gateway/) setzt sie technisch um. Vertrauliche
Anfragen gehen dann nur an Modelle bei einem Anbieter ohne US-Bezug. Denk daran,
dass das Gateway selbst jede Anfrage sieht. Es muss also auch bei einem
passenden Anbieter laufen.

### Offene Modelle in der Schweiz nutzen

Offene Modelle wie Mistral, Qwen, gpt-oss oder das Schweizer Modell Apertus
kannst du bei einem Schweizer Anbieter oder in deinem eigenen Rechenzentrum
laufen lassen. Für viele Aufgaben sind sie heute gut genug. Wo sie mithalten und
wo nicht, erklären wir im Beitrag
[Open-Weight-Modelle vs. GPT/Claude](/de/blog/open-weight-vs-frontier-models/).

### Namen ersetzen

Wenn du ein US-Modell brauchst, kannst du Namen, Adressen und andere Angaben vor
dem Senden durch Platzhalter ersetzen. In der Antwort setzt du sie wieder ein.
Das senkt das Risiko, aber nicht auf null. Oft verrät der Zusammenhang mehr als
der Name.

### Auf den Vertrag achten

Manche Anbieter veröffentlichen, wie oft Behörden Daten verlangt haben. Manche
versprechen, sich gegen Anordnungen zu wehren und dich zu informieren, wenn das
erlaubt ist. Am Gesetz ändert das nichts. Es zeigt dir aber, wie ernst ein
Anbieter das Thema nimmt.

## Fazit

Du musst wegen des CLOUD Act nicht auf KI verzichten und auch nicht alle
US-Dienste verbieten. Du solltest aber bewusst entscheiden, welche Daten an
welches Modell gehen dürfen. Und du solltest diese Regel technisch durchsetzen.
Weil ein Modell deine Anfrage im Klartext lesen muss, kommt es bei KI vor allem
darauf an, wer das Modell betreibt.

Mit
[Keera](https://keera.ch/?utm_source=bespinian_blog&utm_medium=blog&utm_campaign=cloud_act_ai)
betreibst du offene Modelle auf Schweizer GPUs oder in deinem eigenen Cluster.
Modelle wie GPT und Claude nutzt du dort, wo es passt. Mit Regeln für
Datenflüsse legst du fest, was wohin darf. Entwickelt haben wir Keera in Bern.
