---
title: "The CLOUD Act and AI"
author: Lena Fuhrimann
pubDate: 2026-12-03
tags: ["ai", "llm", "cloud-act", "data-sovereignty", "compliance"]
description:
  "Just because your data is stored in Europe does not mean nobody else can
  access it. What the US CLOUD Act is, why it matters for AI and what Swiss
  companies can do."
image: ../../../assets/blog/observe.jpg
draft: true
---

If you ask an AI provider where your data is stored, you usually get a calming
answer. In Frankfurt, in Dublin or even in Zurich. But that only tells you where
the data is. What matters more is who can access it. That is what the US CLOUD
Act is about.

This post is not legal advice. It should help you judge the topic properly.

## What is the CLOUD Act?

The CLOUD Act is a US law from 2018. Before it, there was a court case because
Microsoft did not want to hand over emails to US authorities. The emails were
stored on servers in Ireland.

The law requires US providers of cloud and communication services to hand over
data to US authorities. This applies to all data the provider controls, even if
it is stored abroad.

So the location of the data center does not matter much. What counts is who
controls the data. This covers US companies and usually also their subsidiaries
abroad. If a company like "Microsoft Switzerland" or "OpenAI Ireland" belongs to
a US group, the CLOUD Act applies to it too.

In June 2025, the head of legal at Microsoft France confirmed this under oath
before the French Senate. He said he could not guarantee that data of French
customers would not go to US authorities.

### What about FISA 702?

Besides the CLOUD Act, there is a second law, Section 702 of the Foreign
Intelligence Surveillance Act. It allows US intelligence agencies to monitor the
communication of people outside the US. US providers have to help, and the
people affected never find out. Section 702 is politically disputed in the US.
For your risk analysis, though, it matters just as much as the CLOUD Act.

### Can a provider push back?

A provider can challenge an order if it breaks the law of another country. But
this only works for countries that have a special agreement with the US.
Switzerland has no such agreement.

## Why this matters even more for AI

For normal cloud storage, there is a good solution. You encrypt the data with a
key only you have. The provider then only sees unreadable data. With AI, that
does not work the same way.

### The model has to read the text

A language model cannot do anything with encrypted text. While the model works
on your request, the request sits unencrypted in the provider's memory. Your own
key protects the data on disk, but not while it is being processed. There are
techniques meant to protect this step as well (confidential computing). So far,
though, the big AI providers rarely offer them in a way you can verify.

### Requests contain a lot

Employees paste contracts, strategy papers, code, HR cases and customer emails
into their requests. That is what they use AI for. Today, even whole codebases
or many documents fit into a single request. That is why requests to an AI often
reveal more than a folder on a file server.

### Agents collect data themselves

An AI agent can access SharePoint, your CRM, your ticket system or Git on its
own. It collects information there and sends it to the model. It is harder to
control which data leaves the company than when a person pastes a text
themselves.

### No training does not mean nothing is stored

Many providers do not use your data for training. Still, they often keep it for
a while, for example to detect abuse. If you want nothing stored at all, you
usually need a special agreement.

## How big is the risk?

For most business data, the risk is fairly small. US authorities are unlikely to
take a targeted interest in a quote from a Swiss SME. Since September 2024,
personal data may also go to US companies that take part in the Swiss-U.S. Data
Privacy Framework.

For some organizations, though, it is about clear rules they have to follow:

- **Public authorities:** In November 2025, the Swiss data protection
  commissioners (privatim) published a recommendation. In most cases,
  authorities should not move very sensitive personal data into cloud software
  from large international providers. The only exception is when the authority
  encrypts the data itself and the provider has no access to the key. With AI,
  that is hardly possible.
- **Lawyers, doctors and fiduciaries:** Professional secrecy applies here.
  Breaking it is a criminal offense.
- **Banks and insurers:** Banking secrecy and FINMA's outsourcing rules apply.
- **Critical infrastructure and defense:** Security is at stake here.
- **Companies with valuable know-how:** For example in research, pharma and
  industry.

## What the storage location gives you

Many providers advertise that your data stays in the EU or in Switzerland. That
helps with data protection and some regulations. It does not help against the
CLOUD Act if the provider or its parent company is from the US. So always check
who owns the provider. This also applies to Swiss providers whose servers run at
Amazon, Microsoft or Google.

## What you can do

### Sort your data

Not every request is sensitive. Translating a press release can safely go to a
US model. A report on a company takeover should not. Sort your data into classes
and decide which models are allowed for each class.

### Enforce the rules technically

Rules on paper are quickly forgotten. An [LLM gateway](/en/blog/llm-gateway/)
puts them into practice. Confidential requests then only go to models at a
provider with no ties to the US. Keep in mind that the gateway itself sees every
request. So it also has to run at a suitable provider.

### Use open models in Switzerland

Open models like Mistral, Qwen, gpt-oss or the Swiss model Apertus can run at a
Swiss provider or in your own data center. For many tasks, they are good enough
today. We explain where they keep up and where they don't in
[Open-Weight Models vs. GPT and Claude](/en/blog/open-weight-vs-frontier-models/).

### Replace names

If you need a US model, you can replace names, addresses and other details with
placeholders before sending. You put them back into the answer afterwards. This
lowers the risk, but not to zero. The context often reveals more than the name.

### Read the contract

Some providers publish how often authorities have asked for data. Some promise
to challenge orders and to tell you about them where that is allowed. This does
not change the law. It does show you how seriously a provider takes the topic.

## Conclusion

You don't have to give up AI because of the CLOUD Act, and you don't have to ban
all US services. But you should decide on purpose which data may go to which
model. And you should enforce that rule technically. A model has to read your
request in plain text. So with AI, the key question is who runs the model.

With
[Keera](https://keera.ch/en/?utm_source=bespinian_blog&utm_medium=blog&utm_campaign=cloud_act_ai),
you run open models on Swiss GPUs or in your own cluster. You use models like
GPT and Claude where they fit. With rules for data flows, you decide what may go
where. We built Keera in Bern.
