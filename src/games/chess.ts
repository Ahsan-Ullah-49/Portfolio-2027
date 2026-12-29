/*
 * The rules of chess and a small opponent.
 * The board is the classic one of 128 fields: a field is `row * 16 + column`, row 0 is the eighth rank, and `at & 0x88` says that a field is off the board.
 * White pieces are positive numbers, black ones negative.
 */
export const [PAWN, KNIGHT, BISHOP, ROOK, QUEEN, KING] = [1, 2, 3, 4, 5, 6];
export type Move = { from: number; to: number; take: number; become: number; kind: 0 | 1 | 2 | 3 };
/** Kinds of a move that change more than two fields: a double step, a pawn taken in passing, and castling. */
const DOUBLE = 1,
  PASSING = 2,
  CASTLE = 3;
export type Position = {
  board: Int8Array;
  /** 1 for white, -1 for black. */
  turn: 1 | -1;
  /** Who may still castle: 1 and 2 are white's short and long side, 4 and 8 black's. */
  rights: number;
  /** The field behind a pawn that has just made a double step, or -1. */
  behind: number;
  /** Half moves since a pawn moved or a piece was taken. */
  quiet: number;
};
export type Result = "" | "mate" | "stale" | "draw";

const JUMP = [-33, -31, -18, -14, 14, 18, 31, 33],
  SLANT = [-17, -15, 15, 17],
  STRAIGHT = [-16, -1, 1, 16],
  ALL = [...SLANT, ...STRAIGHT];
const A8 = 0,
  H8 = 7,
  A1 = 112,
  H1 = 119;

/** Reads a position from the usual short text (FEN). */
export function read(fen = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1"): Position {
  const [rows, turn, rights, behind, quiet] = fen.split(" "),
    board = new Int8Array(128);
  rows.split("/").forEach((row, y) => {
    let x = 0;
    for (const c of row) {
      if (/\d/.test(c)) x += +c;
      else board[y * 16 + x++] = (" pnbrqk".indexOf(c.toLowerCase()) * (c < "a" ? 1 : -1)) as number;
    }
  });
  return {
    board,
    turn: turn === "b" ? -1 : 1,
    rights: [..."KQkq"].reduce((n, c, i) => n + (rights.includes(c) ? 1 << i : 0), 0),
    behind: behind === "-" ? -1 : (8 - +behind[1]) * 16 + behind.charCodeAt(0) - 97,
    quiet: +quiet || 0,
  };
}

/** Is the field `at` under attack by the side `by`? */
function attacked(b: Int8Array, at: number, by: number) {
  for (const d of [15, 17]) {
    const from = at + d * by;
    if (!(from & 0x88) && b[from] === PAWN * by) return true;
  }
  for (const d of JUMP) if (!((at + d) & 0x88) && b[at + d] === KNIGHT * by) return true;
  for (const d of ALL) {
    const straight = d === 1 || d === -1 || d === 16 || d === -16;
    for (let to = at + d, n = 0; !(to & 0x88); to += d, n++) {
      const p = b[to] * by;
      if (!p) continue;
      if (p === QUEEN || p === (straight ? ROOK : BISHOP) || (!n && p === KING)) return true;
      break;
    }
  }
  return false;
}
const king = (b: Int8Array, side: number) => b.indexOf(KING * side);
export const inCheck = (p: Position, side: number = p.turn) => attacked(p.board, king(p.board, side), -side);

/** What a side could play if its king did not matter. */
function rough(p: Position, onlyTakes = false) {
  const { board: b, turn: t } = p,
    list: Move[] = [];
  const add = (from: number, to: number, kind: Move["kind"] = 0) => {
    const take = kind === PASSING ? -PAWN * t : b[to],
      last = b[from] === PAWN * t && (to < 16 || to > 111);
    if (onlyTakes && !take && !last) return;
    if (last)
      for (const q of [QUEEN, ROOK, BISHOP, KNIGHT]) list.push({ from, to, take, become: q * t, kind });
    else list.push({ from, to, take, become: 0, kind });
  };
  for (let at = 0; at < 120; at++) {
    if (at & 0x88) continue;
    const piece = b[at] * t;
    if (piece <= 0) continue;
    if (piece === PAWN) {
      const up = -16 * t;
      if (!b[at + up]) {
        add(at, at + up);
        if (at >> 4 === (t > 0 ? 6 : 1) && !b[at + up * 2]) add(at, at + up * 2, DOUBLE);
      }
      for (const d of [up - 1, up + 1]) {
        const to = at + d;
        if (to & 0x88) continue;
        if (b[to] * t < 0) add(at, to);
        else if (to === p.behind) add(at, to, PASSING);
      }
      continue;
    }
    const far = piece === BISHOP || piece === ROOK || piece === QUEEN;
    for (const d of piece === KNIGHT ? JUMP : piece === BISHOP ? SLANT : piece === ROOK ? STRAIGHT : ALL)
      for (let to = at + d; !(to & 0x88); to += d) {
        if (b[to] * t > 0) break;
        add(at, to);
        if (b[to] || !far) break;
      }
    if (piece === KING && !onlyTakes) {
      const mine = t > 0 ? p.rights & 3 : p.rights >> 2;
      if (mine & 1 && !b[at + 1] && !b[at + 2] && !attacked(b, at, -t) && !attacked(b, at + 1, -t))
        add(at, at + 2, CASTLE);
      if (
        mine & 2 &&
        !b[at - 1] &&
        !b[at - 2] &&
        !b[at - 3] &&
        !attacked(b, at, -t) &&
        !attacked(b, at - 1, -t)
      )
        add(at, at - 2, CASTLE);
    }
  }
  return list;
}

