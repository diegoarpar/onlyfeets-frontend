import type { Action } from "./character";

export type Reaction = Exclude<Action, "idle">;

// Checked in order, so "Hi, can you dance?" dances instead of just waving back.
const RULES: { action: Reaction; words: RegExp }[] = [
  { action: "dog", words: /\b(dogs?|dogg(y|ie)|pupp(y|ies)|woof|bark|perr[oa]s?|perrit[oa]|guau)\b/ },
  { action: "cat", words: /\b(cats?|kitt(y|en)|meow|gat[oa]s?|gatit[oa]|miau)\b/ },
  { action: "horse", words: /\b(horses?|pony|neigh|gallop|caball[oa]s?|caballito)\b/ },
  { action: "rabbit", words: /\b(rabbits?|bunn(y|ies)|hop|conej[oa]s?|conejit[oa])\b/ },
  { action: "dance", words: /\b(danc\w*|bail\w*|music\w*|song)\b/ },
  { action: "wave", words: /\b(wav(e|es|ing)|salud\w*)\b/ },
  { action: "feet", words: /\b(feets?|foot|barefoot|toe\w*|pies?|descalz\w*)\b/ },
  { action: "nails", words: /\b(nails?|manicur\w*|polish)\b|uñas?/ },
  { action: "hands", words: /\b(hands?|fingers?|manos?|dedos?)\b/ },
  { action: "talk", words: /\b(talk\w*|speak\w*|say|tell|habl\w*|dime|cuenta\w*)\b/ },
  { action: "wave", words: /\b(hi|hello|hey|bye|goodbye|hola|adios)\b/ },
];

/** Lower case without accents. Keeps the ñ: "uñas" are nails, "unas" is only "some". */
export function plain(message: string): string {
  return message
    .toLowerCase()
    .normalize("NFD")
    .replace(/n\u0303/g, "ñ")
    .replace(/[\u0300-\u036f]/g, "");
}

/** Finds the reaction a message asks for, in English or Spanish. */
export function understand(message: string): Reaction | undefined {
  const text = plain(message);
  return RULES.find((rule) => rule.words.test(text))?.action;
}
