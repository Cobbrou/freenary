import { describe, expect, it } from "bun:test";

import { Temporal } from "temporal-polyfill";

import { rateBookOf } from "../fx/rate-book";
import {
  dateFromIsoString,
  instantOfPlainDate,
  plainDateOfInstant,
} from "../lib/temporal";
import {
  generateAccounts,
  generateTransactions,
} from "../providers/mock/generate";
import {
  accountsByIbanOf,
  exchangeFeeOf,
  isFundedByHolder,
  matchInternalTransfers,
  ownAccountLegs,
  ownerNamesConfirmedBy,
  pairedLegs,
  transferCandidateOf,
  transferCandidatesWhere,
  transferLegUpdates,
  withOwnerSignal,
} from "./internal-transfer";
import type { TransferCandidate, TransferPair } from "./internal-transfer";
import { ownCounterpartiesOf } from "./own-counterparty";

describe("matchInternalTransfers", () => {
  it("returns 0 for non-existent user", async () => {
    const matched = await matchInternalTransfers("nonexistent-user-id", null);

    expect(matched).toBe(0);
  });

  it("never throws on empty input", async () => {
    const matched = await matchInternalTransfers("", null);

    expect(matched).toBe(0);
  });
});

const leg = (id: string, accountId: string, amount: number) => ({
  accountId,
  amount,
  currency: "EUR",
  date: Temporal.Instant.from("2026-05-02T00:00:00Z"),
  id,
});

describe("transferLegUpdates", () => {
  const accountTypes = new Map([
    ["checking", "CHECKING"],
    ["joint", "CHECKING"],
    ["livret", "LIVRET_A"],
    ["pea", "PEA"],
  ]);

  it("files the current account leg of a deposit by where the money went", () => {
    const pairs = pairedLegs([
      leg("to-livret", "checking", -20_000),
      leg("livret-in", "livret", 20_000),
      leg("to-pea", "checking", -15_000),
      leg("pea-in", "pea", 15_000),
    ]);

    const { flagged, saved } = transferLegUpdates(pairs, accountTypes);

    expect(flagged.get("internal-transfer")?.toSorted()).toEqual(
      ["livret-in", "pea-in", "to-livret", "to-pea"].toSorted()
    );

    expect(saved).toEqual(
      new Map([
        ["savings", ["to-livret"]],
        ["securities", ["to-pea"]],
      ])
    );
  });

  it("leaves a move between two current accounts or out of savings without a category", () => {
    const pairs = pairedLegs([
      leg("to-joint", "checking", -5000),
      leg("joint-in", "joint", 5000),
      leg("from-livret", "livret", -8000),
      leg("checking-in", "checking", 8000),
    ]);

    const { flagged, saved } = transferLegUpdates(pairs, accountTypes);

    expect(flagged.get("internal-transfer")).toHaveLength(4);
    expect(saved.size).toBe(0);
  });
});

const MAY_SECOND = Temporal.Instant.from("2026-05-02T00:00:00Z");
const HOUR_MS = 60 * 60 * 1000;

const dollarRates = rateBookOf([
  {
    currency: "USD",
    date: Temporal.PlainDate.from("2026-05-01"),
    ratePerEur: 1.1,
  },
]);

const foreignLeg = (
  id: string,
  accountId: string,
  amount: number,
  currency: string,
  overrides: Partial<TransferCandidate> = {}
): TransferCandidate => ({
  accountId,
  amount,
  currency,
  date: MAY_SECOND,
  id,
  ...overrides,
});

const pairIds = (pairs: readonly TransferPair[]) =>
  pairs.map((pair) => [pair.outgoing.id, pair.incoming.id]);

const CHECKING_IBAN = "FR7630001007941234567890185";
const LIVRET_IBAN = "FR7630004000031234567890143";
const FRIEND_IBAN = "FR7630006000011234567890189";

interface LegIbans {
  account?: string;
  named?: string;
}

const pairsWithIbans = (out: LegIbans, into: LegIbans) =>
  pairIds(
    pairedLegs([
      foreignLeg("out", "checking", -2000, "EUR", {
        accountIban: out.account,
        counterpartyIban: out.named,
      }),
      foreignLeg("in", "livret", 2000, "EUR", {
        accountIban: into.account,
        counterpartyIban: into.named,
      }),
    ])
  );

