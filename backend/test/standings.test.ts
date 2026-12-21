import assert from "node:assert/strict";
import test from "node:test";
import { rankMembers } from "../src/lib/standings";

test("a win adds a bonus to the attendance score", () => {
  const board = rankMembers([
    { munsAttended: 2, munsWon: 0 },
    { munsAttended: 1, munsWon: 1 },
    { munsAttended: 5, munsWon: 2 },
  ]);
  assert.deepEqual(board.map((row) => row.totalPoints), [90, 30, 20]);
});

test("ties share a rank, event points are ignored and zero stays unranked", () => {
  const board = rankMembers([
    { munsAttended: 0, munsWon: 0, points: 999 },
    { munsAttended: 3, munsWon: 0, points: 4 },
    { munsAttended: 1, munsWon: 1, points: 2 },
    { munsAttended: 1, munsWon: 0, points: 5 },
  ]);
  assert.deepEqual(board.map((row) => row.totalPoints), [30, 30, 10, 0]);
  assert.deepEqual(board.map((row) => row.rank), [1, 1, 3, null]);
});
