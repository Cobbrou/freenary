import type { ComponentProps } from "react";

import {
  bankSectionsOf,
  buildBankRows,
} from "@/features/bank-connection/model/bank-rows";
import type { BankRow } from "@/features/bank-connection/model/bank-rows";
import type { BankInstitution } from "@/features/bank-connection/model/use-bank-connections";
import type { BankActionsMenu } from "@/features/bank-connection/ui/bank-actions-menu";

export type BankConnection = ComponentProps<
  typeof BankActionsMenu
>["connection"];

type ConnectedAccount = BankConnection["accounts"][number];

export const checkingAccount: ConnectedAccount = {
  iban: "FR76 3000 6000 0112 3456 7890 189",
  id: "checking",
  inConsent: true,
  name: "Compte courant",
  providerShared: true,
  transactionCount: 412,
  type: "CHECKING",
};

export const livretAccount: ConnectedAccount = {
  iban: null,
  id: "livret-a",
  inConsent: true,
  name: "Livret A",
  providerShared: true,
  transactionCount: 18,
  type: "LIVRET_A",
};

export const jointAccount: ConnectedAccount = {
  iban: "FR76 3000 6000 0198 7654 3210 042",
  id: "joint",
  inConsent: false,
  name: "Compte joint",
  providerShared: true,
  transactionCount: 0,
  type: "CHECKING",
};

export const boursorama: BankConnection = {
  accounts: [checkingAccount, livretAccount, jointAccount],
  id: "connection-boursorama",
  institutionCountry: "FR",
  institutionId: "boursorama",
  institutionName: "Boursorama",
  lastSyncedAt: new Date(2026, 11, 9, 8, 30),
  status: "ACTIVE",
};

export const expiredRevolut: BankConnection = {
  accounts: [
    {
      iban: "LT12 1000 0111 0100 1000",
      id: "revolut",
      inConsent: true,
      name: null,
      providerShared: true,
      transactionCount: 96,
      type: "CHECKING",
    },
  ],
  id: "connection-revolut",
  institutionCountry: "LT",
  institutionId: "revolut",
  institutionName: "Revolut",
  lastSyncedAt: new Date(2026, 8, 2, 18, 0),
  status: "EXPIRED",
};

export const institutions: BankInstitution[] = [
  {
    bic: "BOUSFRPP",
    country: "FR",
    id: "boursorama",
    logo: null,
    name: "Boursorama",
  },
  {
    bic: "REVOLT21",
    country: "LT",
    id: "revolut",
    logo: null,
    name: "Revolut",
  },
  {
    bic: "BNPAFRPP",
    country: "FR",
    id: "bnp",
    logo: null,
    name: "BNP Paribas",
  },
  { bic: "CRLYFRPP", country: "FR", id: "lcl", logo: null, name: "LCL" },
  {
    bic: "SOGEFRPP",
    country: "FR",
    id: "societe-generale",
    logo: null,
    name: "Société Générale",
  },
  { bic: "NTSBDEB1", country: "DE", id: "n26", logo: null, name: "N26" },
];

export const connectedRow: BankRow = {
  connection: boursorama,
  description: "3 accounts · synced Dec 9",
  id: boursorama.id,
  institution: null,
  logo: null,
  name: "Boursorama",
};

export const pausedRow: BankRow = {
  connection: expiredRevolut,
  description: "Reconnect to sync 1 account",
  id: expiredRevolut.id,
  institution: null,
  logo: null,
  name: "Revolut",
};

export const availableRow: BankRow = {
  connection: null,
  description: null,
  id: "FR:bnp",
  institution: {
    bic: "BNPAFRPP",
    country: "FR",
    id: "bnp",
    logo: null,
    name: "BNP Paribas",
  },
  logo: null,
  name: "BNP Paribas",
};

export const bankRows = buildBankRows(
  institutions,
  [boursorama, expiredRevolut],
  "en"
);

export const bankSections = bankSectionsOf(bankRows, ["FR"], "en");