describe("pairedLegs with IBANs", () => {
  it("pairs two legs when either one names the other account", () => {
    expect(
      pairsWithIbans(
        { account: CHECKING_IBAN },
        { account: LIVRET_IBAN, named: CHECKING_IBAN }
      )
    ).toEqual([["out", "in"]]);

    expect(
      pairsWithIbans(
        { account: CHECKING_IBAN, named: LIVRET_IBAN },
        { account: LIVRET_IBAN }
      )
    ).toEqual([["out", "in"]]);

    expect(
      pairsWithIbans({ account: CHECKING_IBAN }, { named: CHECKING_IBAN })
    ).toEqual([["out", "in"]]);
  });

  it("refuses two legs when the money came from someone else", () => {
    expect(
      pairsWithIbans(
        { account: CHECKING_IBAN },
        { account: LIVRET_IBAN, named: FRIEND_IBAN }
      )
    ).toEqual([]);

    expect(
      pairsWithIbans(
        { account: CHECKING_IBAN, named: LIVRET_IBAN },
        { account: LIVRET_IBAN, named: FRIEND_IBAN }
      )
    ).toEqual([]);
  });

  it("refuses a named account it cannot match to the other leg", () => {
    expect(pairsWithIbans({ named: FRIEND_IBAN }, {})).toEqual([]);
  });

  it("refuses two known accounts when no leg names the other one", () => {
    expect(
      pairsWithIbans({ account: CHECKING_IBAN }, { account: LIVRET_IBAN })
    ).toEqual([]);
  });

  it("falls back to amount, currency and date without IBANs to compare", () => {
    expect(pairsWithIbans({ account: CHECKING_IBAN }, {})).toEqual([
      ["out", "in"],
    ]);

    expect(
      pairsWithIbans({ account: CHECKING_IBAN }, { account: CHECKING_IBAN })
    ).toEqual([["out", "in"]]);
  });

  it("gives a leg to the pair an IBAN confirms first", () => {
    const pairs = pairedLegs([
      foreignLeg("out", "checking", -2000, "EUR", {
        accountIban: CHECKING_IBAN,
      }),
      foreignLeg("unrelated", "pea", 2000, "EUR"),
      foreignLeg("in", "livret", 2000, "EUR", {
        accountIban: LIVRET_IBAN,
        counterpartyIban: CHECKING_IBAN,
      }),
    ]);

    expect(pairIds(pairs)).toEqual([["out", "in"]]);
  });

  it("refuses legs in two currencies when the money came from someone else", () => {
    expect(
      pairedLegs(
        [
          foreignLeg("eur-out", "checking", -10_000, "EUR", {
            accountIban: CHECKING_IBAN,
          }),
          foreignLeg("usd-in", "dollars", 10_900, "USD", {
            counterpartyIban: FRIEND_IBAN,
          }),
        ],
        dollarRates
      )
    ).toEqual([]);
  });

  it("pairs an exchange inside one account that has an IBAN", () => {
    const pairs = pairedLegs(
      [
        foreignLeg("eur-out", "multi", -10_000, "EUR", {
          accountIban: CHECKING_IBAN,
        }),
        foreignLeg("usd-in", "multi", 10_900, "USD", {
          accountIban: CHECKING_IBAN,
        }),
      ],
      dollarRates
    );

    expect(pairIds(pairs)).toEqual([["eur-out", "usd-in"]]);
  });
});

describe("transferCandidateOf", () => {
  const stored = {
    ...foreignLeg("leg", "checking", -2000, "EUR"),
    creditorAccountIban: "fr76 3000 4000 0312 3456 7890 143",
    debtorAccountIban: CHECKING_IBAN,
  };

  it("takes the creditor of money going out and the debtor of money coming in", () => {
    expect(transferCandidateOf(stored, CHECKING_IBAN).counterpartyIban).toBe(
      LIVRET_IBAN
    );

    expect(
      transferCandidateOf({ ...stored, amount: 2000 }, null).counterpartyIban
    ).toBe(CHECKING_IBAN);
  });

  it("ignores the spacing and case of an IBAN, and reads a blank one as unknown", () => {
    expect(
      transferCandidateOf(stored, " fr7630004000031234567890143 ").accountIban
    ).toBe(LIVRET_IBAN);

    expect(transferCandidateOf(stored, " ").accountIban).toBeNull();
  });
});

