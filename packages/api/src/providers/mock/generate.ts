import { createHash } from "node:crypto";

import { Faker, base, en, fr } from "@faker-js/faker";
import { Option } from "effect";
import { Temporal } from "temporal-polyfill";

import {
  instantOfPlainDate,
  isoStringOfInstant,
  plainDateOfInstant,
} from "../../lib/temporal";
import type {
  ProviderAccount,
  ProviderAccountType,
  ProviderHolding,
  ProviderTransaction,
} from "../types";
import { CARD_MERCHANTS, SECURITIES } from "./catalog";
import { openedOnOf } from "./session";

type MockAccountKind =
  | "checking"
  | "savings"
  | "pea"
  | "life-insurance"
  | "multi-currency";

interface MockAccountPlan {
  readonly currency: string;
  readonly iban?: string;
  readonly kind: MockAccountKind;
  readonly name: string;
  readonly providerAccountId: string;
  readonly type: ProviderAccountType;
}

type DescriptorStyle = "carte" | "paiement-cb" | "cb";

interface MockProfile {
  readonly cardSuffix: string;
  readonly checkingOpeningMinor: number;
  readonly descriptorStyle: DescriptorStyle;
  readonly employer: string;
  readonly holder: string;
  readonly homeCity: string;
  readonly insurer: { readonly amountMinor: number; readonly name: string };
  readonly landlord: string;
  readonly lifeInsuranceContributionMinor: number;
  readonly phone: { readonly amountMinor: number; readonly name: string };
  readonly rentMinor: number;
  readonly salaryMinor: number;
  readonly savingsOpeningMinor: number;
  readonly savingsTransferMinor: number;
}

interface DraftTransaction {
  readonly amountMinor: number;
  readonly creditorIban?: string;
  readonly creditorName?: string;
  readonly currency?: string;
  readonly debtorIban?: string;
  readonly debtorName?: string;
  readonly exchangeRate?: string;
  readonly merchantCategoryCode?: string;
  readonly originalAmountMinor?: number;
  readonly originalCurrency?: string;
  readonly pendingToday?: boolean;
  readonly remittance: string;
}

interface DayContext {
  readonly accounts: readonly MockAccountPlan[];
  readonly day: Temporal.PlainDate;
  readonly isToday: boolean;
  readonly profile: MockProfile;
  readonly providerAccountId: string;
}

const CURRENCY = "EUR";
const SECOND_CURRENCY = "USD";
const TRAVEL_CURRENCY = "GBP";
const USD_PER_EUR = 1.15;
const EXCHANGE_SPREAD = 0.005;
const EUR_PER_GBP = 1.17;
const EXCHANGE_RATE_DIGITS = 4;
const MULTI_CURRENCY_TOP_UP_DAY = 1;
const MULTI_CURRENCY_EUR_CARD_DAYS: readonly number[] = [4, 18];
const MULTI_CURRENCY_EXCHANGE_DAY = 7;
const MULTI_CURRENCY_USD_CARD_DAYS: readonly number[] = [9, 16, 23];
const MULTI_CURRENCY_GBP_CARD_DAY = 25;
const BOOKED = "BOOK";
const PENDING = "PDNG";
const CENTS_PER_EURO = 100;
const MS_PER_DAY = 24 * 60 * 60 * 1000;
const HISTORY_BEFORE_CONSENT_DAYS = 90;
const SESSION_ACCOUNT_SEPARATOR = ":";
const DIACRITICS = /\p{Diacritic}/gu;
const SATURDAY = 6;
const SUNDAY = 7;
const DECEMBER = 12;
const LAST_DAY_OF_DECEMBER = 31;
const SALARY_DAY = 28;
const SAVINGS_TRANSFER_DAY = 2;
const INSURANCE_DAY = 3;
const RENT_DAY = 5;
const PHONE_DAY = 8;
const LIFE_INSURANCE_DAY = 10;
const ELECTRICITY_DAY = 12;
const STREAMING_DAY = 15;
const MUSIC_DAY = 20;
const OWN_ACCOUNT_ELSEWHERE_DAY = 18;
const STREAMING_MINOR = 1349;
const MUSIC_MINOR = 1214;
const LIVRET_A_RATE = 0.024;
const EUROS_FUND_RATE = 0.025;
const DAYS_PER_YEAR = 365;
const PRICE_SWING = 0.04;
const PEA_PROBABILITY = 0.7;
const LIFE_INSURANCE_PROBABILITY = 0.5;
const SUMUP_PROBABILITY = 0.08;
const ATM_PROBABILITY = 0.05;
const REFUND_PROBABILITY = 0.06;
const AWAY_FROM_HOME_PROBABILITY = 0.15;
const ATM_AMOUNTS_EUROS = [20, 40, 50, 60, 100] as const;

