import { rankedTop } from "./plan";
import type { Question } from "./questions";
import type { Answers } from "./subq";
import { CURRENT_MILESTONE, ISSUE_TYPES } from "./taxonomy";

export const MILESTONE_QUESTION_KEY = "milestone";

export const BOARD_REENTRY_ACTIONS = ["demilestoned", "reopened"] as const;

export interface Milestone {
  readonly title: string;
  readonly description: string | undefined;
}

export type Basis = "Rule" | "Model";

export interface Suggestion {
  readonly milestone: string | undefined;
  readonly basis: Basis | undefined;
  readonly confidence: number | undefined;
}

export const NO_SUGGESTION: Suggestion = {
  basis: undefined,
  confidence: undefined,
  milestone: undefined,
};

export interface BoardSubject {
  readonly open: boolean;
  readonly milestone: string | undefined;
  readonly issueType: string | undefined;
}

export const belongsOnBoard = (subject: BoardSubject): boolean =>
  subject.open &&
  subject.milestone === undefined &&
  (subject.issueType === ISSUE_TYPES.bug ||
    subject.issueType === ISSUE_TYPES.feature);

export const roadmapMilestones = (
  open: readonly Milestone[]
): readonly Milestone[] =>
  open.filter(
    (milestone) =>
      milestone.title !== CURRENT_MILESTONE &&
      (milestone.description ?? "").trim() !== ""
  );

export const milestoneQuestion = (
  roadmap: readonly Milestone[]
): Question | undefined =>
  roadmap.length < 2
    ? undefined
    : {
        criteria: Object.fromEntries(
          roadmap.map((milestone) => [
            milestone.title,
            milestone.description ?? "",
          ])
        ),
        instructions: "Which milestone does this feature belong to?",
        type: "choice",
      };

const PERCENT = 100;

export const suggestMilestone = (input: {
  readonly issueType: string | undefined;
  readonly openMilestones: readonly Milestone[];
  readonly answers: Answers;
}): Suggestion => {
  if (input.issueType === ISSUE_TYPES.bug) {
    return input.openMilestones.some(
      (milestone) => milestone.title === CURRENT_MILESTONE
    )
      ? { basis: "Rule", confidence: undefined, milestone: CURRENT_MILESTONE }
      : NO_SUGGESTION;
  }

  const answer = input.answers[MILESTONE_QUESTION_KEY];

  if (input.issueType !== ISSUE_TYPES.feature || answer?.type !== "choice") {
    return NO_SUGGESTION;
  }

  const selection = rankedTop(
    answer,
    roadmapMilestones(input.openMilestones).map((milestone) => milestone.title)
  );

  return selection
    ? {
        basis: "Model",
        confidence: Math.round(selection.probability * PERCENT),
        milestone: selection.top,
      }
    : NO_SUGGESTION;
};

export interface BoardItem {
  readonly archived: boolean;
}

export type BoardAction = "add" | "update" | "unarchive" | "archive" | "none";

export const planBoard = (input: {
  readonly belongs: boolean;
  readonly item: BoardItem | undefined;
  readonly reentry: boolean;
}): BoardAction => {
  const { belongs, item, reentry } = input;

  if (!belongs) {
    return item && !item.archived ? "archive" : "none";
  }

  if (!item) {
    return "add";
  }

  if (item.archived) {
    return reentry ? "unarchive" : "none";
  }

  return "update";
};