describe("pairedLegs on the mock bank", () => {
  const today = Temporal.Instant.from("2026-03-31T10:00:00Z");
  const session = "mock_2026-03-01_0f8b6c1e-2d4a-4b7e-9c3f-5a6b7c8d9e0f";
  const accounts = generateAccounts(session, today);

  const candidates = accounts.flatMap(({ iban, providerAccountId }) =>
    generateTransactions(
      providerAccountId,
      "2026-01-01",
      "2026-03-31",
      today
    ).map((tx) =>
      transferCandidateOf(
        {
          accountId: providerAccountId,
          amount: tx.amountMinor,
          creditorAccountIban: tx.creditorIban ?? null,
          currency: tx.currency,
          date: instantOfPlainDate(Temporal.PlainDate.from(tx.bookingDate)),
          debtorAccountIban: tx.debtorIban ?? null,
          id: tx.providerTransactionId,
        },
        iban
      )
    )
  );

  it("pairs every monthly transfer to the Livret A", () => {
    const intoLivret = pairedLegs(candidates).filter(
      ({ incoming }) => incoming.accountId === `${session}:savings`
    );

    expect(intoLivret.map(({ outgoing }) => outgoing.accountId)).toEqual([
      `${session}:checking`,
      `${session}:checking`,
      `${session}:checking`,
    ]);
  });

  it("leaves a payment alone when a friend sends the same amount that day", () => {
    const livret = accounts.find(({ name }) => name === "Livret A");
    const payment = candidates.find(
      (tx) =>
        tx.accountId === `${session}:checking` &&
        tx.amount < 0 &&
        !tx.counterpartyIban
    );

    expect(livret?.iban).toBeDefined();
    expect(payment).toBeDefined();

    const legs = payment
      ? [
          payment,
          {
            ...payment,
            accountIban: livret?.iban,
            accountId: `${session}:savings`,
            amount: -payment.amount,
            id: "gift",
          },
        ]
      : [];

    expect(pairedLegs(legs)).toEqual([]);
  });
});

describe("transferCandidatesWhere", () => {
  it("leaves out the transactions the member decided and the ones already paired, but keeps the ones marked by their counterparty alone", () => {
    expect(
      transferCandidatesWhere(
        ["checking"],
        Temporal.Instant.from("2026-05-02T00:00:00Z")
      )
    ).toEqual({
      OR: [
        { isInternalTransfer: false },
        { isInternalTransfer: true, resolutionStage: "own-counterparty" },
      ],
      accountId: { in: ["checking"] },
      categoryOverride: false,
      date: { gte: dateFromIsoString("2026-04-28T00:00:00Z") },
    });
  });

  it("loads every transaction when nothing bounds the run", () => {
    expect(transferCandidatesWhere(["checking"], null).date).toBeUndefined();
  });
});

describe("pairedLegs across currencies", () => {
  it("pairs two accounts when the reference rate lands within tolerance", () => {
    const pairs = pairedLegs(
      [
        foreignLeg("eur-out", "checking", -10_000, "EUR"),
        foreignLeg("usd-in", "dollars", 10_800, "USD"),
      ],
      dollarRates
    );

    expect(pairIds(pairs)).toEqual([["eur-out", "usd-in"]]);
    expect(pairs[0]?.exchangeFeeMinor).toBe(182);
  });

  it("pairs an exchange inside one account holding two currencies", () => {
    const pairs = pairedLegs(
      [
        foreignLeg("eur-out", "multi", -10_000, "EUR"),
        foreignLeg("usd-in", "multi", 10_900, "USD", {
          date: MAY_SECOND.add({ milliseconds: HOUR_MS }),
        }),
      ],
      dollarRates
    );

    expect(pairIds(pairs)).toEqual([["eur-out", "usd-in"]]);
    expect(pairs[0]?.exchangeFeeMinor).toBe(91);
  });

  it("trusts the amount the bank converted even far from the reference rate", () => {
    const pairs = pairedLegs(
      [
        foreignLeg("eur-out", "checking", -10_000, "EUR", {
          originalAmount: 9500,
          originalCurrency: "USD",
        }),
        foreignLeg("usd-in", "dollars", 9500, "USD"),
      ],
      dollarRates
    );

    expect(pairIds(pairs)).toEqual([["eur-out", "usd-in"]]);
    expect(pairs[0]?.exchangeFeeMinor).toBe(1364);
  });

  it("refuses a pair more than 3% off the reference rate", () => {
    expect(
      pairedLegs(
        [
          foreignLeg("eur-out", "checking", -10_000, "EUR"),
          foreignLeg("usd-in", "dollars", 10_500, "USD"),
        ],
        dollarRates
      )
    ).toEqual([]);
  });

  it("refuses a pair more than a day apart", () => {
    expect(
      pairedLegs(
        [
          foreignLeg("eur-out", "checking", -10_000, "EUR"),
          foreignLeg("usd-in", "dollars", 11_000, "USD", {
            date: MAY_SECOND.add({ milliseconds: 25 * HOUR_MS }),
          }),
        ],
        dollarRates
      )
    ).toEqual([]);
  });

  it("chooses the outgoing leg closest to the reference rate", () => {
    const pairs = pairedLegs(
      [
        foreignLeg("further", "checking", -10_000, "EUR"),
        foreignLeg("closer", "joint", -9950, "EUR"),
        foreignLeg("usd-in", "dollars", 10_900, "USD"),
      ],
      dollarRates
    );

    expect(pairIds(pairs)).toEqual([["closer", "usd-in"]]);
  });

  it("does not pair across currencies without rates", () => {
    expect(
      pairedLegs([
        foreignLeg("eur-out", "checking", -10_000, "EUR"),
        foreignLeg("usd-in", "dollars", 11_000, "USD"),
      ])
    ).toEqual([]);
  });

  it("keeps pairing same-currency legs first", () => {
    const pairs = pairedLegs(
      [
        foreignLeg("eur-out", "checking", -10_000, "EUR"),
        foreignLeg("eur-in", "livret", 10_000, "EUR"),
        foreignLeg("usd-in", "dollars", 11_000, "USD"),
      ],
      dollarRates
    );

    expect(pairIds(pairs)).toEqual([["eur-out", "eur-in"]]);
  });
});