/** A king or a rook that leaves its corner, or a rook that is taken there, ends the right to castle. */
const ends: Record<number, number> = { [H1]: 1, [A1]: 2, 116: 3, [H8]: 4, [A8]: 8, 4: 12 };
export function play(p: Position, m: Move): Position {
  const board = p.board.slice(),
    piece = board[m.from];
  board[m.to] = m.become || piece;
  board[m.from] = 0;
  if (m.kind === PASSING) board[m.to + 16 * p.turn] = 0;
  if (m.kind === CASTLE) {
    const short = m.to > m.from;
    board[m.to + (short ? -1 : 1)] = board[m.to + (short ? 1 : -2)];
    board[m.to + (short ? 1 : -2)] = 0;
  }
  return {
    board,
    turn: -p.turn as 1 | -1,
    rights: p.rights & ~(ends[m.from] ?? 0) & ~(ends[m.to] ?? 0),
    behind: m.kind === DOUBLE ? (m.from + m.to) / 2 : -1,
    quiet: m.take || Math.abs(piece) === PAWN ? 0 : p.quiet + 1,
  };
}
/** Every move that the rules allow. */
export const moves = (p: Position) =>
  rough(p).filter((m) => {
    const q = play(p, m);
    return !attacked(q.board, king(q.board, p.turn), -p.turn);
  });

/** One line for a position, to see when it comes back. */
export const sign = (p: Position) => `${p.board.join("")}${p.turn}${p.rights}${p.behind}`;

/** Neither side can give mate with this. */
function bare(b: Int8Array) {
  const rest = [...b].map(Math.abs).filter((x) => x && x !== KING);
  return !rest.length || (rest.length === 1 && (rest[0] === KNIGHT || rest[0] === BISHOP));
}
export function result(p: Position, seen: string[] = []): Result {
  if (!moves(p).length) return inCheck(p) ? "mate" : "stale";
  const now = sign(p);
  return p.quiet >= 100 || bare(p.board) || seen.filter((s) => s === now).length >= 3 ? "draw" : "";
}

// The opponent. It counts the pieces, likes the middle of the board, and looks a few moves ahead.
const WORTH = [0, 100, 320, 335, 500, 900, 0];
function value(p: Position) {
  let sum = 0,
    heavy = 0;
  const { board: b } = p;
  for (let at = 0; at < 120; at++)
    if (!(at & 0x88) && Math.abs(b[at]) > PAWN) heavy += WORTH[Math.abs(b[at])];
  for (let at = 0; at < 120; at++) {
    const piece = b[at];
    if (!piece || at & 0x88) continue;
    const s = Math.sign(piece),
      kind = Math.abs(piece),
      x = at & 7,
      y = s > 0 ? 7 - (at >> 4) : at >> 4,
      middle = 7 - Math.abs(x - 3.5) - Math.abs(y - 3.5);
    let v = WORTH[kind];
    if (kind === PAWN) v += y * y * 1.4 + (x > 1 && x < 6 ? y * 4 : 0);
    else if (kind === KNIGHT) v += middle * 9 - (y ? 0 : 12);
    else if (kind === BISHOP) v += middle * 4 - (y ? 0 : 12);
    else if (kind === ROOK) v += y === 6 ? 22 : x > 2 && x < 5 ? 8 : 0;
    else if (kind === QUEEN) v += middle * 1.5;
    else v += heavy > 2600 ? (y ? -y * 22 : x > 5 || x < 3 ? 26 : 0) : middle * 9;
    sum += s * v;
  }
  return sum * p.turn;
}
const LOST = 100_000;
const order = (b: Int8Array, list: Move[]) => {
  const rank = (m: Move) =>
    (m.take ? 1000 + WORTH[Math.abs(m.take)] * 4 - WORTH[Math.abs(b[m.from])] / 10 : 0) +
    Math.abs(m.become) * 90;
  return list.sort((x, y) => rank(y) - rank(x));
};

/** Finds a move. `depth` says how far it looks, `time` how many milliseconds it may take, and `luck` how careless it is. */
export function think(p: Position, depth = 3, time = 260, luck = 14): Move | null {
  const end = performance.now() + time;
  let late = false,
    count = 0;
  const search = (q: Position, left: number, low: number, high: number, down: number): number => {
    if ((++count & 255) === 0 && performance.now() > end) late = true;
    if (late) return 0;
    const calm = left <= 0;
    if (calm) {
      const now = value(q);
      if (now >= high || down > 9) return now;
      low = Math.max(low, now);
    }
    let any = false;
    for (const m of order(q.board, rough(q, calm))) {
      const next = play(q, m);
      if (attacked(next.board, king(next.board, q.turn), -q.turn)) continue;
      any = true;
      low = Math.max(low, -search(next, left - 1, -high, -low, down + 1));
      if (low >= high) return low;
    }
    if (!any && !calm) return inCheck(q) ? -LOST + down : 0;
    return low;
  };
  let list = order(p.board, moves(p)).map((m) => ({ m, v: 0 }));
  if (!list.length) return null;
  let best = list[0].m;
  // One move further each time, so there is always an answer when the time is over.
  for (let d = 1; d <= depth && !late; d++) {
    const now = list.map(({ m }) => ({ m, v: -search(play(p, m), d - 1, -LOST * 2, LOST * 2, 1) }));
    if (late && d > 1) break;
    list = now.sort((a, b) => b.v - a.v);
    const near = list.filter((x) => x.v >= list[0].v - luck);
    best = near[Math.floor(Math.random() * near.length)].m;
  }
  return best;
}
/** The name of a field, such as e4. */
export const field = (at: number) => "abcdefgh"[at & 7] + (8 - (at >> 4));
