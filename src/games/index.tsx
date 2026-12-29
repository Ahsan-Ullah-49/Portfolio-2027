"use client";
import type { ActName, Throw } from "@/three/robot/acts";
import type { GameName } from "@/data/agent";
import { Bugs } from "./Bugs";
import { Chess } from "./ChessBoard";
import { Hands } from "./Hands";
import { Race } from "./Race";
import { Three } from "./Three";

/** What a game may ask of the robot on top of the box. */
export type Cheer = (act: ActName, pick?: Throw) => void;
const list = { chess: Chess, race: Race, hands: Hands, bugs: Bugs, three: Three };

export default function Games({ game, cheer }: { game: GameName; cheer: Cheer }) {
  const One = list[game];
  return <One cheer={cheer} />;
}
