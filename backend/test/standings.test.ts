import assert from "node:assert/strict";
import test from "node:test";
import { rankMembers } from "../src/lib/standings";

const empty = {
  executiveBoard: 0, bestDelegate: 0, highCommendation: 0,
  specialMention: 0, honourableMention: 0, verbalMention: 0,
};

test("each approved result earns its category's points", () => {
  const expected = {
    executiveBoard: 8, bestDelegate: 10, highCommendation: 5,
    specialMention: 3, honourableMention: 2, verbalMention: 1,
  };
  for (const [key, points] of Object.entries(expected)) {
    assert.equal(rankMembers([{ ...empty, [key]: 2 }])[0]?.totalPoints, 2 * points, key);
  }
});

test("ties share a rank, event points are ignored and zero stays unranked", () => {
  const board = rankMembers([
    { ...empty, munsAttended: 10, munsWon: 5, points: 999 },
    { ...empty, bestDelegate: 1 },
    { ...empty, executiveBoard: 1, honourableMention: 1 },
    { ...empty, highCommendation: 1, specialMention: 1, verbalMention: 1 },
  ]);
  assert.deepEqual(board.map((row) => row.totalPoints), [10, 10, 9, 0]);
  assert.deepEqual(board.map((row) => row.rank), [1, 1, 3, null]);
});