describe("exchangeFeeOf", () => {
  it("is what was sent beyond the reference value of what arrived", () => {
    expect(
      exchangeFeeOf(
        foreignLeg("eur-out", "checking", -10_000, "EUR"),
        foreignLeg("usd-in", "dollars", 10_780, "USD"),
        dollarRates
      )
    ).toBe(200);
  });

  it("is zero when more arrived than the reference rate gives", () => {
    expect(
      exchangeFeeOf(
        foreignLeg("eur-out", "checking", -10_000, "EUR"),
        foreignLeg("usd-in", "dollars", 11_200, "USD"),
        dollarRates
      )
    ).toBe(0);
  });

  it("is unknown without a rate for the currency received", () => {
    expect(
      exchangeFeeOf(
        foreignLeg("eur-out", "checking", -10_000, "EUR"),
        foreignLeg("gbp-in", "pounds", 8600, "GBP"),
        dollarRates
      )
    ).toBeNull();
  });
});

describe("transferLegUpdates fees", () => {
  it("reports the exchange fee under the outgoing leg", () => {
    const pairs = pairedLegs(
      [
        foreignLeg("eur-out", "checking", -10_000, "EUR"),
        foreignLeg("usd-in", "dollars", 10_800, "USD"),
        foreignLeg("to-livret", "checking", -5000, "EUR"),
        foreignLeg("livret-in", "livret", 5000, "EUR"),
      ],
      dollarRates
    );

    const { fees } = transferLegUpdates(
      pairs,
      new Map([
        ["checking", "CHECKING"],
        ["dollars", "CHECKING"],
        ["livret", "LIVRET_A"],
      ])
    );

    expect(fees).toEqual(new Map([["eur-out", 182]]));
  });
});

const DAY_MS = 24 * HOUR_MS;
const REVOLUT_IBAN = "LT601010012345678901";

const accountsByIban = accountsByIbanOf([
  { iban: CHECKING_IBAN, id: "checking" },
  { iban: LIVRET_IBAN, id: "livret" },
]);

const accountTypeOf = new Map([
  ["checking", "CHECKING"],
  ["livret", "LIVRET_A"],
]);

const memberOwn = ownCounterpartiesOf({
  overriddenMerchantKeys: [],
  stored: [{ isOwn: true, key: "MARIUS NOUCHET", kind: "name" }],
});

const named = (
  id: string,
  accountId: string,
  amount: number,
  name: string | null,
  overrides: Partial<TransferCandidate> = {}
): TransferCandidate =>
  foreignLeg(id, accountId, amount, "EUR", {
    accountIban: accountId === "checking" ? CHECKING_IBAN : LIVRET_IBAN,
    channel: "transfer",
    counterpartyNameKey: name,
    ...overrides,
  });

