---
title: Connect an AI subscription
description: Let the assistant use your own ChatGPT or Claude subscription.
---

This page connects your own ChatGPT (OpenAI) or Claude (Anthropic) subscription to the assistant behind **Ask**. Each member connects their own subscription in their own **Settings**; nobody else on the instance uses it. Once connected, every model the subscription offers appears in the model menu of **Ask**, next to the server model and the models on this device.

## Before you start

- You have a ChatGPT Plus or Pro plan, or a Claude Pro or Max plan.
- The operator has not turned subscriptions off. `AI_SUBSCRIPTIONS_ENABLED` is `true` by default; with `false`, you cannot connect one, and **Settings** › **Assistant** only lets you disconnect the subscriptions you connected before. See [Configuration](../reference/configuration.md#assistant).
- You finished your onboarding: until then every page, **Settings** included, sends you back to it.

## Steps

### ChatGPT

1. Open **Settings** › **Assistant**. In **Subscriptions**, select **Continue with ChatGPT**.
2. Select **Open the OpenAI sign-in page**. Sign in to ChatGPT in the new tab and allow plan usage.
3. The tab ends on a page that does not load, at an address that starts with `http://127.0.0.1:1455/auth/callback`. Copy the full address from the address bar.
4. Back in Freenary, paste it in **Address of the page that did not load**, then select **Connect**.

### Claude

1. Open **Settings** › **Assistant**. In **Subscriptions**, select **Connect Claude**.
2. Select **Open the Anthropic sign-in page**. Sign in to Claude in the new tab and authorize the access.
3. The tab shows a code. Copy all of it.
4. Back in Freenary, paste it in **Code shown by Claude**, then select **Connect**.

The sign-in must finish within 10 minutes of selecting **Continue with ChatGPT** or **Connect Claude**.

### Disconnect

Select **Disconnect** on the subscription row, then **Disconnect** again to confirm. The assistant stops using it at once.

## Check that it works

1. In **Settings** › **Assistant**, the subscription row reads **Connected as** followed by your account email, or **Connected**.
2. Open **Ask**, then open the model menu. Your models appear under **Your ChatGPT subscription** or **Your Claude subscription**.
3. Pick one and ask a question. The answer comes from your subscription.
4. When the model offers reasoning effort levels, a **Reasoning effort** menu appears next to the model menu. Pick a level before you ask.

## If something goes wrong

- **This sign-in timed out. Close this window and start again.** More than 10 minutes passed since you started the sign-in, or the server restarted. Start again.
- **This address or code belongs to another sign-in. Use the page this window opened.** The pasted value comes from an older sign-in. Use the tab this dialog opened.
- **No code found. Paste the full address or the whole code.** The pasted text holds no code. Copy the whole address or code again.
- **This ChatGPT account did not allow plan usage. Start again and allow it.** You declined plan usage on the ChatGPT consent page. Start again and allow it.
- **The provider refused this code. Close this window and start again.** The code was used already, or it expired. Start again.
- **Your subscription was signed out. Reconnect it in Settings › Assistant.** The provider refused to renew the sign-in, for example after you disconnected Freenary in the provider's settings. Select **Reconnect**.
- **Subscriptions are turned off on this instance.** The operator set `AI_SUBSCRIPTIONS_ENABLED=false`. Pick the server model or a model on this device. To remove your stored tokens, select **Disconnect** in **Settings** › **Assistant**.

> **TODO (unverified):** sign-in against the live OpenAI and Anthropic pages, the model lists both return for a subscription token, and Anthropic's acceptance of requests from Freenary.

## Related

- [How the assistant finds a model](../explanation/assistant.md)
- [Enable the assistant](enable-the-assistant.md)
- [Configuration](../reference/configuration.md#assistant)
