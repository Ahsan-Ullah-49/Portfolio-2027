import assert from "node:assert/strict";
import { test } from "node:test";
import { field, inCheck, moves, play, read, result, sign, think } from "./chess.ts";

// The number of ways a game can go is known for these positions. One wrong rule changes the number.
const count = (p, depth) => (depth ? moves(p).reduce((n, m) => n + count(play(p, m), depth - 1), 0) : 1);
for (const [name, fen, ...want] of [
  ["the start", undefined, 20, 400, 8902],
  ["castling and pins", "r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1", 48, 2039],
  ["taking in passing", "8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1", 14, 191, 2812],
  [
    "a pawn that becomes a piece",
    "r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1",
    6,
    264,
    9467,
  ],
  ["a hard mix", "rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8", 44, 1486],
])
  test(`the rules hold for ${name}`, () => {
    want.forEach((n, i) => assert.equal(count(read(fen), i + 1), n));
  });

const go = (p, from, to) =>
  play(
    p,
    moves(p).find((m) => field(m.from) === from && field(m.to) === to),
  );
test("mate, no move left, and a draw are seen", () => {
  let p = read();
  for (const [a, b] of [
    ["f2", "f3"],
    ["e7", "e5"],
    ["g2", "g4"],
    ["d8", "h4"],
  ])
    p = go(p, a, b);
  assert.equal(result(p), "mate");
  assert.equal(result(read("7k/5Q2/6K1/8/8/8/8/8 b - - 0 1")), "stale");
  assert.equal(result(read("7k/8/6K1/8/8/8/8/6N1 b - - 0 1")), "draw");
  assert.equal(result(read("7k/8/6K1/8/8/8/8/6R1 w - - 100 80")), "draw");
  assert.equal(result(read(), Array(3).fill(sign(read()))), "draw");
  assert.equal(result(read()), "");
});
test("he takes a free queen, finds mate and always plays by the rules", () => {
  const take = think(read("4k3/8/8/3q4/4P3/8/8/4K3 w - - 0 1"), 3, 2000);
  assert.equal(field(take.to), "d5");
  const mate = read("6k1/5ppp/8/8/8/8/8/R3K3 w - - 0 1");
  assert.equal(result(play(mate, think(mate, 3, 2000))), "mate");
  let p = read();
  for (let i = 0; i < 24 && !result(p); i++) {
    const m = think(p, 2, 40);
    p = play(p, m);
    assert.ok(!inCheck(p, -p.turn));
  }
});