const PHONE_PLANS = [
  { amountMinor: 1999, name: "FREE MOBILE" },
  { amountMinor: 2399, name: "SFR" },
  { amountMinor: 2999, name: "ORANGE SA" },
  { amountMinor: 1599, name: "BOUYGUES TELECOM" },
] as const;

const INSURERS = ["MAIF", "MACIF", "AXA FRANCE IARD", "ALLIANZ IARD"] as const;
const REFUND_REASONS = ["REMBOURSEMENT", "RESTO", "COURSES", "CADEAU"] as const;

const DAILY_CARD_COUNTS = [
  { value: 0, weight: 2 },
  { value: 1, weight: 3 },
  { value: 2, weight: 3 },
  { value: 3, weight: 2 },
] as const;

const EUR_CARD_MERCHANTS = [
  { descriptor: "FNAC", merchantCategoryCode: "5732" },
  { descriptor: "DECATHLON", merchantCategoryCode: "5941" },
  { descriptor: "SNCF CONNECT", merchantCategoryCode: "4112" },
] as const;

const USD_CARD_MERCHANTS = [
  { city: "SEATTLE", descriptor: "AMAZON.COM", merchantCategoryCode: "5942" },
  {
    city: "SAN FRANCISCO",
    descriptor: "UBER *TRIP",
    merchantCategoryCode: "4121",
  },
  { city: "NEW YORK", descriptor: "STARBUCKS", merchantCategoryCode: "5814" },
  {
    city: "CUPERTINO",
    descriptor: "APPLE.COM/BILL",
    merchantCategoryCode: "5818",
  },
] as const;

const ACCOUNT_KINDS = {
  checking: { name: "Compte de chèques", type: "CHECKING" },
  "life-insurance": { name: "Assurance vie", type: "LIFE_INSURANCE" },
  "multi-currency": { name: "Compte multidevise", type: "CHECKING" },
  pea: { name: "PEA", type: "PEA" },
  savings: { name: "Livret A", type: "LIVRET_A" },
} as const satisfies Record<
  MockAccountKind,
  { name: string; type: ProviderAccountType }
>;

const seededBy = (key: string): Faker => {
  const random = new Faker({ locale: [fr, en, base] });

  random.seed(createHash("sha256").update(key).digest().readUInt32BE(0));

  return random;
};

const bankText = (text: string): string =>
  text.normalize("NFD").replaceAll(DIACRITICS, "").toUpperCase();

const eurosToMinor = (
  random: Faker,
  minEuros: number,
  maxEuros: number
): number =>
  random.number.int({
    max: maxEuros * CENTS_PER_EURO,
    min: minEuros * CENTS_PER_EURO,
  });

const isoDay = (day: Temporal.PlainDate): string => day.toString();

const parseDay = (iso: string): Temporal.PlainDate =>
  Temporal.PlainDate.from(iso);

const twoDigits = (count: number): string => String(count).padStart(2, "0");

const daysBetween = (
  dateFrom: string,
  dateTo: string
): Temporal.PlainDate[] => {
  const days: Temporal.PlainDate[] = [];
  const end = parseDay(dateTo);

  for (
    let cursor = parseDay(dateFrom);
    Temporal.PlainDate.compare(cursor, end) <= 0;
    cursor = cursor.add({ days: 1 })
  ) {
    days.push(cursor);
  }

  return days;
};

