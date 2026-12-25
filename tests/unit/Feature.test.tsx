import { describe, expect, it } from "vitest";
import { act, fireEvent, render, within } from "@testing-library/react";
import { createMockRoom, linkMockRooms } from "@baditaflorin/mesh-common/testing";
import { Feature, accuracyFor, wpmFor } from "../../src/Feature";
import { PHRASES, isDone, nextRound, phraseForRound } from "../../src/phrases";
import { config } from "../../src/config";

describe("Speed Type", () => {
  it("selects prompts deterministically for every peer", () => {
    expect(phraseForRound(0)).toBe(PHRASES[0]);
    expect(phraseForRound(PHRASES.length)).toBe(PHRASES[0]);
    expect(accuracyFor("abc", "axc")).toBe(67);
    expect(wpmFor("hello", 60_000)).toBe(1);
    expect(wpmFor("hello", 0)).toBe(0);
  });

  it("brings every sentence once before one comes again", () => {
    const seen = new Set<string>();
    let round = nextRound(null, 0.7);
    for (let i = 0; i < PHRASES.length; i++, round = nextRound(round)) {
      seen.add(phraseForRound(round));
    }
    expect(seen.size).toBe(PHRASES.length);
    expect(phraseForRound(nextRound(null, 0.999))).toBe(PHRASES[PHRASES.length - 1]);
  });

  it("has sentences that a phone keyboard leaves alone", () => {
    for (const p of PHRASES) expect(p).toMatch(/^[a-z]+( [a-z]+)+$/);
    expect(isDone(`${PHRASES[0]} `, PHRASES[0])).toBe(true);
    expect(isDone(PHRASES[0].slice(0, -1), PHRASES[0])).toBe(false);
  });

  it("renders the game while connected", () => {
    const { container } = render(<Feature room={createMockRoom()} config={config} />);
    const page = within(container);
    expect(page.getByRole("heading", { level: 1 })).toHaveTextContent("Type fast");
    expect(page.getByPlaceholderText("Name on the board")).toBeInTheDocument();
    expect(page.getByText(/1 racer connected/)).toBeInTheDocument();
  });

  it("keeps a useful joining state before the room exists", () => {
    const { container } = render(<Feature room={null} config={config} />);
    expect(within(container).getByText(/Joining room/)).toBeInTheDocument();
  });

  it("lets everybody finish, and a new race brings a new sentence and empty fields", () => {
    const roomA = createMockRoom({ peerId: "ana" });
    const roomB = createMockRoom({ peerId: "leo" });
    linkMockRooms(roomA, roomB);
    const a = within(render(<Feature room={roomA} config={config} />).container);
    const b = within(render(<Feature room={roomB} config={config} />).container);
    const field = (p: typeof a) => p.getByLabelText<HTMLTextAreaElement>("Type the race phrase");
    const sentence = (p: typeof a) => p.getAllByRole("heading", { level: 2 })[0]!.textContent!;
    const type = (p: typeof a, value: string) =>
      act(() => void fireEvent.change(field(p), { target: { value } }));

    expect(field(a)).toBeDisabled();
    act(() => a.getByRole("button", { name: "Start 30-second race" }).click());
    const first = sentence(a);
    expect(PHRASES).toContain(first);
    expect(sentence(b)).toBe(first);

    type(b, first.slice(0, 5));
    type(a, first);
    expect(a.getByText("You finished")).toBeInTheDocument();
    expect(field(b)).toBeEnabled();
    expect(field(b)).toHaveValue(first.slice(0, 5));
    type(b, first);
    expect(b.getByText("You finished")).toBeInTheDocument();
    expect(a.getAllByRole("listitem")).toHaveLength(2);

    act(() => b.getByRole("button", { name: "Start a new race" }).click());
    expect(sentence(a)).not.toBe(first);
    expect(sentence(b)).toBe(sentence(a));
    expect(field(a)).toHaveValue("");
    expect(field(b)).toHaveValue("");
    expect(field(a)).toBeEnabled();
  });
});
