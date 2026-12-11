import type { ComponentProps } from "react";

import { traceOf } from "@/pages/assistant/model/execution";
import type { AssistantMessage } from "@/pages/assistant/ui/assistant-message";
import type { AssistantToolCall } from "@/pages/assistant/ui/assistant-tool-call";
import type { ChatList } from "@/pages/assistant/ui/chat-list";

type Message = ComponentProps<typeof AssistantMessage>["message"];

type ToolPart = ComponentProps<typeof AssistantToolCall>["part"];

type Part = Message["parts"][number];

type ChatListProps = ComponentProps<typeof ChatList>;

export const donutProgram = [
  'root = Card("Spending by group, November 2026", [total, chart])',
  'total = Stat("Total spent", 1834.2, "EUR")',
  'chart = DonutChart(["Daily living", "Housing", "Eating out"], [820.5, 700, 313.7], "EUR")',
].join("\n");

export const barProgram = [
  'root = Card("Income and spending, September to November 2026", [chart])',
  'chart = BarChart(["September", "October", "November"], [{name: "Incoming", values: [3200, 3200, 3350]}, {name: "Outgoing", values: [2810.4, 2975, 2650.9]}], "EUR")',
].join("\n");

const input = { from: "2026-11-01", to: "2026-11-30" };

export const spendingLookup: ToolPart = {
  input,
  output: { groups: [{ group: "Daily living", total: 820.5 }] },
  state: "output-available",
  toolCallId: "call_spending",
  type: "tool-get_spending_by_group",
};

export const cashFlowLookup: ToolPart = {
  input,
  output: { incoming: 3350, outgoing: 2650.9 },
  state: "output-available",
  toolCallId: "call_cash_flow",
  type: "tool-get_cash_flow",
};

export const runningLookup: ToolPart = {
  input,
  state: "input-available",
  toolCallId: "call_running",
  type: "tool-search_transactions",
};

export const failedLookup: ToolPart = {
  errorText: "The budget service did not answer in time.",
  input,
  state: "output-error",
  toolCallId: "call_failed",
  type: "tool-get_budget_vs_actual",
};

const step: Part = { type: "step-start" };

const thinking: Part = {
  state: "done",
  text: "The member asks where November's money went. Spending by group answers it; a donut shows the shares.",
  type: "reasoning",
};

const answer: Part = {
  text: [
    "In November you spent **€1,834.20**. Daily living took the largest share, then housing.",
    "",
    "```openui-lang",
    donutProgram,
    "```",
    "",
    "Eating out was €313.70, about €40 less than in October.",
  ].join("\n"),
  type: "text",
};

export const question: Message = {
  id: "question",
  parts: [{ text: "Where did my money go in November?", type: "text" }],
  role: "user",
};

export const finishedAnswer: Message = {
  id: "answer",
  parts: [step, thinking, spendingLookup, cashFlowLookup, step, answer],
  role: "assistant",
};

export const answerInProgress: Message = {
  id: "answer-live",
  parts: [
    step,
    { ...thinking, state: "streaming" },
    spendingLookup,
    runningLookup,
  ],
  role: "assistant",
};

export const failedAnswer: Message = {
  id: "answer-failed",
  parts: [step, failedLookup],
  role: "assistant",
};

export const finishedTrace = traceOf(finishedAnswer.parts, false);

export const liveTrace = traceOf(answerInProgress.parts, true);

const DAY = 86_400_000;

export const chats: NonNullable<ChatListProps["chats"]> = [
  {
    id: "november",
    title: "Where did my money go in November?",
    updatedAt: new Date(Date.now() - DAY / 8),
  },
  {
    id: "rent",
    title: "Can I afford a bigger flat?",
    updatedAt: new Date(Date.now() - DAY * 2),
  },
  { id: "untitled", title: null, updatedAt: new Date(Date.now() - DAY * 30) },
];

export const dashboards: NonNullable<ChatListProps["dashboards"]> = [
  {
    id: "overview",
    title: "Overview",
    updatedAt: new Date(Date.now() - DAY),
    widgetTypes: ["stat", "net_worth"],
  },
];