const frenchMonth = (day: Temporal.PlainDate): string =>
  bankText(day.toLocaleString("fr-FR", { month: "long" }));

const salaryDayOf = (day: Temporal.PlainDate): number => {
  let payday = day.with({ day: SALARY_DAY });

  while (payday.dayOfWeek === SATURDAY || payday.dayOfWeek === SUNDAY) {
    payday = payday.subtract({ days: 1 });
  }

  return payday.day;
};

export const sessionOf = (providerAccountId: string): string =>
  providerAccountId.split(SESSION_ACCOUNT_SEPARATOR)[0] ?? providerAccountId;

const kindOf = (providerAccountId: string): string =>
  providerAccountId.split(SESSION_ACCOUNT_SEPARATOR)[1] ?? "";

export const planAccounts = (sessionId: string): MockAccountPlan[] => {
  const random = seededBy(`${sessionId}:accounts`);
  const kinds: MockAccountKind[] = ["checking", "savings"];

  if (random.datatype.boolean({ probability: PEA_PROBABILITY })) {
    kinds.push("pea");
  }

  if (random.datatype.boolean({ probability: LIFE_INSURANCE_PROBABILITY })) {
    kinds.push("life-insurance");
  }

  kinds.push("multi-currency");

  return kinds.map((kind) => ({
    currency: CURRENCY,
    iban:
      kind === "checking" || kind === "savings" || kind === "multi-currency"
        ? random.finance.iban({ countryCode: "FR", formatted: false })
        : undefined,
    kind,
    name: ACCOUNT_KINDS[kind].name,
    providerAccountId: `${sessionId}${SESSION_ACCOUNT_SEPARATOR}${kind}`,
    type: ACCOUNT_KINDS[kind].type,
  }));
};

const profileOf = (sessionId: string): MockProfile => {
  const random = seededBy(`${sessionId}:profile`);

  return {
    cardSuffix: random.string.numeric(4),
    checkingOpeningMinor: eurosToMinor(random, 800, 4500),
    descriptorStyle: random.helpers.arrayElement([
      "carte",
      "paiement-cb",
      "cb",
    ] as const),
    employer: bankText(random.company.name()),
    holder: bankText(random.person.fullName()),
    homeCity: bankText(random.location.city()),
    insurer: {
      amountMinor: eurosToMinor(random, 22, 75),
      name: random.helpers.arrayElement(INSURERS),
    },
    landlord: bankText(random.person.fullName()),
    lifeInsuranceContributionMinor:
      random.number.int({ max: 6, min: 1 }) * 50 * CENTS_PER_EURO,
    phone: random.helpers.arrayElement(PHONE_PLANS),
    rentMinor: random.number.int({ max: 28, min: 13 }) * 50 * CENTS_PER_EURO,
    salaryMinor: eurosToMinor(random, 2100, 4600),
    savingsOpeningMinor: eurosToMinor(random, 1500, 22_000),
    savingsTransferMinor:
      random.number.int({ max: 8, min: 1 }) * 50 * CENTS_PER_EURO,
  };
};

const cardRemittance = (
  profile: MockProfile,
  day: Temporal.PlainDate,
  merchant: string,
  city: string
): string => {
  const dd = twoDigits(day.day);
  const mm = twoDigits(day.month);
  const yy = String(day.year).slice(2);

  const styles = {
    carte: `CARTE ${dd}/${mm} ${merchant} ${city}`,
    cb: `CB ${merchant} ${dd}/${mm}/${yy}`,
    "paiement-cb": `PAIEMENT CB ${dd}${mm} ${merchant} CARTE ${profile.cardSuffix}`,
  } satisfies Record<DescriptorStyle, string>;

  return styles[profile.descriptorStyle];
};