describe("pairedLegs between two banks", () => {
  it("pairs legs an IBAN confirms up to four days apart", () => {
    expect(
      pairIds(
        pairedLegs([
          named("out", "checking", -2000, null),
          named("in", "livret", 2000, null, {
            counterpartyIban: CHECKING_IBAN,
            date: MAY_SECOND.add({ milliseconds: 3 * DAY_MS }),
          }),
        ])
      )
    ).toEqual([["out", "in"]]);
  });

  it("keeps a day for legs nothing confirms", () => {
    expect(
      pairedLegs([
        foreignLeg("out", "checking", -2000, "EUR"),
        foreignLeg("in", "livret", 2000, "EUR", {
          date: MAY_SECOND.add({ milliseconds: 3 * DAY_MS }),
        }),
      ])
    ).toEqual([]);
  });

  it("pairs two accounts with IBANs when the legs name the member instead", () => {
    const legs = withOwnerSignal(
      [
        named("out", "checking", -2000, "MARIUS NOUCHET"),
        named("in", "livret", 2000, null, {
          date: MAY_SECOND.add({ milliseconds: DAY_MS }),
        }),
      ],
      memberOwn
    );

    expect(pairIds(pairedLegs(legs))).toEqual([["out", "in"]]);
  });

  it("refuses them when a leg names someone else", () => {
    const legs = withOwnerSignal(
      [
        named("out", "checking", -2000, "MARIUS NOUCHET"),
        named("in", "livret", 2000, "DUPONT JEAN"),
      ],
      memberOwn
    );

    expect(pairedLegs(legs)).toEqual([]);
  });
});

const detect = (legs: TransferCandidate[]) => {
  const candidates = withOwnerSignal(legs, memberOwn);
  const pairs = pairedLegs(candidates);
  const paired = new Set(
    pairs.flatMap(({ incoming, outgoing }) => [incoming.id, outgoing.id])
  );

  return transferLegUpdates(
    pairs,
    accountTypeOf,
    ownAccountLegs(candidates, paired, accountsByIban, memberOwn)
  );
};

describe("ownAccountLegs", () => {
  it("files a move into a linked savings account before its other leg arrives", () => {
    const { flagged, saved } = detect([
      named("to-livret", "checking", -5000, "LIVRET A", {
        counterpartyIban: LIVRET_IBAN,
      }),
    ]);

    expect(flagged).toEqual(new Map([["internal-transfer", ["to-livret"]]]));
    expect(saved).toEqual(new Map([["savings", ["to-livret"]]]));
  });

  it("leaves money sent to or received from the member's other bank out of every figure", () => {
    const { flagged, saved } = detect([
      named("to-revolut", "checking", -7000, "MARIUS NOUCHET", {
        counterpartyIban: REVOLUT_IBAN,
      }),
      named("from-revolut", "checking", 3000, "MARIUS NOUCHET"),
    ]);

    expect(flagged).toEqual(
      new Map([["own-counterparty", ["to-revolut", "from-revolut"]]])
    );

    expect(saved.size).toBe(0);
  });

  it("leaves a transfer to someone else and a card payment alone", () => {
    const { flagged } = detect([
      named("to-friend", "checking", -7000, "DUPONT JEAN"),
      named("card", "checking", -1200, "MARIUS NOUCHET", { channel: "card" }),
    ]);

    expect(flagged.size).toBe(0);
  });

  it("follows the counterparties the member declared", () => {
    const declared = ownCounterpartiesOf({
      overriddenMerchantKeys: [],
      stored: [{ isOwn: true, key: REVOLUT_IBAN, kind: "iban" }],
    });

    const legs = withOwnerSignal(
      [
        named("top-up", "checking", -2000, null, {
          counterpartyIban: REVOLUT_IBAN,
        }),
      ],
      declared
    );

    expect(
      ownAccountLegs(legs, new Set(), accountsByIban, declared).map(
        ({ leg: detected }) => detected.id
      )
    ).toEqual(["top-up"]);
  });
});

