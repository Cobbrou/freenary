---
title: Add assets and loans by hand
description: Count a home, crypto or a loan no bank syncs in your net worth, and keep its value up to date.
---

This page helps you add what no bank syncs to Freenary, such as a home, crypto, a car, a loan or cash, so it counts in your net worth. You enter its value and its transactions yourself; no bank is needed.

## Before you start

- An account on a running Freenary instance.
- The type you pick decides where the account counts, as [How account types change the totals](../explanation/account-types.md#which-figure-counts-which-account) explains. For example, **Real estate** counts as property and **Loan** as a debt. Crypto and a car have no type of their own: pick **Other (crypto, car…)**, which counts as other assets.

## Steps

### Add an account

1. In **Settings** › **Banks**, under **Entered by hand**, select **Add an asset or a loan**.
2. Fill in **Name**, **Type**, **Currency** and **Value**. For a loan, enter the amount left to repay.
3. Select **Add**.

The account shows under **Entered by hand**, on **Home** with **Entered by hand** as its bank, and in **Net worth**.

### Update its value

1. Under **Entered by hand**, select the account. Its settings page opens.
2. Under **Value**, enter the new value and select **Save value**.

### Record a transaction

1. On **Home**, select the account. Its page opens.
2. Next to **Transactions**, select **Add a transaction**.
3. Pick **Expense** or **Income**, fill in **Amount**, **Date**, **Description** and, if you want, **Counterparty (optional)**. Select **Save**.

A **Real estate** account has no **Add a transaction**: update its value instead.

The transaction shows in the account's list and in your budget, and the account's value moves by its amount: an expense lowers it, an income raises it. On a loan or a card, it moves what you owe instead: an expense raises it, an income lowers it, down to zero. Freenary categorises it like a transaction a bank sends, and matches it with its other leg when it moves money between two of your accounts.

To record a transaction from a script, call `portfolio.createManualTransaction` with an API key, as [Call the API with an API key](call-the-api.md) shows. `amountMinor` is negative for an expense, in the account's minor units; `category` is optional; a transaction created with one keeps it, so Freenary never matches it as a transfer between your accounts.

### Import transactions from a CSV file

1. Save the transactions as a CSV file of 1 MB and 5,000 lines at most. The first line names the columns, in any order:

   ```text
   date,amount,description,counterparty,category
   2026-12-01,-12.50,Bread,Bakery,groceries
   2026-12-02,1500,Salary,,
   ```

   - `date`, `amount` and `description` are required; `counterparty` and `category` can be empty or left out. Freenary ignores other columns.
   - `date` is `YYYY-MM-DD`. `amount` is in the account's currency, negative for an expense, with a dot or a comma before the decimals and no thousands separator.
   - Every line has as many cells as the first one. Put double quotes around a cell that holds the separator: with commas, write `"-12,50"`, not `-12,50`.
   - `category` is a category key, such as `groceries`, in lower or upper case, from the list `category` takes in `/api-reference/spec.json`; empty lets Freenary categorise the transaction.
   - A comma or a semicolon separates the columns; Freenary picks the one the first line uses.
   - The file is encoded in UTF-8 or Windows-1252.

2. On the account's page, next to **Transactions**, select **Import a CSV**.
3. Pick the file and select **Import**.

Freenary adds the transactions, moves the account's value by their total and shows how many it imported. A line already imported, with the same date, amount, description and counterparty, is skipped, so you can import an export that overlaps the previous one. If a line cannot be read, Freenary imports nothing and lists the lines to fix, such as **Line 3: date must be a day such as 2026-12-31**.

From a script, send the file's text as `csv` to `portfolio.importManualTransactions`, with the account's `accountId`. A file it cannot read answers `BAD_REQUEST`, with one `{ line, problem, value }` in `data.errors` per problem, such as `bad-date` or `cell-count`. A balance that would be too large answers `UNPROCESSABLE_CONTENT`. A member can import 20 files an hour; a file with lines to fix, or with no transaction, does not count.

### Edit or delete a transaction

1. In the account's list, select the transaction. Its details open.
2. Select **More actions**, then **Edit transaction** or **Delete transaction**.

Editing moves the value by the difference between the old and the new amount; deleting moves it back by the amount. A transaction a bank synced has neither action: its amount, date and description stay as the bank sent them.

### Delete an account

1. On the settings page of the account, under **Value**, select **Delete account**.
2. The dialog **Delete “Flat”?** opens, with the name of your account. Select **Delete account**.

Freenary deletes the account, its transactions and the history of its value.

## Check that it works

**Net worth** on **Home** includes the value you entered, converted into your reporting currency.

## If something goes wrong

- **Enter an amount, such as 250000 or 1250.50.** The value is not a number. Type digits, with a dot or a comma before the decimals.
- An account in a currency with no exchange rate does not count in net worth, and a line says so, as [How currencies are converted](../explanation/currencies.md) explains.

## Related

- [How account types change the totals](../explanation/account-types.md)
- [Manage your bank connections](manage-bank-connections.md)