const ibanOf = (
  accounts: readonly MockAccountPlan[],
  kind: MockAccountKind
): string | undefined =>
  accounts.find((account) => account.kind === kind)?.iban;

const hasAccount = (
  accounts: readonly MockAccountPlan[],
  kind: MockAccountKind
): boolean => accounts.some((account) => account.kind === kind);

const checkingRecurring = (context: DayContext): DraftTransaction[] => {
  const { accounts, day, profile, providerAccountId } = context;
  const date = day.day;
  const drafts: DraftTransaction[] = [];
  const monthKey = `${providerAccountId}:${isoDay(day).slice(0, 7)}`;

  if (date === salaryDayOf(day)) {
    drafts.push({
      amountMinor: profile.salaryMinor,
      debtorName: profile.employer,
      remittance: `VIR SEPA RECU /DE ${profile.employer} /MOTIF SALAIRE ${frenchMonth(day)} ${day.year}`,
    });
  }

  if (date === SAVINGS_TRANSFER_DAY) {
    drafts.push({
      amountMinor: -profile.savingsTransferMinor,
      creditorIban: ibanOf(accounts, "savings"),
      creditorName: profile.holder,
      remittance: "VIR SEPA EMIS VERS LIVRET A",
    });
  }

  if (date === INSURANCE_DAY) {
    drafts.push({
      amountMinor: -profile.insurer.amountMinor,
      creditorName: profile.insurer.name,
      remittance: `PRLV SEPA ${profile.insurer.name} ASSURANCE HABITATION`,
    });
  }

  if (date === RENT_DAY) {
    drafts.push({
      amountMinor: -profile.rentMinor,
      creditorName: profile.landlord,
      remittance: `VIR SEPA EMIS /A ${profile.landlord} /MOTIF LOYER ${frenchMonth(day)}`,
    });
  }

  if (date === PHONE_DAY) {
    drafts.push({
      amountMinor: -profile.phone.amountMinor,
      creditorName: profile.phone.name,
      remittance: `PRLV SEPA ${profile.phone.name}`,
    });
  }

  if (date === LIFE_INSURANCE_DAY && hasAccount(accounts, "life-insurance")) {
    drafts.push({
      amountMinor: -profile.lifeInsuranceContributionMinor,
      creditorName: profile.holder,
      remittance: "VIR SEPA EMIS VERS ASSURANCE VIE VERSEMENT PROGRAMME",
    });
  }

  if (date === ELECTRICITY_DAY) {
    drafts.push({
      amountMinor: -eurosToMinor(seededBy(`${monthKey}:edf`), 48, 145),
      creditorName: "EDF",
      remittance: "PRLV SEPA EDF CLIENTS PARTICULIERS",
    });
  }

  if (date === STREAMING_DAY) {
    drafts.push({
      amountMinor: -STREAMING_MINOR,
      merchantCategoryCode: "4899",
      pendingToday: true,
      remittance: cardRemittance(profile, day, "NETFLIX.COM", "AMSTERDAM"),
    });
  }

  if (date === MUSIC_DAY) {
    drafts.push({
      amountMinor: -MUSIC_MINOR,
      merchantCategoryCode: "5815",
      pendingToday: true,
      remittance: cardRemittance(profile, day, "SPOTIFY", "STOCKHOLM"),
    });
  }

  return drafts;
};

