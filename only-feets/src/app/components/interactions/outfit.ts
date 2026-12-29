import type { Person } from "./character";
import { plain } from "./understand";

export type ColorPart = "hair" | "skin" | "bottoms" | "shoes";
export type Top = "tshirt" | "shirt" | "polo";
export type Bottom = "pants" | "skirt";
export type Outfit = Record<ColorPart, string> & { top: Top; bottom: Bottom };

type Swatch = { name: string; color: string; words: RegExp };

const swatch = (name: string, color: string, words: RegExp): Swatch => ({ name, color, words });

const BLACK = /\bblack\b|\bnegr[oa]s?\b/;
const WHITE = /\bwhite\b|\bblanc[oa]s?\b/;
const RED = /\bred\b|\broj[oa]s?\b/;
const PINK = /\bpink\b|\brosad[oa]s?\b|\brosas?\b/;
const BLUE = /\bblue\b|\bazul(es)?\b/;
const GREEN = /\bgreen\b|\bverdes?\b/;
const PURPLE = /\bpurple\b|\bmorad[oa]s?\b/;

/** The first match wins, so "dark brown" comes before "brown". */
export const PALETTES: Record<ColorPart, Swatch[]> = {
  hair: [
    swatch("dark brown", "#57453a", /\bdark brown\b|\bcastaño oscuro\b/),
    swatch("brown", "#6b3a22", /\bbrown\b|\bcastañ[oa]\b|\bmarron\b|\bcafe\b/),
    swatch("black", "#2a2626", BLACK),
    swatch("blonde", "#dcb35f", /\bblonde?\b|\byellow\b|\brubi[oa]\b|\bamarill[oa]\b/),
    swatch("red", "#b5452a", /\bredhead\b|\bpelirroj[oa]\b|\bred\b|\broj[oa]\b/),
    swatch("pink", "#e56fa6", PINK),
    swatch("blue", "#3f74d1", BLUE),
    swatch("purple", "#8457cf", PURPLE),
  ],
  skin: [
    swatch("light", "#f4d2b5", /\blight\b|\bpale\b|\bclar[oa]\b/),
    swatch("peach", "#e3ad80", /\bpeach\b|\bdurazno\b/),
    swatch("tan", "#d39a6a", /\btan(ned)?\b|\bbroncead[oa]\b/),
    swatch("caramel", "#c98a5e", /\bcaramel[oa]?\b/),
    swatch("brown", "#96603c", /\bbrown\b|\bmoren[oa]\b/),
    swatch("deep", "#64402b", /\bdeep\b|\bdark\b|\boscur[oa]\b|\bblack\b|\bnegr[oa]\b/),
  ],
  bottoms: [
    swatch("blue", "#4f74ad", BLUE),
    swatch("khaki", "#8b7a5e", /\bkhaki\b|\bcaqui\b|\bbeige\b|\bbrown\b|\bmarron\b|\bcafe\b/),
    swatch("black", "#34343b", BLACK),
    swatch("white", "#eceae4", WHITE),
    swatch("red", "#c23b3b", RED),
    swatch("green", "#3f8a58", GREEN),
    swatch("pink", "#e07aa8", PINK),
    swatch("purple", "#7c5cd6", PURPLE),
  ],
  shoes: [
    swatch("white", "#f5f5f4", WHITE),
    swatch("black", "#2e2e35", BLACK),
    swatch("red", "#d13c3c", RED),
    swatch("blue", "#3f74d1", BLUE),
    swatch("green", "#3f9a62", GREEN),
    swatch("gold", "#e3b23c", /\bgold(en)?\b|\byellow\b|\bdorad[oa]s?\b|\bamarill[oa]s?\b/),
    swatch("pink", "#e56fa6", PINK),
    swatch("purple", "#7c5cd6", PURPLE),
  ],
};

export const TOPS: { value: Top; label: string }[] = [
  { value: "tshirt", label: "T-shirt" },
  { value: "shirt", label: "Shirt" },
  { value: "polo", label: "Polo" },
];

export const BOTTOMS: { value: Bottom; label: string }[] = [
  { value: "pants", label: "Pants" },
  { value: "skirt", label: "Skirt" },
];

