---
title: How savings goals work
description: What a savings goal follows, how its progress and the monthly amount it asks for are worked out, and what happens when a followed account is removed.
---

This page explains **Savings goals**: a target amount, with an optional target date, that a member saves towards. Goals are listed on the **Goals** page (`/goals`) and, when there are any, on Home. The figures come from `savingsGoals.list` in `packages/api/src/routers/savings-goals.ts`, built on `packages/api/src/lib/savings-goals.ts`.

## What a goal follows

A goal follows one of two things, chosen when it is created:

| Follows | Progress |
| --- | --- |
| Accounts | The sum of the current balances of the followed accounts. |
| A category | What left the cash-flow accounts for that category since the day the goal was created, less what came back. |

- Any account except a card or a loan can be followed. Several goals can follow the same account, and each counts its whole balance.
- The categories offered are the three saving categories: **Savings**, **Investments** and **Retirement & long-term savings**. Progress counts the transactions whose category is that one, on accounts that count in cash flow (see [How account types change the totals](account-types.md)), without excluded transactions or transactions of excluded accounts.

## Currency

The target is in the reporting currency, like a budget line: changing the reporting currency changes the currency of the target, not its number. Balances and transactions in another currency are converted, as described in [How currencies are converted](currencies.md). A balance or transaction with no exchange rate counts as zero.

## The monthly amount

When a goal has a target date and is not reached, its card says **Save {amount} a month to reach {name} by {date}**. The amount is what is left, divided by the whole months between today and the target date, rounded up to the next minor unit. With less than one month left, it asks for everything left.

| State | What the card says |
| --- | --- |
| Progress at or above the target | **Goal reached**, with no monthly amount |
| No target date | **{left} left** |
| Target date passed | **{left} left; the target date, {date}, has passed** |

## When a followed account is removed

Removing a bank connection or an account removes it from every goal that followed it. The goal stays. A goal left with no account says **This goal follows nothing: its accounts were removed. Edit it to pick others.**

## Limits

A member keeps at most 50 goals, and a goal follows at most 20 accounts.