const checkingEveryday = (context: DayContext): DraftTransaction[] => {
  const { day, profile, providerAccountId } = context;
  const random = seededBy(`${providerAccountId}:${isoDay(day)}`);
  const drafts: DraftTransaction[] = [];
  const cardCount = random.helpers.weightedArrayElement([...DAILY_CARD_COUNTS]);

  for (let purchase = 0; purchase < cardCount; purchase += 1) {
    const city = random.datatype.boolean({
      probability: AWAY_FROM_HOME_PROBABILITY,
    })
      ? bankText(random.location.city())
      : profile.homeCity;

    if (random.datatype.boolean({ probability: SUMUP_PROBABILITY })) {
      drafts.push({
        amountMinor: -eurosToMinor(random, 3, 30),
        pendingToday: true,
        remittance: cardRemittance(
          profile,
          day,
          `SUMUP *${bankText(random.person.lastName())}`,
          city
        ),
      });

      continue;
    }

    const merchant = random.helpers.weightedArrayElement(
      CARD_MERCHANTS.map((candidate) => ({
        value: candidate,
        weight: candidate.weight,
      }))
    );

    drafts.push({
      amountMinor: -eurosToMinor(random, merchant.minEuros, merchant.maxEuros),
      merchantCategoryCode: merchant.merchantCategoryCode,
      pendingToday: true,
      remittance: cardRemittance(profile, day, merchant.descriptor, city),
    });
  }

  if (random.datatype.boolean({ probability: ATM_PROBABILITY })) {
    const dd = twoDigits(day.day);
    const mm = twoDigits(day.month);
    const yy = String(day.year).slice(2);

    drafts.push({
      amountMinor:
        -random.helpers.arrayElement(ATM_AMOUNTS_EUROS) * CENTS_PER_EURO,
      merchantCategoryCode: "6011",
      remittance: `RETRAIT DAB ${dd}/${mm}/${yy} ${profile.homeCity} CB*${profile.cardSuffix}`,
    });
  }

  if (random.datatype.boolean({ probability: REFUND_PROBABILITY })) {
    const friend = bankText(random.person.fullName());

    drafts.push({
      amountMinor: eurosToMinor(random, 5, 60),
      debtorIban: random.finance.iban({ countryCode: "FR", formatted: false }),
      debtorName: friend,
      remittance: `VIR INST ${friend} ${random.helpers.arrayElement(REFUND_REASONS)}`,
    });
  }

  return drafts;
};

const savingsDay = (context: DayContext): DraftTransaction[] => {
  const { accounts, day, profile } = context;
  const drafts: DraftTransaction[] = [];

  if (day.day === SAVINGS_TRANSFER_DAY) {
    drafts.push({
      amountMinor: profile.savingsTransferMinor,
      debtorIban: ibanOf(accounts, "checking"),
      debtorName: profile.holder,
      remittance: `VIR SEPA RECU DE ${profile.holder} VERS LIVRET A`,
    });
  }

  const isYearEnd = day.month === DECEMBER && day.day === LAST_DAY_OF_DECEMBER;

  if (isYearEnd) {
    drafts.push({
      amountMinor: Math.round(profile.savingsOpeningMinor * LIVRET_A_RATE),
      remittance: `INTERETS CREDITEURS ${day.year}`,
    });
  }

  return drafts;
};

const lifeInsuranceDay = (context: DayContext): DraftTransaction[] =>
  context.day.day === LIFE_INSURANCE_DAY
    ? [
        {
          amountMinor: context.profile.lifeInsuranceContributionMinor,
          debtorIban: ibanOf(context.accounts, "checking"),
          debtorName: context.profile.holder,
          remittance: "VERSEMENT PROGRAMME",
        },
      ]
    : [];

const exchangeRateText = (rate: number): string =>
  rate.toFixed(EXCHANGE_RATE_DIGITS);

const currencyExchange = (random: Faker): DraftTransaction[] => {
  const soldMinor = random.number.int({ max: 6, min: 2 }) * 50 * CENTS_PER_EURO;
  const rate = USD_PER_EUR * (1 - EXCHANGE_SPREAD);
  const boughtMinor = Math.round(soldMinor * rate);

  return [
    {
      amountMinor: -soldMinor,
      exchangeRate: exchangeRateText(rate),
      remittance: `CHANGE ${CURRENCY}/${SECOND_CURRENCY} VENTE ${CURRENCY}`,
    },
    {
      amountMinor: boughtMinor,
      currency: SECOND_CURRENCY,
      exchangeRate: exchangeRateText(rate),
      remittance: `CHANGE ${CURRENCY}/${SECOND_CURRENCY} ACHAT ${SECOND_CURRENCY}`,
    },
  ];
};

