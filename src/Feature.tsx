import { useEffect, useMemo, useState } from "react";
import {
  MeshNameInput,
  createClockSync,
  useNamedPeer,
  useRoster,
  useSharedTimer,
  type MeshConfig,
  type YRoom,
} from "@baditaflorin/mesh-common";
import { isDone, nextRound, phraseForRound, secondsFor } from "./phrases";
const RACE_MS = 30_000;
export const accuracyFor = (v: string, p: string) =>
  v ? Math.round(([...v].filter((c, i) => c === p[i]).length / v.length) * 100) : 100;
export const wpmFor = (v: string, ms: number) =>
  ms > 0 ? Math.round((v.length / 5 / (ms / 60_000)) * 10) / 10 : 0;
type Result = { name: string; wpm: number; ms: number; race: number };
type Props = { room: YRoom | null; config: MeshConfig };
export function Feature({ room, config }: Props) {
  const named = useNamedPeer(config, room),
    roster = useRoster(room),
    clock = useMemo(() => createClockSync(room?.provider ?? null), [room?.provider]);
  useEffect(() => () => clock.destroy(), [clock]);
  const timer = useSharedTimer(room, "mesh-speed-type:race", { durationMs: RACE_MS, clock }),
    [draft, setDraft] = useState({ race: 0, text: "" }),
    [rev, setRev] = useState(0);
  useEffect(() => {
    if (!room) return;
    const m = room.doc.getMap<Result>("mesh-speed-type:results"),
      f = () => setRev((x) => x + 1);
    m.observe(f);
    return () => m.unobserve(f);
  }, [room]);
  void rev;
  // The timer keeps its start in this map; the number of the race is next to it.
  // Both name the race on every phone: a new start brings a new sentence and an empty field.
  const shared = room?.doc.getMap<unknown>("mesh-speed-type:race"),
    results = room?.doc.getMap<Result>("mesh-speed-type:results"),
    startedAt = shared?.get("startedAt"),
    race = typeof startedAt === "number" ? startedAt : 0,
    storedRound = shared?.get("round"),
    round = typeof storedRound === "number" ? storedRound : null,
    phrase = race && round !== null ? phraseForRound(round) : null,
    text = draft.race === race ? draft.text : "",
    board = Array.from(results?.entries() ?? [])
      .filter(([, r]) => r.race === race)
      .sort(([, a], [, b]) => a.ms - b.ms),
    mine = room ? board.find(([id]) => id === room.peerId)?.[1] : undefined,
    acc = accuracyFor(text, phrase ?? ""),
    wpm = mine?.wpm ?? (race && text ? wpmFor(text, clock.meshNow() - race) : 0),
    racers = Math.max(1, roster.present.length);
  const type = (value: string) => {
    setDraft({ race, text: value });
    if (!room || !results || !phrase || mine || !isDone(value, phrase)) return;
    // Your own time stops here; the race goes on for the others.
    const ms = Math.max(1, clock.meshNow() - race);
    results.set(room.peerId, {
      name: named.name || "Anonymous",
      wpm: wpmFor(phrase, ms),
      ms,
      race,
    });
  };
  const start = () => {
    room?.doc.transact(() => {
      results?.clear();
      shared?.set("round", nextRound(round));
      timer.start(RACE_MS);
    });
  };
  return (
    <main className="speed-page">
      <section className="speed-hero">
        <p className="speed-kicker">Shared typing sprint</p>
        <h1>
          Type fast.
          <br />
          Stay true.
        </h1>
        <p>Everyone in this room races the same phrase. Your score stays peer-to-peer.</p>
        <span>
          ● {room ? `${racers} ${racers === 1 ? "racer" : "racers"} connected` : "Joining room…"}
        </span>
      </section>
      <section className="speed-grid">
        <section className="race-card">
          <div className="race-top">
            <span>
              {mine
                ? "You finished"
                : timer.state === "running"
                  ? "Race in progress"
                  : race
                    ? "Time is up, but you can still finish"
                    : "Ready to race"}
            </span>
            <b>
              {mine ? secondsFor(mine.ms) : `${Math.ceil((timer.remainingMs ?? RACE_MS) / 1000)}s`}
            </b>
          </div>
          <div className="meter">
            <i style={{ transform: `scaleX(${Math.min(1, timer.elapsedMs / RACE_MS)})` }} />
          </div>
          <p className="phrase-label">Copy this exactly</p>
          <h2>{phrase ?? "The sentence appears when the race starts."}</h2>
          <textarea
            aria-label="Type the race phrase"
            value={text}
            disabled={!phrase || Boolean(mine)}
            onChange={(e) => type(e.target.value)}
            placeholder="Start the shared race, then type here…"
            autoCapitalize="none"
            autoCorrect="off"
            autoComplete="off"
            spellCheck={false}
          />
          <div className="metrics">
            <span>
              <b>{wpm}</b> WPM
            </span>
            <span>
              <b>{acc}%</b> accuracy
            </span>
          </div>
          <button className="race-button" onClick={start} disabled={!room}>
            {timer.state === "running" ? "Start a new race" : "Start 30-second race"}
          </button>
        </section>
        <aside className="leader-card">
          <p className="phrase-label">Live leaderboard</p>
          <h2>Fastest first</h2>
          <ol>
            {board.length ? (
              board.slice(0, 8).map(([id, r], i) => (
                <li key={id}>
                  <span>
                    {i + 1}. {r.name}
                  </span>
                  <b>
                    {secondsFor(r.ms)} · {r.wpm} WPM
                  </b>
                </li>
              ))
            ) : (
              <li>Start a race to see the room’s finishers.</li>
            )}
          </ol>
          <MeshNameInput
            label="Display name"
            value={named.name}
            onChange={named.setName}
            placeholder="Name on the board"
            maxLength={24}
            showCounter
          />
        </aside>
      </section>
    </main>
  );
}
