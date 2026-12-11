---
title: How the assistant finds a model
description: Where the assistant's answers come from, with and without a model on the server or a subscription.
---

The assistant behind **Ask** needs a language model. It can use a model the server calls, which the operator sets with `AI_BASE_URL` and `AI_MODEL`, a model of the member's own ChatGPT or Claude subscription, or a model that runs in the member's browser. This page describes what each member gets in each case, as `packages/api/src/assistant` and `apps/web/src/features/assistant-chat` do it. To connect a server model, see [Enable the assistant](../how-to/enable-the-assistant.md).

## With a server model

- The model menu in **Ask** lists the server model under **On your instance**. Questions go to the server's `/ai/chat` route, which calls the endpoint in `AI_BASE_URL` with the model in `AI_MODEL`.
- A member who has never picked a model gets the server model. A member who picked a model under **On this device** keeps that choice: the browser remembers it in local storage.

## Without a server model

- The server's chat route `/ai/chat` answers `503` with the body `unconfigured`, and the model menu in **Ask** has no **On your instance** entry.
- The assistant still works in a browser that has WebGPU, the browser interface for the graphics card. A member who has not picked a model gets Qwen3 4B on this device, or the smallest model in the list when Qwen3 4B is missing from it. **Ask** names that model above the question box, and the model menu lists the other models under **On this device**.
- Nothing downloads until the member asks a first question, in **Ask**, from **Home**, from the command menu or from the bar that changes a dashboard. The model then downloads once from Hugging Face, the model menu shows the progress, and the question is sent when the model is loaded. From then on the browser remembers the model like a model picked in the menu: it loads when the member opens **Ask** or a dashboard, and it stays the member's choice after the operator sets a server model.
- While a model on this device loads, **Cancel** next to the progress stops the download and frees the engine. The files already downloaded stay in the browser, so the next load picks up from them. After a cancel the model does not load again by itself: it loads when the member asks a question, picks it in the model menu or presses **Load**. A question waiting for the model goes back into the question box.
- In a browser without WebGPU, the bar that changes a dashboard reads **Use a browser with WebGPU, or set up an assistant model, to change dashboards**, and **Ask** shows **This browser has no WebGPU, which the assistant needs to run a model on this device. Use a current Chrome, Edge or Safari, or ask the operator to turn the assistant on in Settings › Assistant.**

## With a subscription

- A member who connected a subscription in **Settings** › **Assistant** sees every model the provider lists for that account in the model menu, under **Your ChatGPT subscription** or **Your Claude subscription**. The server asks the provider for the list with the member's token and keeps it for 5 minutes. To connect one, see [Connect an AI subscription](../how-to/connect-an-ai-subscription.md).
- Questions to a subscription model go to the same `/ai/chat` route, which names the model in its `source` field, such as `openai:<model>`. The server calls OpenAI's Responses API or Anthropic's Messages API with that member's token, never another member's.
- When the provider lists reasoning effort levels for the picked model, a **Reasoning effort** menu appears next to the model menu. It offers those levels among `none`, `minimal`, `low`, `medium`, `high`, `xhigh` and `max`, starts on the provider's default (OpenAI's listed default, `high` for Claude), and the browser remembers the member's pick. The chat route sends the level in its `effort` field, and the server passes it to the provider as `reasoningEffort` for OpenAI and `effort` for Anthropic. It answers `400` with `unsupported_effort` when the model does not list that level. A model without levels, the server model and the models on this device show no effort menu.
- Each subscription belongs to one member. The tokens are stored sealed with `BETTER_AUTH_SECRET` and renewed shortly before they expire, one renewal at a time. When the provider refuses a renewal, the server forgets the subscription and answers `409` with the body `subscription_expired`, and the member connects it again.
- With `AI_SUBSCRIPTIONS_ENABLED=false`, the server refuses to connect a subscription, list its models or chat with it: the chat route answers `403` with `subscriptions_disabled` for a subscription model. Members still see the subscriptions they connected in **Settings** › **Assistant**, and can only disconnect them; a member with none has no **Assistant** section. The stored tokens stay until the member disconnects. The server model and the models on this device stay available.

## Related

- [Enable the assistant](../how-to/enable-the-assistant.md)
- [Connect an AI subscription](../how-to/connect-an-ai-subscription.md)
- [Configuration](../reference/configuration.md#assistant)
