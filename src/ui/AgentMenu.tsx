"use client";
import { gameNames, moveNames, START, type GameName, type MoveName } from "@/data/agent";
import type { Season } from "@/lib/season";

const weathers: { id: Season; t: string }[] = [
  { id: "auto", t: "Like in Okara" },
  { id: "winter", t: "Snow" },
  { id: "summer", t: "Sun" },
  { id: "rain", t: "Rain" },
  { id: "off", t: "None" },
];
/** A small drawing for every game. */
export const signs: Record<GameName, string> = {
  chess: "M13 34h14v-3l-2-3c3-8 1-16-6-19l-3-3-1 4-6 8 3 3 6-2c0 5-5 6-5 12zM11 34h18",
  race: "M7 27h26l-2-8-5-1-4-6H14l-3 6-3 2zM14 18h10M12 27a3 3 0 1 0 .1 0M28 27a3 3 0 1 0 .1 0",
  hands: "M13 6l12 19M27 6 15 25M15 25a4 4 0 1 1-5 3 4 4 0 0 1 5-3zM25 25a4 4 0 1 0 5 3 4 4 0 0 0-5-3z",
  bugs: "M20 12a8 10 0 1 0 .1 0M20 12v20M16 8a4 4 0 0 1 8 0v4h-8zM12 17l-6-3M12 23H5M13 28l-6 4M28 17l6-3M28 23h7M27 28l6 4",
  three: "M15 7v26M25 7v26M7 15h26M7 25h26",
};

/** Everything he can do, on one page over the talk. */
export function AgentMenu({
  weather,
  loud,
  fresh,
  onAsk,
  onCall,
  onGame,
  onMove,
  onWeather,
  onSound,
  onNew,
}: {
  weather: Season;
  loud: boolean;
  fresh: boolean;
  onAsk: (q: string) => void;
  onCall: () => void;
  onGame: (g: GameName) => void;
  onMove: (m: MoveName) => void;
  onWeather: (w: Season) => void;
  onSound: () => void;
  onNew: () => void;
}) {
  return (
    <div className="agent-page agent-menu" id="agent-menu" data-lenis-prevent>
      <h3>Talk</h3>
      <div className="menu-talk">
        <button type="button" onClick={onCall}>
          Book a call
        </button>
        <button type="button" onClick={() => onAsk(START)}>
          Write to Ahsan
        </button>
        <button type="button" onClick={() => onAsk("Show me his projects")}>
          See his projects
        </button>
        <button type="button" onClick={() => onAsk("What can he build?")}>
          What he can build
        </button>
      </div>
      <h3>Play against me</h3>
      <div className="menu-games">
        {(Object.keys(gameNames) as GameName[]).map((g) => (
          <button key={g} type="button" onClick={() => onGame(g)}>
            <svg viewBox="0 0 40 40" aria-hidden="true">
              <path d={signs[g]} />
            </svg>
            {gameNames[g]}
          </button>
        ))}
      </div>
      <h3>Tell me what to do</h3>
      <div className="menu-keys">
        {(Object.keys(moveNames) as MoveName[]).map((m) => (
          <button key={m} type="button" onClick={() => onMove(m)}>
            {moveNames[m]}
          </button>
        ))}
      </div>
      <h3>Weather around me</h3>
      <div className="menu-keys" role="group" aria-label="Weather">
        {weathers.map((w) => (
          <button key={w.id} type="button" aria-pressed={w.id === weather} onClick={() => onWeather(w.id)}>
            {w.t}
          </button>
        ))}
      </div>
      <h3>Settings</h3>
      <div className="menu-keys">
        <button type="button" aria-pressed={loud} onClick={onSound}>
          Sound {loud ? "on" : "off"}
        </button>
        {!fresh && (
          <button type="button" onClick={onNew}>
            New talk
          </button>
        )}
      </div>
    </div>
  );
}
