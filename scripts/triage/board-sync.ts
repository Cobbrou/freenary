#!/usr/bin/env bun
import { appendFile } from "node:fs/promises";

import { Data, Effect } from "effect";

import {
  BOARD_REENTRY_ACTIONS,
  belongsOnBoard,
  NO_SUGGESTION,
  planBoard,
  suggestMilestone,
} from "./board";
import type { Milestone, Suggestion } from "./board";
import {
  addProjectItem,
  clearProjectItemField,
  getBoardState,
  setProjectItemArchived,
  setProjectItemField,
} from "./github";
import type { GitHubClient, ProjectField, ProjectFieldValue } from "./github";
import type { Answers } from "./subq";
import { TRIAGE_BOARD } from "./taxonomy";

export interface TriageResult {
  readonly answers: Answers;
  readonly openMilestones: readonly Milestone[];
  readonly duplicateOf: number | undefined;
}

export interface BoardSync {
  readonly lines: readonly string[];
  readonly suggestion: Suggestion | undefined;
}

export const isReentry = (action: string | undefined): boolean =>
  BOARD_REENTRY_ACTIONS.some((reentry) => reentry === action);

const warn = (message: string) =>
  Effect.sync(() => console.log(`::warning::${message}`));

type FieldWrite =
  | { readonly kind: "option"; readonly name: string }
  | { readonly kind: "value"; readonly value: ProjectFieldValue }
  | { readonly kind: "clear" };

const CLEAR: FieldWrite = { kind: "clear" };

const writeField = Effect.fnUntraced(function* writeField(
  client: GitHubClient,
  ids: { readonly projectId: string; readonly itemId: string },
  fields: readonly ProjectField[],
  name: string,
  write: FieldWrite
) {
  const field = fields.find((candidate) => candidate.name === name);

  if (!field) {
    yield* warn(
      `The triage board has no ${name} field, so triage left it unset.`
    );

    return;
  }

  if (write.kind === "clear") {
    yield* clearProjectItemField(client, ids, field.id);

    return;
  }

  if (write.kind === "value") {
    yield* setProjectItemField(client, ids, field.id, write.value);

    return;
  }

  const option = field.options.find(
    (candidate) => candidate.name === write.name
  );

  if (!option) {
    yield* warn(
      `The ${name} field of the triage board has no ${write.name} option, so triage cleared it.`
    );

    yield* clearProjectItemField(client, ids, field.id);

    return;
  }

  yield* setProjectItemField(client, ids, field.id, {
    singleSelectOptionId: option.id,
  });
});

export const syncBoard = Effect.fnUntraced(function* syncBoard(
  client: GitHubClient,
  number: number,
  input: { readonly reentry: boolean; readonly triage?: TriageResult }
) {
  const state = yield* getBoardState(client, number, TRIAGE_BOARD.number);
  const action = planBoard({
    belongs: belongsOnBoard(state),
    item: state.item,
    reentry: input.reentry,
  });

  if (action === "archive" && state.item) {
    yield* setProjectItemArchived(
      client,
      { itemId: state.item.id, projectId: state.projectId },
      true
    );

    return { lines: ["Board: archived"], suggestion: undefined };
  }

  if (action === "none" || action === "archive") {
    return { lines: ["Board: unchanged"], suggestion: undefined };
  }

  if (!input.triage) {
    return {
      lines: ["Board: left to the next triage run"],
      suggestion: undefined,
    };
  }

  const itemId =
    action === "add" || !state.item
      ? yield* addProjectItem(client, state.projectId, state.issueId)
      : state.item.id;

  const ids = { itemId, projectId: state.projectId };

  if (action === "unarchive") {
    yield* setProjectItemArchived(client, ids, false);
  }

  const suggestion = state.issueType
    ? suggestMilestone({
        answers: input.triage.answers,
        issueType: state.issueType,
        openMilestones: input.triage.openMilestones,
      })
    : NO_SUGGESTION;

  const { fields } = TRIAGE_BOARD;
  const { duplicateOf } = input.triage;

  yield* writeField(client, ids, state.fields, fields.suggestion, {
    kind: "option",
    name: suggestion.milestone ?? TRIAGE_BOARD.noSuggestion,
  });

  yield* writeField(
    client,
    ids,
    state.fields,
    fields.basis,
    suggestion.basis ? { kind: "option", name: suggestion.basis } : CLEAR
  );

  yield* writeField(
    client,
    ids,
    state.fields,
    fields.confidence,
    suggestion.confidence === undefined
      ? CLEAR
      : { kind: "value", value: { number: suggestion.confidence } }
  );

  yield* writeField(
    client,
    ids,
    state.fields,
    fields.duplicate,
    duplicateOf === undefined
      ? CLEAR
      : { kind: "value", value: { text: `#${duplicateOf}` } }
  );

  const sync: BoardSync = {
    lines: [
      `Board: ${action}, suggested ${suggestion.milestone ?? TRIAGE_BOARD.noSuggestion}${
        suggestion.confidence === undefined
          ? ""
          : ` (${suggestion.confidence}%)`
      }`,
    ],
    suggestion,
  };

  return sync;
});

class BoardMisconfigured extends Data.TaggedError("BoardMisconfigured")<{
  readonly detail: string;
}> {}

const leaveBoard = Effect.fnUntraced(function* leaveBoard() {
  const number = Number(process.argv[2]);
  const repository = process.env.GITHUB_REPOSITORY ?? "";
  const token = process.env.TRIAGE_PROJECT_TOKEN ?? "";

  if (!Number.isInteger(number) || !repository || !token) {
    return yield* new BoardMisconfigured({
      detail:
        "usage: GITHUB_REPOSITORY=owner/name TRIAGE_PROJECT_TOKEN=... bun scripts/triage/board-sync.ts <issue number>",
    });
  }

  const { lines } = yield* syncBoard({ repository, token }, number, {
    reentry: false,
  });

  const text = `### Triage board for issue #${number}\n\n${lines.join("\n")}\n`;
  const summaryFile = process.env.GITHUB_STEP_SUMMARY;

  yield* Effect.promise(async () => {
    if (summaryFile) {
      await appendFile(summaryFile, text);
    }

    console.log(text);
  });
});

if (import.meta.main) {
  await Effect.runPromise(
    leaveBoard().pipe(
      Effect.catchTags({
        BoardMisconfigured: (failure) =>
          Effect.sync(() => {
            console.error(failure.detail);
            process.exitCode = 1;
          }),
        GitHubRequestFailed: (failure) =>
          Effect.sync(() => {
            console.error(
              `GitHub ${failure.operation} failed: ${JSON.stringify(failure.reason)}`
            );

            process.exitCode = 1;
          }),
      })
    )
  );
}