const multiCurrencyDay = (context: DayContext): DraftTransaction[] => {
  const { day, profile, providerAccountId } = context;
  const date = day.day;
  const random = seededBy(`${providerAccountId}:${isoDay(day)}`);
  const eurCardIndex = MULTI_CURRENCY_EUR_CARD_DAYS.indexOf(date);

  const usdCardIndex = MULTI_CURRENCY_USD_CARD_DAYS.indexOf(date);

  if (date === MULTI_CURRENCY_TOP_UP_DAY) {
    return [
      {
        amountMinor:
          random.number.int({ max: 8, min: 5 }) * 50 * CENTS_PER_EURO,
        debtorName: profile.employer,
        remittance: `VIR SEPA RECU /DE ${profile.employer} /MOTIF FRAIS DE MISSION`,
      },
    ];
  }

  if (eurCardIndex !== -1) {
    const merchant =
      EUR_CARD_MERCHANTS[eurCardIndex % EUR_CARD_MERCHANTS.length] ??
      EUR_CARD_MERCHANTS[0];

    return [
      {
        amountMinor: -eurosToMinor(random, 12, 90),
        merchantCategoryCode: merchant.merchantCategoryCode,
        pendingToday: true,
        remittance: cardRemittance(
          profile,
          day,
          merchant.descriptor,
          profile.homeCity
        ),
      },
    ];
  }

  if (date === MULTI_CURRENCY_EXCHANGE_DAY) {
    return currencyExchange(random);
  }

  if (usdCardIndex !== -1) {
    const merchant = random.helpers.arrayElement(USD_CARD_MERCHANTS);

    return [
      {
        amountMinor: -eurosToMinor(random, 4, 60),
        currency: SECOND_CURRENCY,
        merchantCategoryCode: merchant.merchantCategoryCode,
        pendingToday: true,
        remittance: cardRemittance(
          profile,
          day,
          merchant.descriptor,
          merchant.city
        ),
      },
    ];
  }

  if (date === MULTI_CURRENCY_GBP_CARD_DAY) {
    const poundsMinor = eurosToMinor(random, 8, 45);

    return [
      {
        amountMinor: -Math.round(poundsMinor * EUR_PER_GBP),
        exchangeRate: exchangeRateText(EUR_PER_GBP),
        merchantCategoryCode: "5812",
        originalAmountMinor: -poundsMinor,
        originalCurrency: TRAVEL_CURRENCY,
        pendingToday: true,
        remittance: cardRemittance(profile, day, "PRET A MANGER", "LONDON"),
      },
    ];
  }

  return [];
};

const ownAccountElsewhere = ({
  day,
  profile,
  providerAccountId,
}: DayContext): DraftTransaction[] => {
  if (day.day !== OWN_ACCOUNT_ELSEWHERE_DAY) {
    return [];
  }

  const random = seededBy(
    `${sessionOf(providerAccountId)}:own-account-elsewhere`
  );

  return [
    {
      amountMinor: -random.number.int({ max: 6, min: 1 }) * 50 * CENTS_PER_EURO,
      creditorName: profile.holder,
      remittance: `VIR SEPA EMIS /A ${profile.holder} /MOTIF COMPTE PERSO`,
    },
  ];
};

const DAY_GENERATORS = {
  checking: (context) => [
    ...checkingRecurring(context),
    ...checkingEveryday(context),
    ...ownAccountElsewhere(context),
  ],
  "life-insurance": lifeInsuranceDay,
  "multi-currency": multiCurrencyDay,
  pea: () => [],
  savings: savingsDay,
} satisfies Record<
  MockAccountKind,
  (context: DayContext) => DraftTransaction[]
>;

const isMockAccountKind = (kind: string): kind is MockAccountKind =>
  Object.hasOwn(DAY_GENERATORS, kind);

