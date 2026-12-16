---
title: "ChatGPT at Work and the Swiss Data Protection Act"
author: Lena Fuhrimann
pubDate: 2026-12-03
tags: ["ai", "llm", "data-protection", "revdsg", "compliance"]
description:
  "Many employees already use ChatGPT. What the revised Swiss Data Protection
  Act says about it and how to introduce AI tools properly."
image: ../../../assets/blog/message.jpg
draft: true
---

In most Swiss companies, employees already use ChatGPT. Often with their
personal account and often with customer data in their requests. So the company
has to ask itself whether it knows about this and whether it follows the Data
Protection Act. The revised Federal Act on Data Protection (revFADP, or revDSG
in German) has applied since 1 September 2023.

This post gives you an overview. It is not legal advice.

## When does the Data Protection Act apply?

The law protects personal data. That is any information that can be linked to a
person. Since the revision, data about companies is no longer covered.

When you work with ChatGPT, personal data comes up quickly, for example:

- a customer email you want to reply to
- a CV you want summarized
- meeting notes with names in them
- a support ticket with a phone number
- code with test data from production

Stricter rules apply to sensitive data. This includes health data, religious or
political views and information about criminal proceedings (Art. 5 lit. c FADP).

The Federal Data Protection and Information Commissioner (FDPIC) has made clear
that the Data Protection Act also applies to AI. No separate AI law is needed
for that.

## Personal account or company account?

The biggest difference is in the contract.

A Free or Plus account is a contract between OpenAI and the individual. The
company has no contract with OpenAI and no overview of what happens. By default,
the inputs may be used to train the models unless the person turns this off. For
the company, this means personal data goes to another company without a
contract.

Business, Enterprise and API are contracts with the company. According to
OpenAI, this data is not used for training by default. There is a data
processing agreement, and admins can control access, login and how long data is
kept. Companies in Switzerland and the European Economic Area (EEA) sign the
contract with OpenAI Ireland Ltd.

So if you want to use AI seriously, you need a company account. That still
leaves some questions open, though.

## Your obligations

### Processing on your behalf (Art. 9 FADP)

If OpenAI processes personal data for you, you need a contract for it. You also
have to check that the provider keeps the data safe. Look at which other
companies process the data and in which countries they are.

### Data going abroad (Art. 16 and 17 FADP)

Personal data may go abroad if the country has good data protection. EU
countries count. The US only counts if the US company takes part in the
Swiss-U.S. Data Privacy Framework. Otherwise you need extra contracts, usually
the so-called standard contractual clauses.

With ChatGPT, this is not entirely simple. Your contract partner is in Ireland,
but the data is also processed in the US and by other companies. For Enterprise
and API customers, OpenAI offers to store data in Europe. That region covers
Switzerland and the EEA together, so it is no guarantee for Switzerland. Also,
the storage location only tells you where the data is. Who may access it is a
different question. More on this in our post on
[the CLOUD Act and AI](/en/blog/cloud-act-ai/).

### Informing people (Art. 19 FADP)

If you process data about customers, applicants or employees with AI, your
privacy notice has to say so. It must mention who receives the data and which
countries it goes to.

### Data security (Art. 8 FADP)

You have to protect the data properly. That means a company login instead of
shared passwords, clear access rights and sensible deletion periods. One shared
account for the whole team is not enough.

### Impact assessment (Art. 22 FADP)

If processing poses a high risk for the people concerned, you have to do a data
protection impact assessment first. With AI, this can be needed quickly, for
example when it pre-sorts job applications or works with health data.

### Automated decisions (Art. 21 FADP)

Sometimes an AI decides something on its own that has serious consequences for a
person. You then have to tell the person. They can ask for a human to review the
decision. A chatbot that rejects loan applications by itself falls under this. A
tool that writes a draft which a person then checks usually does not.

### Correct data (Art. 6 para. 5 FADP)

Language models sometimes make things up, including about people. If you copy
such answers into an HR file or customer record without checking them, you may
end up storing wrong data.

### Record of processing (Art. 12 FADP)

The use of AI tools belongs in your record of processing activities. Companies
with fewer than 250 employees don't have to keep a record if their processing
only has a low risk.

## Professional secrecy

Law firms, medical practices, fiduciaries, banks and insurers have extra rules.
Professional secrecy (Art. 321 of the Swiss Criminal Code) and banking secrecy
(Art. 47 of the Banking Act) generally forbid passing on protected information.
Doing so is a criminal offense. Experts disagree on whether a foreign cloud
service is allowed under these rules. That is why many companies in these
industries use models that run in Switzerland at a Swiss provider for
confidential content.

## What are the penalties?

The law allows fines of up to CHF 250,000. They are imposed on the responsible
person, not on the company. Only people who act on purpose are fined. Examples
are breaking your duty to inform, sending data abroad without enough safeguards,
using a processor without a contract or not protecting the data well enough.

On top of that, it hurts your reputation when customer data shows up where it
does not belong.

## A simple checklist

1. Find out which AI tools are already in use, including the ones nobody
   officially allowed.
2. Sort your data into classes, for example public, internal, confidential and
   secret. Decide which tools are allowed for each class.
3. Write a short AI policy with examples. What may go into a request and what
   may not?
4. Provide good tools with company accounts. If there is no approved option,
   people will use their personal accounts.
5. Get your paperwork in order: data processing agreement, privacy notice,
   record of processing and, where needed, an impact assessment.
6. Put the rules in place technically. For example with company login, approved
   models and rules that only let confidential data reach models in Switzerland.
7. Train your employees. They should understand why a customer file does not
   belong in just any chat window.

## Conclusion

You can use ChatGPT in line with the Data Protection Act. Personal accounts with
customer data, however, hardly fit with the law. Even with a company account,
some questions remain, especially about data abroad and professional secrecy.
Many companies solve this with a mix. They use models like GPT or Claude for
non-critical tasks and models running in Switzerland for confidential data.

We built
[Keera](https://keera.ch/en/?utm_source=bespinian_blog&utm_medium=blog&utm_campaign=chatgpt_revdsg)
for this. Keera is a chat assistant that only offers the models your company
approves. It comes with rules for data flows and a log of every request. If you
need help with policies and processes, we can support you with
[Pragmatic AI Adoption](/en/services/pragmatic-ai-adoption/?utm_source=bespinian_blog&utm_medium=blog&utm_campaign=chatgpt_revdsg).
