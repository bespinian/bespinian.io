---
title: "What Is an LLM Gateway?"
author: Lena Fuhrimann
pubDate: 2026-12-03
tags: ["ai", "llm", "llm-gateway", "governance", "architecture"]
description:
  "An LLM gateway is a central point between your applications and AI models. We
  explain what it does and when you need one."
image: ../../../assets/blog/router.jpg
draft: true
---

Many companies start with AI the same way. Someone gets an API key from OpenAI
and builds a first prototype. A few months later, several teams use several
providers. The keys are spread across many repositories. Nobody knows exactly
who spends how much. And nobody can say which data goes to which model.

An LLM gateway helps you clean this up.

## What is an LLM gateway?

LLM stands for large language model, such as GPT or Claude. A gateway is a
service that sits between your applications and these models. Your applications
no longer send their requests straight to OpenAI or Anthropic. They send them to
the gateway, and the gateway passes them on.

```
  Chat app ─┐                      ┌─► GPT (OpenAI)
  Agent ────┼─►  LLM gateway  ─────┼─► Claude (Anthropic)
  IDE ──────┤                      ├─► Open model in Switzerland
  Backend ──┘                      └─► Model in your own cluster
```

Since all requests go through this one place, you can also control there who is
allowed to do what, what it costs and where the data goes.

Not much changes for your applications. Most gateways use the same interface as
OpenAI, and many also support Anthropic's. You only change the address and the
key in your configuration.

## What a gateway does

### One address for all models

Every provider has its own API format. The gateway translates between them, so
your teams only need to know one interface. If you want to switch models later,
you change it in the gateway and leave your code alone.

Many gateways also let you use names like `default` or `coding`. You decide
centrally which model is behind each name.

### Manage access in one place

The real provider API keys only live in the gateway. Teams and applications get
their own keys from the gateway, or they sign in with their company login. If
someone leaves the company or a key leaks, you block it in one place.

### Keep costs under control

Language models are billed by tokens. A token is roughly a piece of a word. A
badly configured agent can use up a lot of money overnight. The gateway counts
tokens per team or project. You can set budgets and always see who is spending
how much.

### Switch over when a provider has problems

If a provider is overloaded, the gateway can send the request to another model.
You can also route by cost. Simple tasks then go to a small, cheap model and
hard ones to a large model.

### Enforce rules for your data

For many Swiss companies, this is the most important part. The gateway sees
every request and can apply rules, for example:

- Confidential data may only go to models running in Switzerland.
- A certain team may only use approved models.
- Requests that contain names or phone numbers are blocked or anonymized.

This turns your AI policy into something that also applies technically.

### Keep a record

For every request, the gateway records who used which model, how many tokens it
took and how long it lasted. This helps with debugging and with audits.

Be careful if you also store the content of requests. Your logs will then often
contain personal data and confidential information. Think about what you keep,
for how long and who can see it.

## An example in code

With the OpenAI SDK for Python, it looks like this:

```python
import os
from openai import OpenAI

client = OpenAI(
    base_url="https://llm.example.ch/v1",
    api_key=os.environ["GATEWAY_API_KEY"],
)

response = client.chat.completions.create(
    model="default",
    messages=[{"role": "user", "content": "Summarize these meeting notes: ..."}],
)
print(response.choices[0].message.content)
```

You can also run Claude Code through the gateway. You set two environment
variables:

```bash
export ANTHROPIC_BASE_URL="https://llm.example.ch"
export ANTHROPIC_AUTH_TOKEN="$GATEWAY_API_KEY"
claude
```

The gateway decides which model is behind `default`. Your code does not need to
know.

## Isn't our existing API gateway enough?

You might already have an API gateway like Kong or Apigee. Those products are
built for regular APIs. Language models have a few special needs:

- Billing is by tokens, not by requests.
- Answers arrive piece by piece (streaming) and can take a long time.
- The important information is inside the request, for example which model is
  wanted.
- Every provider uses a different format.

Some API gateways now have AI add-ons. Whether they are enough depends on what
you need.

## When do you need an LLM gateway?

You don't need one for a single prototype. It is worth it as soon as one of
these points applies:

- Several teams or applications use AI.
- You use more than one provider.
- Costs are getting noticeable and nobody knows where they come from.
- You work with personal data or confidential information.
- You want to use AI agents that send many requests on their own.

## What to look for

There are open source projects like LiteLLM or Envoy AI Gateway that you can run
yourself. There are also ready-made services that someone runs for you.

Keep in mind that the gateway sees every single request. That makes it the most
sensitive part of your AI setup. So also ask where the gateway runs and who owns
the company running it. A gateway that enforces your rules but itself runs at a
US company only solves part of the problem. We explain why in our post on
[the CLOUD Act and AI](/en/blog/cloud-act-ai/).

More questions to ask:

- Does it support the OpenAI and Anthropic interfaces, including streaming and
  tool calls?
- Can it connect to your existing company login?
- Can you set rules per team and per type of data?
- What happens if the gateway goes down? Every AI application stops with it.

## Conclusion

An LLM gateway is one central place for access, costs and rules around AI. The
earlier you set one up, the less you have to clean up later.

We built a gateway like this ourselves.
[Keera Gateway](https://keera.ch/en/?utm_source=bespinian_blog&utm_medium=blog&utm_campaign=llm_gateway)
offers an OpenAI- and Anthropic-compatible interface for open models in
Switzerland and for models like GPT and Claude. It comes with budgets, rules for
data flows and a log of every request. We built it in Bern.