const toProviderTransaction = (
  draft: DraftTransaction,
  id: string,
  context: DayContext
): ProviderTransaction => {
  const iso = isoDay(context.day);
  const isPending = context.isToday && draft.pendingToday === true;

  return {
    amountMinor: draft.amountMinor,
    bookingDate: iso,
    creditorIban: draft.creditorIban,
    creditorName: draft.creditorName,
    currency: draft.currency ?? CURRENCY,
    debtorIban: draft.debtorIban,
    debtorName: draft.debtorName,
    exchangeRate: draft.exchangeRate,
    merchantCategoryCode: draft.merchantCategoryCode,
    originalAmountMinor: draft.originalAmountMinor,
    originalCurrency: draft.originalCurrency,
    providerTransactionId: id,
    remittanceLines: [draft.remittance],
    status: isPending ? PENDING : BOOKED,
    transactionDate: iso,
    valueDate: iso,
  };
};

export const generateTransactions = (
  providerAccountId: string,
  dateFrom: string,
  dateTo: string,
  today: Temporal.Instant
): ProviderTransaction[] => {
  const kind = kindOf(providerAccountId);

  if (!isMockAccountKind(kind)) {
    return [];
  }

  const sessionId = sessionOf(providerAccountId);
  const accounts = planAccounts(sessionId);
  const profile = profileOf(sessionId);
  const todayIso = isoDay(plainDateOfInstant(today));
  const lastDay = dateTo < todayIso ? dateTo : todayIso;

  return daysBetween(dateFrom, lastDay).flatMap((day) => {
    const context: DayContext = {
      accounts,
      day,
      isToday: isoDay(day) === todayIso,
      profile,
      providerAccountId,
    };

    return DAY_GENERATORS[kind](context).map((draft, index) =>
      toProviderTransaction(
        draft,
        `${providerAccountId}:${isoDay(day)}:${index}`,
        context
      )
    );
  });
};

const fractionOfYear = (today: Temporal.Instant): number =>
  (today.epochMilliseconds -
    instantOfPlainDate(plainDateOfInstant(today).with({ day: 1, month: 1 }))
      .epochMilliseconds) /
  MS_PER_DAY /
  DAYS_PER_YEAR;

const securityHolding = (
  providerAccountId: string,
  security: (typeof SECURITIES)[number],
  today: Temporal.Instant
): ProviderHolding => {
  const position = seededBy(`${providerAccountId}:${security.code}`);
  const quantity = Math.max(
    1,
    Math.round(
      position.number.int({ max: 12_000, min: 1500 }) / security.unitEuros
    )
  );

  const unitCost =
    security.unitEuros *
    position.number.float({ fractionDigits: 4, max: 1.05, min: 0.78 });

  const quote = seededBy(
    `${providerAccountId}:${security.code}:${isoDay(plainDateOfInstant(today))}`
  );

  const unitValue =
    security.unitEuros *
    (1 +
      quote.number.float({
        fractionDigits: 4,
        max: PRICE_SWING,
        min: -PRICE_SWING,
      }));

  const valuationMinor = Math.round(quantity * unitValue * CENTS_PER_EURO);
  const costMinor = Math.round(quantity * unitCost * CENTS_PER_EURO);

  return {
    code: security.code,
    codeType: "ISIN",
    currency: CURRENCY,
    label: security.label,
    providerHoldingId: `${providerAccountId}:${security.code}`,
    quantity: String(quantity),
    unitCost: unitCost.toFixed(4),
    unitValue: unitValue.toFixed(4),
    unrealisedGainMinor: valuationMinor - costMinor,
    valuationMinor,
    valuedAt: isoDay(plainDateOfInstant(today)),
  };
};

