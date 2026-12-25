/** The sentences of the race: about the same length, small letters, no signs, so a phone keyboard has nothing to change. */
export const PHRASES = [
  "the bus stops in front of the old bakery",
  "we left the wet umbrella next to the door",
  "my neighbour grows tomatoes on the balcony",
  "the cat slept on the warm side of the bed",
  "she keeps a spare key under the blue pot",
  "the soup needs ten more minutes and some salt",
  "our train was late but we had a good seat",
  "he found his glasses in the fridge again",
  "two children built a boat from a milk box",
  "the shop on the corner closes at six today",
  "please bring a jacket because it may rain",
  "the dog knew the way home before we did",
  "there is still some cake left from lunch",
  "a small yellow bird sat on the garden fence",
  "they painted the kitchen green last summer",
  "the lift is broken so we take the stairs",
] as const;

export const phraseForRound = (n: number) => PHRASES[Math.abs(n) % PHRASES.length] ?? PHRASES[0];

/** The number of the next race. The first one starts anywhere in the list, then all sentences come once before one comes again. */
export const nextRound = (current: number | null, random = Math.random()) =>
  current === null ? Math.floor(random * PHRASES.length) : current + 1;

/** Finished when the sentence is there. A space after the last word is what phone keyboards add. */
export const isDone = (text: string, phrase: string) => text.trimEnd() === phrase;

export const secondsFor = (ms: number) => `${(ms / 1000).toFixed(1)} s`;