describe("ownerNamesConfirmedBy", () => {
  it("learns the names a bank gives the member from transfers an IBAN confirms", () => {
    const confirmedOut = named("out", "checking", -2000, "M NOUCHET MARIUS", {
      counterpartyIban: LIVRET_IBAN,
    });

    const unconfirmedIn = named("in", "livret", 2000, "MARIUS NOUCHET");
    const guessed = named("guess", "checking", -900, "DUPONT JEAN");

    expect(
      ownerNamesConfirmedBy(
        [confirmedOut, unconfirmedIn, guessed],
        [
          {
            evidence: "confirmed",
            incoming: unconfirmedIn,
            outgoing: confirmedOut,
          },
          {
            evidence: "unknown",
            incoming: named("x", "livret", 900, "AMAZON PAYMENTS"),
            outgoing: guessed,
          },
        ],
        accountsByIban
      )
    ).toEqual(new Set(["M NOUCHET MARIUS", "MARIUS NOUCHET"]));
  });
});

describe("own accounts on the mock bank", () => {
  const today = Temporal.Instant.from("2026-03-31T10:00:00Z");
  const session = "mock_2026-03-01_0f8b6c1e-2d4a-4b7e-9c3f-5a6b7c8d9e0f";
  const accounts = generateAccounts(session, today);
  const linked = accountsByIbanOf(
    accounts.map(({ iban, providerAccountId }) => ({
      iban: iban ?? null,
      id: providerAccountId,
    }))
  );

  const unsigned = accounts.flatMap(({ iban, providerAccountId }) =>
    generateTransactions(
      providerAccountId,
      "2026-01-01",
      "2026-03-31",
      today
    ).map((tx) =>
      transferCandidateOf(
        {
          accountId: providerAccountId,
          amount: tx.amountMinor,
          channel: "transfer",
          counterpartyName:
            tx.amountMinor < 0 ? tx.creditorName : tx.debtorName,
          creditorAccountIban: tx.creditorIban ?? null,
          currency: tx.currency,
          date: instantOfPlainDate(Temporal.PlainDate.from(tx.bookingDate)),
          debtorAccountIban: tx.debtorIban ?? null,
          id: tx.providerTransactionId,
        },
        iban
      )
    )
  );

  it("learns the holder from the Livret A transfer and finds the transfers to their other bank", () => {
    const own = ownCounterpartiesOf({
      overriddenMerchantKeys: [],
      stored: [...ownerNamesConfirmedBy(unsigned, [], linked)].map((key) => ({
        isOwn: true,
        key,
        kind: "name",
      })),
    });

    const candidates = withOwnerSignal(unsigned, own);
    const pairs = pairedLegs(candidates);
    const paired = new Set(
      pairs.flatMap(({ incoming, outgoing }) => [incoming.id, outgoing.id])
    );

    const elsewhere = ownAccountLegs(candidates, paired, linked, own).filter(
      ({ otherAccountId }) => otherAccountId === null
    );

    expect(
      elsewhere.map(({ leg: detected }) =>
        plainDateOfInstant(detected.date).toString()
      )
    ).toEqual(["2026-01-18", "2026-02-18", "2026-03-18"]);
  });
});

const PEA_IBAN = "FR7630004000039876543210987";
const PER_IBAN = "FR7630004000031122334455667";

const linkedLeg = (
  id: string,
  accountId: "checking" | "livret" | "pea" | "per",
  amount: number,
  overrides: Partial<TransferCandidate> = {}
): TransferCandidate =>
  foreignLeg(id, accountId, amount, "EUR", {
    accountIban: {
      checking: CHECKING_IBAN,
      livret: LIVRET_IBAN,
      pea: PEA_IBAN,
      per: PER_IBAN,
    }[accountId],
    channel: "transfer",
    fundedByHolder: accountId === "livret" || accountId === "pea",
    ...overrides,
  });

const savedBy = (legs: TransferCandidate[]) =>
  transferLegUpdates(
    pairedLegs(legs),
    new Map([
      ["checking", "CHECKING"],
      ["livret", "LIVRET_A"],
      ["pea", "PEA"],
      ["per", "RETIREMENT"],
    ])
  ).saved;

describe("isFundedByHolder", () => {
  it("knows the accounts only their holder can pay into", () => {
    expect(isFundedByHolder("LIVRET_A")).toBe(true);
    expect(isFundedByHolder("LDDS")).toBe(true);
    expect(isFundedByHolder("LIFE_INSURANCE")).toBe(true);
    expect(isFundedByHolder("PEA")).toBe(true);
    expect(isFundedByHolder("BROKERAGE")).toBe(true);
  });

  it("leaves out current accounts and the retirement plans an employer pays into", () => {
    expect(isFundedByHolder("CHECKING")).toBe(false);
    expect(isFundedByHolder("RETIREMENT")).toBe(false);
    expect(isFundedByHolder("EMPLOYEE_SAVINGS")).toBe(false);
  });
});

