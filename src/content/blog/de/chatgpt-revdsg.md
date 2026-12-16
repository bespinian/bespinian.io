---
title: "ChatGPT im Unternehmen und das revDSG"
author: Lena Fuhrimann
pubDate: 2026-12-03
tags: ["ai", "llm", "data-protection", "revdsg", "compliance"]
description:
  "Viele Mitarbeitende nutzen ChatGPT schon heute. Was das neue
  Datenschutzgesetz dazu sagt und wie du KI-Tools sauber einführst."
image: ../../../assets/blog/message.jpg
draft: true
---

In den meisten Schweizer Firmen nutzen Mitarbeitende ChatGPT bereits. Oft mit
dem privaten Account und oft mit Kundendaten in der Anfrage. Für die Firma
stellt sich deshalb die Frage, ob sie davon weiss und ob sie die Regeln des
Datenschutzgesetzes einhält. Das revidierte Datenschutzgesetz (revDSG) gilt seit
dem 1. September 2023.

Dieser Beitrag gibt dir einen Überblick. Er ist keine Rechtsberatung.

## Wann gilt das Datenschutzgesetz?

Das Gesetz schützt Personendaten. Das sind alle Angaben, die sich einer Person
zuordnen lassen. Daten über Firmen gehören seit der Revision nicht mehr dazu.

Bei der Arbeit mit ChatGPT kommen schnell Personendaten ins Spiel, zum Beispiel:

- eine Kunden-E-Mail, auf die du antworten willst
- ein Lebenslauf, den du zusammenfassen lässt
- ein Sitzungsprotokoll mit Namen
- ein Support-Ticket mit Telefonnummer
- Code mit Testdaten aus der Produktion

Für besonders schützenswerte Daten gelten strengere Regeln. Dazu gehören zum
Beispiel Gesundheitsdaten, religiöse oder politische Ansichten und Angaben zu
Strafverfahren (Art. 5 lit. c DSG).

Der Eidgenössische Datenschutzbeauftragte (EDÖB) hat klargestellt, dass das
Datenschutzgesetz auch für KI gilt. Dafür braucht es kein eigenes KI-Gesetz.

## Privater Account oder Firmen-Account?

Der grösste Unterschied liegt im Vertrag.

Ein Free- oder Plus-Account ist ein Vertrag zwischen OpenAI und der einzelnen
Person. Die Firma hat keinen Vertrag mit OpenAI und keinen Überblick darüber,
was passiert. Die Eingaben können standardmässig zum Training der Modelle
verwendet werden, ausser die Person schaltet das selbst aus. Für die Firma
bedeutet das, dass Personendaten ohne Vertrag an eine andere Firma gehen.

Die Angebote Business, Enterprise und API sind Verträge mit der Firma. Laut
OpenAI werden diese Daten standardmässig nicht zum Training verwendet. Es gibt
einen Vertrag zur Auftragsbearbeitung, und Admins können Zugriffe, Login und
Speicherdauer steuern. Firmen aus der Schweiz und dem Europäischen
Wirtschaftsraum (EWR) schliessen den Vertrag mit OpenAI Ireland Ltd ab.

Wenn du KI ernsthaft einsetzen willst, brauchst du also einen Firmen-Account.
Damit sind aber noch nicht alle Fragen geklärt.

## Deine Pflichten

### Auftragsbearbeitung (Art. 9 DSG)

Wenn OpenAI Personendaten für dich bearbeitet, brauchst du einen Vertrag dafür.
Du musst ausserdem prüfen, ob der Anbieter die Daten sicher behandelt. Schau dir
auch an, welche weiteren Firmen die Daten bearbeiten und in welchen Ländern sie
sitzen.

### Daten ins Ausland (Art. 16 und 17 DSG)

Personendaten dürfen ins Ausland, wenn das Land einen guten Datenschutz hat. Die
EU-Staaten gehören dazu. Die USA gehören nur dann dazu, wenn die US-Firma beim
Swiss-U.S. Data Privacy Framework mitmacht. Sonst braucht es zusätzliche
Verträge, meistens die sogenannten Standardvertragsklauseln.

Bei ChatGPT ist das nicht ganz einfach. Dein Vertragspartner sitzt zwar in
Irland, aber die Daten werden auch in den USA und bei weiteren Firmen
bearbeitet. Für Enterprise- und API-Kunden bietet OpenAI an, Daten in Europa zu
speichern. Diese Region umfasst die Schweiz und den EWR zusammen. Eine Garantie
für die Schweiz ist das also nicht. Ausserdem sagt der Speicherort nur, wo die
Daten liegen. Wer darauf zugreifen darf, ist eine andere Frage. Dazu mehr im
Beitrag [CLOUD Act und KI](/de/blog/cloud-act-ai/).

### Informieren (Art. 19 DSG)

Wenn du Daten von Kunden, Bewerbenden oder Mitarbeitenden mit KI bearbeitest,
muss das in deiner Datenschutzerklärung stehen. Dazu gehört, an wen die Daten
gehen und in welche Länder.

### Datensicherheit (Art. 8 DSG)

Du musst die Daten angemessen schützen. Dazu gehören ein Login über die Firma
statt geteilter Passwörter, klare Zugriffsrechte und sinnvolle Löschfristen. Ein
gemeinsamer Account für das ganze Team reicht dafür nicht.

