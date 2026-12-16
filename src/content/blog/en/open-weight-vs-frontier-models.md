---
title: "Open-Weight Models vs. GPT and Claude"
author: Lena Fuhrimann
pubDate: 2026-12-03
tags: ["ai", "llm", "open-weight", "data-sovereignty", "architecture"]
description:
  "When is an open model enough, and when do you need GPT or Claude? A
  comparison of quality, cost, control and data protection."
image: ../../../assets/blog/servers.jpg
draft: true
---

Two years ago, the choice was simple. If you wanted good results, you used GPT
or Claude. Open models were mostly for research and experiments. That has
changed. Open models have become good enough for many tasks. And for many Swiss
companies, where their data is processed has become more important.

In this post, we compare the two options.

## The terms

GPT (OpenAI), Claude (Anthropic) and Gemini (Google) are closed models. We also
call them frontier models here, because they lead on the hardest tasks. You use
them through the provider's interface or chat app. You never get the model
itself.

With open-weight models, the model itself is published. You can download it and
run it on your own servers or at a provider of your choice. Well-known examples
are Llama (Meta), Mistral, Qwen (Alibaba), DeepSeek, Gemma (Google) and gpt-oss
(OpenAI).

Open weight does not automatically mean open source. For most models, we don't
know which data they were trained on. One exception is Apertus. This Swiss model
was released in 2025 by EPFL, ETH Zurich and the Swiss National Supercomputing
Centre (CSCS). With Apertus, the training data and training process are open
too.

Licenses also differ a lot. Some models you can use freely, including for
commercial purposes. Others have their own licenses with restrictions. Read the
license before you build a model into a product.

## How good are open models?

Frontier models are still better at hard tasks. This applies for example to:

- complex problems that need many steps of thinking
- programming in large codebases
- long tasks where an agent uses many tools one after the other
- very long texts that the model really has to understand

For many everyday tasks, though, the difference is small. Often you won't notice
it at all:

- summarizing documents and meeting notes
- pulling information out of emails or invoices
- answering questions about your own documents
- translating and rewording texts
- writing drafts for texts and replies

Online rankings give you a first impression. But they don't test your tasks. So
take twenty to fifty real examples from your daily work and try several models
with them. That is the quickest way to see which model is good enough for you.

## What does it cost?

You pay for frontier models per token, which is roughly a piece of a word. You
have no fixed costs and need no hardware of your own. With many requests, or
with agents that process a lot of text, it can get expensive quickly.

If you run an open model yourself, you need GPUs. They cost money even when
nobody is sending a request. Small models run on a single GPU. The largest open
models need several expensive GPUs. You also have to take care of operations,
updates and outages. This pays off if your GPUs are well used. Or if legal
reasons leave you no other choice.

There is also a middle way. A Swiss provider runs open models for you, and you
pay per token.

## Control over your data

This is where the biggest difference lies.

If an open model runs at your place or at a Swiss provider with no ties to the
US, your requests stay in Switzerland. The US CLOUD Act does not apply then. We
explain why this matters especially for AI in
[The CLOUD Act and AI](/en/blog/cloud-act-ai/).

Frontier model providers change their models and retire old versions whenever
they want. A request that works well today may give different answers after an
update. An open model you run yourself stays the way it is until you switch it.

You can also train open models further with your own data. The data does not
have to go to another provider for that.

And you are less dependent. If you only use one provider, you have to accept
their prices and terms. Open models run at many providers and with many tools.

In return, you are responsible for security, availability and updates if you run
a model yourself.

## The comparison

|                        | GPT, Claude                  | Open model, hosted in CH | Open model, own cluster |
| ---------------------- | ---------------------------- | ------------------------ | ----------------------- |
| Hard tasks             | Best                         | Good, depends on model   | Good, depends on model  |
| Everyday tasks         | Very good                    | Very good                | Very good               |
| Cost                   | Per token                    | Per token                | Fixed GPU costs         |
| Effort to run          | None                         | Small                    | Large                   |
| Where is the data?     | At the provider, often EU/US | Switzerland              | With you                |
| CLOUD Act              | Applies                      | Depends on the provider  | Does not apply          |
| Who picks the version? | The provider                 | You choose               | You                     |

## Usually the answer is: both

In practice, few companies pick only one side. Most use both. The data involved
and how hard the task is then decide which model is used:

| Data class       | Example                                  | Model                          |
| ---------------- | ---------------------------------------- | ------------------------------ |
| Public, internal | Code without secrets, research           | GPT or Claude                  |
| Confidential     | Customer files, contracts, HR            | Open model in Switzerland      |
| Secret           | Professional secrecy, strategic projects | Open model in your own cluster |

For this table to be more than part of a policy, you need something that
enforces it. That is what an [LLM gateway](/en/blog/llm-gateway/) does. All
applications send their requests to the gateway, and the gateway decides which
model gets them.

## Questions for your decision

Ask yourself these questions for each use case:

1. What data goes into the requests? Is there personal data, information under
   professional secrecy or company secrets?
2. How hard is the task? Is a good model enough, or do you need the best one?
3. How many requests do you expect? A few hundred a day or millions?
4. How important is it that the answers don't suddenly change?
5. Who on your team looks after the GPUs when something breaks at night?

If you want to run open models yourself, our post
[Running LLMs on Kubernetes](/en/blog/llms-on-kubernetes/) shows you how to do
it with Ollama and vLLM.

## Conclusion

GPT and Claude are still ahead on the hardest tasks. But open models are good
enough for many tasks in a company. On top of that, they give you full control
over where your data is processed. You don't have to pick a side. Use both where
they fit best.

[Keera](https://keera.ch/en/?utm_source=bespinian_blog&utm_medium=blog&utm_campaign=open_weight_vs_frontier_models)
helps you with this. Keera offers open models in Switzerland and models like GPT
and Claude through a single gateway. It comes with rules for data flows and
budgets. With Keera Engine, open models run on Kubernetes, on Swiss GPUs or in
your own cluster.