describe("transfers into a linked savings account whose bank names nothing", () => {
  it("files a move into a Livret A or a PEA by the account the money reached", () => {
    expect(
      savedBy([
        linkedLeg("to-livret", "checking", -20_000),
        linkedLeg("livret-in", "livret", 20_000, {
          date: MAY_SECOND.add({ milliseconds: DAY_MS }),
        }),
        linkedLeg("to-pea", "checking", -50_000),
        linkedLeg("pea-in", "pea", 50_000, {
          date: MAY_SECOND.add({ milliseconds: 3 * DAY_MS }),
        }),
      ])
    ).toEqual(
      new Map([
        ["savings", ["to-livret"]],
        ["securities", ["to-pea"]],
      ])
    );
  });

  it("does not pair a card payment with a deposit of the same amount", () => {
    expect(
      pairedLegs([
        linkedLeg("card", "checking", -20_000, { channel: "card" }),
        linkedLeg("livret-in", "livret", 20_000),
      ])
    ).toEqual([]);
  });

  it("needs an IBAN or a name for a retirement plan, which an employer can pay into", () => {
    expect(
      pairedLegs([
        linkedLeg("out", "checking", -20_000),
        linkedLeg("per-in", "per", 20_000),
      ])
    ).toEqual([]);
  });

  it("keeps out legs more than four days apart", () => {
    expect(
      pairedLegs([
        linkedLeg("out", "checking", -20_000),
        linkedLeg("livret-in", "livret", 20_000, {
          date: MAY_SECOND.add({ milliseconds: 5 * DAY_MS }),
        }),
      ])
    ).toEqual([]);
  });

  it("pairs a deposit the Livret A books days later by the day the transfer was made", () => {
    const madeOn = Temporal.Instant.from("2026-10-07T00:00:00Z");

    expect(
      savedBy([
        linkedLeg("to-livret", "checking", -80_000, {
          date: madeOn,
          transactionDate: madeOn,
        }),
        linkedLeg("livret-in", "livret", 80_000, {
          date: Temporal.Instant.from("2026-10-16T00:00:00Z"),
          transactionDate: madeOn,
        }),
      ])
    ).toEqual(new Map([["savings", ["to-livret"]]]));
  });

  it("compares booking days when a bank gives no transaction day", () => {
    expect(
      pairedLegs([
        linkedLeg("out", "checking", -20_000, { transactionDate: null }),
        linkedLeg("livret-in", "livret", 20_000, {
          date: MAY_SECOND.add({ milliseconds: 9 * DAY_MS }),
          transactionDate: null,
        }),
      ])
    ).toEqual([]);
  });

  it("keeps pairing legs booked close together whatever their transaction days", () => {
    expect(
      pairIds(
        pairedLegs([
          linkedLeg("out", "checking", -20_000, {
            transactionDate: MAY_SECOND.subtract({ milliseconds: 9 * DAY_MS }),
          }),
          linkedLeg("livret-in", "livret", 20_000, {
            date: MAY_SECOND.add({ milliseconds: DAY_MS }),
          }),
        ])
      )
    ).toEqual([["out", "livret-in"]]);
  });

  it("pairs a deposit with the closest debit of the same amount", () => {
    expect(
      pairIds(
        pairedLegs([
          linkedLeg("earlier", "checking", -20_000, {
            date: MAY_SECOND.subtract({ milliseconds: 3 * DAY_MS }),
            transactionDate: null,
          }),
          linkedLeg("closest", "checking", -20_000, { transactionDate: null }),
          linkedLeg("livret-in", "livret", 20_000, {
            date: MAY_SECOND.add({ milliseconds: DAY_MS }),
            transactionDate: null,
          }),
        ])
      )
    ).toEqual([["closest", "livret-in"]]);
  });

  it("prefers a pair an IBAN confirms", () => {
    const pairs = pairedLegs([
      linkedLeg("guess", "checking", -20_000),
      linkedLeg("named", "checking", -20_000, {
        counterpartyIban: LIVRET_IBAN,
      }),
      linkedLeg("livret-in", "livret", 20_000),
    ]);

    expect(pairIds(pairs)).toEqual([["named", "livret-in"]]);
  });
});