### Folgenabschätzung (Art. 22 DSG)

Wenn eine Bearbeitung ein hohes Risiko für die betroffenen Personen hat, musst
du vorher eine Datenschutz-Folgenabschätzung machen. Bei KI kann das schnell
nötig sein, zum Beispiel wenn sie Bewerbungen vorsortiert oder mit
Gesundheitsdaten arbeitet.

### Automatische Entscheidungen (Art. 21 DSG)

Manchmal entscheidet eine KI ganz allein über etwas, das für eine Person
wichtige Folgen hat. Dann musst du die Person darüber informieren. Sie kann
verlangen, dass ein Mensch die Entscheidung überprüft. Ein Chatbot, der selbst
Kreditanträge ablehnt, fällt darunter. Ein Tool, das einen Entwurf schreibt, den
danach ein Mensch prüft, meistens nicht.

### Richtige Daten (Art. 6 Abs. 5 DSG)

Sprachmodelle erfinden manchmal Dinge, auch über Personen. Wenn du solche
Antworten ungeprüft in eine Personalakte oder ein Kundendossier übernimmst,
speicherst du womöglich falsche Daten.

### Verzeichnis (Art. 12 DSG)

Die Nutzung von KI-Tools gehört ins Verzeichnis der Bearbeitungstätigkeiten.
Firmen mit weniger als 250 Mitarbeitenden müssen kein Verzeichnis führen, wenn
ihre Bearbeitungen nur ein kleines Risiko haben.

## Berufsgeheimnis

Für Anwaltskanzleien, Arztpraxen, Treuhandfirmen, Banken und Versicherungen
gelten zusätzliche Regeln. Das Berufsgeheimnis (Art. 321 StGB) und das
Bankkundengeheimnis (Art. 47 BankG) verbieten es grundsätzlich, geschützte
Informationen weiterzugeben. Wer das trotzdem tut, macht sich strafbar. Ob ein
ausländischer Cloud-Dienst unter diesen Regeln erlaubt ist, ist unter Fachleuten
umstritten. Viele Firmen in diesen Branchen nutzen für vertrauliche Inhalte
deshalb Modelle, die bei einem Schweizer Anbieter in der Schweiz laufen.

## Welche Strafen drohen?

Das Gesetz sieht Bussen bis CHF 250'000 vor. Sie treffen die verantwortliche
Person und nicht die Firma. Bestraft wird nur, wer absichtlich handelt. Das gilt
zum Beispiel, wenn du deine Informationspflichten verletzt, Daten ohne
ausreichende Garantien ins Ausland gibst, eine Auftragsbearbeitung ohne Vertrag
machst oder die Daten nicht genug schützt.

Dazu kommt der Schaden für den Ruf, wenn Kundendaten an einem Ort auftauchen, wo
sie nicht hingehören.

## Eine einfache Checkliste

1. Finde heraus, welche KI-Tools bei euch schon genutzt werden. Auch die, die
   niemand offiziell erlaubt hat.
2. Teile eure Daten in Klassen ein, zum Beispiel öffentlich, intern, vertraulich
   und geheim. Leg fest, welche Tools für welche Klasse erlaubt sind.
3. Schreib eine kurze KI-Richtlinie mit Beispielen. Was darf in eine Anfrage und
   was nicht?
4. Stell gute Tools mit Firmen-Account bereit. Wenn es keine erlaubte
   Alternative gibt, greifen die Leute zum privaten Account.
5. Bring die Unterlagen in Ordnung: Vertrag zur Auftragsbearbeitung,
   Datenschutzerklärung, Verzeichnis und wo nötig eine Folgenabschätzung.
6. Setz die Regeln technisch um. Zum Beispiel mit Firmen-Login, freigegebenen
   Modellen und Regeln, die vertrauliche Daten nur an Modelle in der Schweiz
   lassen.
7. Schule deine Mitarbeitenden. Sie sollen verstehen, warum ein Kundendossier
   nicht in jedes beliebige Chatfenster gehört.

## Fazit

Du kannst ChatGPT im Einklang mit dem Datenschutzgesetz nutzen. Private Accounts
mit Kundendaten sind aber kaum mit dem Gesetz vereinbar. Auch mit einem
Firmen-Account bleiben Fragen offen, vor allem zu Daten im Ausland und zum
Berufsgeheimnis. Viele Firmen lösen das mit einer Mischung. Für unkritische
Aufgaben nutzen sie Modelle wie GPT oder Claude, für vertrauliche Daten Modelle,
die in der Schweiz laufen.

Dafür haben wir
[Keera](https://keera.ch/?utm_source=bespinian_blog&utm_medium=blog&utm_campaign=chatgpt_revdsg)
gebaut. Keera ist ein Chat-Assistent, der nur die Modelle anbietet, die deine
Firma freigibt. Regeln für Datenflüsse und ein Log für jede Anfrage sind dabei.
Wenn du Hilfe bei Richtlinien und Abläufen brauchst, unterstützen wir dich mit
[Pragmatic AI Adoption](/de/services/pragmatic-ai-adoption/?utm_source=bespinian_blog&utm_medium=blog&utm_campaign=chatgpt_revdsg).