export const DEFAULT_OUTFITS: Record<Person, Outfit> = {
  woman: { hair: "#6b3a22", skin: "#c98a5e", bottoms: "#4f74ad", shoes: "#f5f5f4", top: "tshirt", bottom: "pants" },
  man: { hair: "#57453a", skin: "#e3ad80", bottoms: "#8b7a5e", shoes: "#f5f5f4", top: "tshirt", bottom: "pants" },
};

const T_SHIRT = /\bt[\s-]?sh[io]rts?\b|\btees?\b|\bcamisetas?\b|\bplayeras?\b/g;
const TOP_WORDS: Record<Top, RegExp> = {
  tshirt: /\btshirt\b/g,
  shirt: /\bshirts?\b|\bcamisas?\b/g,
  polo: /\bpolos?\b/g,
};
const BOTTOM_WORDS: Record<Bottom, RegExp> = {
  pants: /\bpants?\b|\btrousers\b|\bjeans\b|\bpantalon(es)?\b/g,
  skirt: /\bskirts?\b|\bfaldas?\b/g,
};
const PART_WORDS: Record<ColorPart, RegExp> = {
  hair: /\bhair\b|\bpelo\b|\bcabello\b/,
  skin: /\bskin\b|\bpiel\b/,
  bottoms: new RegExp(`${BOTTOM_WORDS.pants.source}|${BOTTOM_WORDS.skirt.source}`),
  shoes: /\bshoes?\b|\bsneakers?\b|\bzapat\w+\b|\btenis\b/,
};
const NEW_COLOR = /\bchang\w*\b|\bcolou?r\w*\b|\bcambi\w*\b/;
const CHANGE = /\bchang\w*\b|\bwear\w*\b|\bput\b|\bswitch\w*\b|\bswap\w*\b|\btry\b|\buse\b|\bcambi\w*\b|\bpon\w*\b|\busa\b|\bviste\w*\b/;

/** In "pants to skirt" the last garment named is the one wanted. */
function lastNamed<T extends string>(text: string, words: Record<T, RegExp>): T | undefined {
  let found: T | undefined;
  let position = -1;
  for (const name of Object.keys(words) as T[]) {
    for (const match of text.matchAll(words[name])) {
      if (match.index > position) {
        position = match.index;
        found = name;
      }
    }
  }
  return found;
}

/** Reads requests such as "pink hair and a skirt". Returns nothing if none are found. */
export function understandOutfit(
  message: string,
  current: Outfit,
): { changes: Partial<Outfit>; reply: string } | undefined {
  const text = plain(message).replace(T_SHIRT, "tshirt");
  const brief = text.trim().split(/\s+/).length <= 3;
  const wantsChange = CHANGE.test(text);
  const changes: Partial<Outfit> = {};
  const said: string[] = [];

  for (const clause of text.split(/,|\band\b|\by\b/)) {
    const top = lastNamed(clause, TOP_WORDS);
    if (top && (wantsChange || brief)) {
      changes.top = top;
      said.push(`a ${TOPS.find((t) => t.value === top)!.label.toLowerCase().replace("t-", "T-")}`);
    }

    const bottom = lastNamed(clause, BOTTOM_WORDS);
    for (const part of Object.keys(PART_WORDS) as ColorPart[]) {
      if (!PART_WORDS[part].test(clause)) continue;
      const palette = PALETTES[part];
      let choice = palette.find((option) => option.words.test(clause));

      const newGarment = part === "bottoms" && bottom !== current.bottom;
      // Asked for a change but not told which color: move on to the next one.
      if (!choice && !newGarment && NEW_COLOR.test(text)) {
        const index = palette.findIndex((option) => option.color === current[part]);
        choice = palette[(index + 1) % palette.length];
      }
      if (choice) changes[part] = choice.color;

      if (part === "bottoms" && bottom && (choice || wantsChange || brief)) {
        changes.bottom = bottom;
        said.push([bottom === "skirt" && "a", choice?.name, bottom].filter(Boolean).join(" "));
      } else if (choice) {
        said.push(`${choice.name} ${part}`);
      }
    }
  }

  if (!said.length) return undefined;
  const list = said.length > 1 ? `${said.slice(0, -1).join(", ")} and ${said.at(-1)}` : said[0];
  return { changes, reply: `How do I look with ${list}?` };
}