const eurosFundHolding = (
  providerAccountId: string,
  today: Temporal.Instant
): ProviderHolding => {
  const principalMinor = eurosToMinor(
    seededBy(`${providerAccountId}:fonds-euros`),
    4000,
    45_000
  );

  const valuationMinor = Math.round(
    principalMinor * (1 + EUROS_FUND_RATE * fractionOfYear(today))
  );

  return {
    currency: CURRENCY,
    label: "Fonds euros",
    providerHoldingId: `${providerAccountId}:fonds-euros`,
    quantity: "1",
    unitCost: (principalMinor / CENTS_PER_EURO).toFixed(2),
    unitValue: (valuationMinor / CENTS_PER_EURO).toFixed(2),
    unrealisedGainMinor: valuationMinor - principalMinor,
    valuationMinor,
    valuedAt: isoDay(plainDateOfInstant(today)),
  };
};

export const generateHoldings = (
  providerAccountId: string,
  today: Temporal.Instant
): ProviderHolding[] => {
  const kind = kindOf(providerAccountId);

  if (kind !== "pea" && kind !== "life-insurance") {
    return [];
  }

  const picks = seededBy(
    `${providerAccountId}:portfolio`
  ).helpers.arrayElements(SECURITIES, { max: 4, min: 2 });

  const securities = picks.map((security) =>
    securityHolding(providerAccountId, security, today)
  );

  return kind === "life-insurance"
    ? [eurosFundHolding(providerAccountId, today), ...securities]
    : securities;
};

const sumMinor = (amounts: readonly { amountMinor: number }[]): number =>
  amounts.reduce((total, entry) => total + entry.amountMinor, 0);

const ledgerStartOf = (sessionId: string, today: Temporal.Instant): string => {
  const openedOn = Option.match(openedOnOf(sessionId), {
    onNone: () => plainDateOfInstant(today),
    onSome: parseDay,
  });

  return isoDay(openedOn.subtract({ days: HISTORY_BEFORE_CONSENT_DAYS }));
};

const openingBalancesOf = (
  plan: MockAccountPlan,
  profile: MockProfile
): Map<string, number> => {
  if (plan.kind === "multi-currency") {
    const random = seededBy(`${plan.providerAccountId}:opening`);

    return new Map([
      [CURRENCY, eurosToMinor(random, 300, 1500)],
      [SECOND_CURRENCY, eurosToMinor(random, 100, 600)],
    ]);
  }

  return new Map([
    [
      CURRENCY,
      plan.kind === "checking"
        ? profile.checkingOpeningMinor
        : profile.savingsOpeningMinor,
    ],
  ]);
};

const balancesOf = (
  plan: MockAccountPlan,
  profile: MockProfile,
  today: Temporal.Instant
): Map<string, number> => {
  if (plan.kind === "pea" || plan.kind === "life-insurance") {
    return new Map([
      [
        CURRENCY,
        sumMinor(
          generateHoldings(plan.providerAccountId, today).map((holding) => ({
            amountMinor: holding.valuationMinor,
          }))
        ),
      ],
    ]);
  }

  const balances = openingBalancesOf(plan, profile);
  const history = generateTransactions(
    plan.providerAccountId,
    ledgerStartOf(sessionOf(plan.providerAccountId), today),
    isoDay(plainDateOfInstant(today)),
    today
  );

  for (const transaction of history) {
    balances.set(
      transaction.currency,
      (balances.get(transaction.currency) ?? 0) + transaction.amountMinor
    );
  }

  return balances;
};

export const generateAccounts = (
  sessionId: string,
  today: Temporal.Instant
): ProviderAccount[] => {
  const profile = profileOf(sessionId);
  const balanceAt = isoStringOfInstant(today);

  return planAccounts(sessionId).map((plan) => {
    const balances = balancesOf(plan, profile, today);
    const account = {
      balanceAt,
      balanceMinor: balances.get(plan.currency) ?? 0,
      currency: plan.currency,
      holderNames: [profile.holder],
      iban: plan.iban,
      name: plan.name,
      providerAccountId: plan.providerAccountId,
      type: plan.type,
    };

    return balances.size > 1
      ? {
          ...account,
          balances: [...balances].map(([currency, balanceMinor]) => ({
            balanceAt,
            balanceMinor,
            currency,
          })),
        }
      : account;
  });
};
