---
title: Choose which banks members can connect with Powens
description: Activate Powens connectors, from Freenary or the Powens console, so their banks appear in the Freenary bank list.
---

This page helps you choose which banks Freenary offers when it uses Powens. In Powens, each bank is a **connector**: the Powens module that signs in to one bank and reads its accounts. A Powens domain lists every connector Powens has, but only the ones you **activate** reach Freenary. A bank you did not activate is missing from **Connect your bank** and **Search banks…** cannot find it. You activate connectors from Freenary, once it holds the configuration token of the domain, or in the Powens console.

## Before you start

- Freenary uses Powens as its bank provider. See [Configure Powens](configure-powens.md).
- You are the operator: only the operator sees **Settings** › **Services**.
- You can sign in to [the Powens console](https://console.powens.com) with the account that owns the domain set in **Powens domain** or `POWENS_DOMAIN`.
- You know which banks your members use. Freenary lists every activated connector, whatever country each member picked. See [How the bank list is built](../explanation/bank-list.md).

## Steps

### From Freenary

1. Give Freenary the configuration token of the domain, once. Powens creates it with the domain; copy it from the Powens console. Then open **Settings** › **Services**, select **Change** next to **Bank provider**, and paste it on **Step 5 of 5**, **Configuration token (optional)**. Or set `POWENS_CONFIG_TOKEN` in `.env`. Apply the change as [Configure Powens](configure-powens.md) explains.
2. In **Settings** › **Services**, select **Manage banks** next to **Bank provider**. The dialog **Manage banks** counts the banks of the domain and the activated ones, for example **34 of 1903 banks activated**, and lists the activated banks first.
3. Type the bank name in **Search banks…**, for example `Revolut`, and turn on its switch. Members see the bank in **Connect your bank** at once.
4. To take a bank out of the list, turn off its switch.

Once Freenary holds the configuration token, members see every bank in **Connect your bank** during onboarding and in **Settings** › **Bank accounts** › **Connect a bank**, activated or not. Selecting **Connect** on a bank that is not activated activates it for the whole domain, then opens its consent page. To keep a bank out of reach, leave the token out and activate banks in the Powens console only.

A change you make here is the same as **Activate** in the Powens console: it applies to every Powens product of the domain.

> **TODO (unverified):** whether Powens lists the connectors that are not activated when Freenary sends the configuration token, and whether it accepts `PUT /connectors/{uuid}` with `{"hidden": false}` from that token. The Powens API reference documents both, but no real domain has been tried.

### In the Powens console

1. In the Powens console, open your domain, then select **Connectors** in the left menu, under **DOMAIN**. The line above the table counts the connectors of the domain and the activated ones, for example **Total: 1903 connectors. Activated: 34.**

   ![The Powens Connectors page: the Country, Product and Connector state filters, Activate all, the line Total: 1903 connectors. Activated: 34. and an Activate button next to each connector](../images/19-powens-console-connectors-all.png)

2. To find the banks of one country, select **Country** and pick it. The count line now counts that country only. It can read **Activated: 0**: no bank of that country reaches Freenary yet.

   ![The Powens Connectors page filtered on Country Germany, reading Total: 1164 connectors. Activated: 0., with Activate next to every bank](../images/20-powens-console-connectors-germany.png)

3. Find a bank by name in **Filter connectors by name or UUID**, then select **Activate** next to it. The button then reads **Activated**. Repeat for every bank your members use. **Activate all** activates every connector the filters show.

   The console warns: **Please be aware that activating or deactivating a connector will take effect on every product.** A connector you activate is on for every Powens product of the domain, not only for the bank data Freenary reads.

4. To take a bank out of the list, select **Activated** next to it, or **Deactivate all**.

> **TODO (unverified):** what happens to an existing Freenary connection, and its next sync, after you deactivate its connector.

## Check that it works

1. In Freenary, open **Settings** › **Bank accounts** and select **Connect a bank**, or reach **Connect your bank** during onboarding.
2. Type the bank name in **Search banks…**. The bank you activated is in the list, with a **Connect** button.

Freenary keeps the list it got from Powens for one hour. A change made in **Manage banks** shows at once; a change made in the console shows within the hour, or at once after a server restart.

## If something goes wrong

- **No banks available** in **Connect your bank**. No connector is activated on the domain. Activate the banks your members use (step 3).
- **No banks match your search** for a bank that exists in the console. Its connector is not activated. Activate it.
- **Add a configuration token** in **Manage banks**. Freenary holds no configuration token. Select **Add the token** and follow step 1 of [From Freenary](#from-freenary).
- **Couldn’t load the banks** in **Manage banks**. Powens did not answer, or refused the configuration token. The server log shows `Bank provider catalogue failed`. Copy the token again from the console.
- **Couldn’t activate Revolut. Try again.** Powens refused the change, and the switch stays off. Try again, or activate the bank in the console.
- **Manage banks** reads **Apply your bank provider change first**. The server still runs another bank provider. Select **Apply now** in **Settings** › **Services**.
- An activated connector is still missing. Freenary leaves out connectors that Powens marks as hidden or restricted, and connectors that offer neither the **Transactions** product (`bank`) nor the **Wealth & Loans** product (`wealth`).
- **Could not load banks** in **Connect your bank**. Powens did not answer the request for the connector list. The server log shows `Bank institutions unavailable`. See [Configure Powens](configure-powens.md#if-something-goes-wrong).

## Related

- [Configure Powens](configure-powens.md)
- [How the bank list is built](../explanation/bank-list.md)
- [Connect your first bank](../tutorials/connect-your-first-bank.md)
