---
title: Turn on notifications
description: Get told when money arrives, and see notifications as browser notifications on your computer.
---

This page turns on the notifications that are off until you choose them, and shows them as system notifications of your browser. The settings are per account; the browser notifications are per browser.

## Before you start

- An account on a running Freenary instance, with its onboarding finished.
- For browser notifications, a browser that supports them, with a Freenary tab open: Freenary checks for new notifications every minute while a tab is open, and shows nothing while every tab is closed.

## Steps

1. In Freenary, open **Settings**, then **Notifications**, under **Preferences**.
2. Turn on **Income received**. After each sync, Freenary sends one notification for the money that sync imported into a current account, a card or an account of unknown type, such as **ACME Corp paid you 2 450,00 €** on **Main account**, or **Payments received: 3** with their total. Transfers between your own accounts, excluded transactions and the transactions of an excluded account never count, and each transaction is announced once.
3. To also see notifications outside the tab, turn on **Browser notifications**. The browser asks for permission the first time; select **Allow**.

**Transactions to check** stays on and has no switch.

## Check that it works

Under the **Browser notifications** switch, the line reads **Allowed by the browser**. After the next sync that imports money paid to you, the notification center shows the income notification, and with browser notifications on, your computer shows it too. Selecting a single payment opens that transaction; selecting a group of payments opens **Transactions**.

## If something goes wrong

- The line reads **Blocked by the browser** and the switch is greyed → the browser refused the permission. Allow notifications for the Freenary address in the site settings of the browser, next to the address bar, then turn the switch on again.
- The line reads **This browser cannot show notifications.** → the browser has no notification support. The notification center in the sidebar still shows every notification.
- No browser notification while the tab was closed → expected: browser notifications come from the open tab. The notification is waiting in the notification center.

## Related

- [How transactions get categories](../explanation/categorisation.md), for **Transactions to check**
- [Manage your bank connections](manage-bank-connections.md)
