import { describe, expect, it } from "bun:test";

import {
  belongsOnBoard,
  MILESTONE_QUESTION_KEY,
  milestoneQuestion,
  NO_SUGGESTION,
  planBoard,
  roadmapMilestones,
  suggestMilestone,
} from "./board";
import { CURRENT_MILESTONE } from "./taxonomy";

const openMilestones = [
  { description: undefined, title: CURRENT_MILESTONE },
  { description: "A stable bank-connected app", title: "v1" },
  { description: "Open the app to more people", title: "v2" },
  { description: "  ", title: "v3" },
];

describe("belongsOnBoard", () => {
  it("keeps open bugs and features with no milestone", () => {
    expect(
      belongsOnBoard({ issueType: "Bug", milestone: undefined, open: true })
    ).toBe(true);

    expect(
      belongsOnBoard({ issueType: "Feature", milestone: undefined, open: true })
    ).toBe(true);
  });

  it("drops tasks, untyped, closed and milestoned issues", () => {
    expect(
      belongsOnBoard({ issueType: "Task", milestone: undefined, open: true })
    ).toBe(false);

    expect(
      belongsOnBoard({ issueType: undefined, milestone: undefined, open: true })
    ).toBe(false);

    expect(
      belongsOnBoard({ issueType: "Bug", milestone: undefined, open: false })
    ).toBe(false);

    expect(
      belongsOnBoard({ issueType: "Feature", milestone: "v1", open: true })
    ).toBe(false);
  });
});

describe("planBoard", () => {
  it("adds a missing item and updates an active one", () => {
    expect(planBoard({ belongs: true, item: undefined, reentry: false })).toBe(
      "add"
    );

    expect(
      planBoard({ belongs: true, item: { archived: false }, reentry: false })
    ).toBe("update");
  });

  it("archives an active item that no longer belongs", () => {
    expect(
      planBoard({ belongs: false, item: { archived: false }, reentry: false })
    ).toBe("archive");

    expect(
      planBoard({ belongs: false, item: { archived: true }, reentry: false })
    ).toBe("none");

    expect(planBoard({ belongs: false, item: undefined, reentry: true })).toBe(
      "none"
    );
  });

  it("leaves an archived item alone unless a milestone was removed or the issue reopened", () => {
    expect(
      planBoard({ belongs: true, item: { archived: true }, reentry: false })
    ).toBe("none");

    expect(
      planBoard({ belongs: true, item: { archived: true }, reentry: true })
    ).toBe("unarchive");
  });
});

describe("milestoneQuestion", () => {
  it("offers the open milestones after the current one that have a description", () => {
    expect(
      roadmapMilestones(openMilestones).map((milestone) => milestone.title)
    ).toEqual(["v1", "v2"]);

    expect(milestoneQuestion(roadmapMilestones(openMilestones))).toEqual({
      criteria: {
        v1: "A stable bank-connected app",
        v2: "Open the app to more people",
      },
      instructions: "Which milestone does this feature belong to?",
      type: "choice",
    });
  });

  it("asks nothing with fewer than two milestones to choose from", () => {
    expect(
      milestoneQuestion(roadmapMilestones(openMilestones.slice(0, 2)))
    ).toBeUndefined();
  });
});

describe("suggestMilestone", () => {
  it("suggests the current milestone for a bug by rule", () => {
    expect(
      suggestMilestone({ answers: {}, issueType: "Bug", openMilestones })
    ).toEqual({ basis: "Rule", confidence: undefined, milestone: "v0.x" });
  });

  it("suggests nothing for a bug when the current milestone is closed", () => {
    expect(
      suggestMilestone({
        answers: {},
        issueType: "Bug",
        openMilestones: openMilestones.slice(1),
      })
    ).toEqual(NO_SUGGESTION);
  });

  it("takes the most probable roadmap milestone for a feature", () => {
    expect(
      suggestMilestone({
        answers: {
          [MILESTONE_QUESTION_KEY]: {
            choice: "v2",
            confidence: 0.4,
            probabilities: { v1: 0.164, v2: 0.836 },
            type: "choice",
          },
        },
        issueType: "Feature",
        openMilestones,
      })
    ).toEqual({ basis: "Model", confidence: 84, milestone: "v2" });
  });

  it("ignores an answer naming a milestone that is not on the roadmap", () => {
    expect(
      suggestMilestone({
        answers: {
          [MILESTONE_QUESTION_KEY]: {
            choice: "v0.x",
            confidence: 0.9,
            type: "choice",
          },
        },
        issueType: "Feature",
        openMilestones,
      })
    ).toEqual(NO_SUGGESTION);
  });

  it("suggests nothing for a feature without an answer", () => {
    expect(
      suggestMilestone({ answers: {}, issueType: "Feature", openMilestones })
    ).toEqual(NO_SUGGESTION);
  });
});
