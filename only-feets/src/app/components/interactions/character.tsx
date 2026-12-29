import type { CSSProperties } from "react";
import type { Outfit } from "./outfit";
import "./character.css";

export type Action = "idle" | "dance" | "talk" | "hands" | "nails" | "feet" | "wave" | "dog" | "cat" | "horse" | "rabbit";
export type Person = "woman" | "man";

// The flat drawing has no costumes, so animals borrow the closest movement.
const FLAT_MOVES: Partial<Record<Action, Action>> = { dog: "hands", cat: "wave", horse: "feet", rabbit: "feet" };

const FINGERS = [-36, -12, 12, 36];

function Arm({ side }: { side: "left" | "right" }) {
  return (
    <g transform={`translate(${side === "left" ? 120 : 200} 194)`}>
      {/* The outer group holds the pose, the inner one loops the movement. */}
      <g className={`buddy-arm buddy-arm-${side}`}>
        <g className={`buddy-swing buddy-swing-${side}`}>
          <path className="buddy-limb buddy-skin-line" d="M0 0V66" />
          <path className="buddy-limb buddy-sleeve" d="M0 0V30" />
          <g transform="translate(0 74)">
            <g className="buddy-hand">
              {FINGERS.map((angle, i) => (
                <g key={angle} transform={`rotate(${angle})`}>
                  <path
                    className="buddy-finger"
                    style={{ animationDelay: `${i * 0.09}s` }}
                    d="M0 8V25"
                  />
                </g>
              ))}
              <path
                className="buddy-thumb"
                d={side === "left" ? "M6 0L20 -3" : "M-6 0L-20 -3"}
              />
              <circle className="buddy-palm" r="13" />
            </g>
          </g>
        </g>
      </g>
    </g>
  );
}

function Leg({ side }: { side: "left" | "right" }) {
  const toe = side === "left" ? -5 : 5;
  return (
    <g transform={`translate(${side === "left" ? 143 : 177} 262)`}>
      <g className={`buddy-leg buddy-leg-${side}`}>
        <path className="buddy-limb buddy-trousers" d="M0 0V52" />
        <ellipse className="buddy-shoe" cx={toe} cy="60" rx="19" ry="11" />
        <path className="buddy-sole" d={`M${toe - 16} 67H${toe + 16}`} />
      </g>
    </g>
  );
}

const HAIR: Record<Person, { back?: string; front: string }> = {
  woman: {
    back: "M160 48C120 48 100 74 100 112V166Q100 186 120 186H200Q220 186 220 166V112C220 74 200 48 160 48Z",
    front: "M109 116C104 70 130 52 160 52S216 70 211 116C206 96 192 84 172 76C158 92 128 96 109 116Z",
  },
  man: {
    front: "M108 108C100 66 128 46 162 50C200 44 220 72 212 108L204 106C205 92 200 84 190 80C166 88 140 86 124 80C117 86 115 94 116 106Z",
  },
};

function Head({ person }: { person: Person }) {
  return (
    <>
      <rect className="buddy-neck" x="148" y="150" width="24" height="34" rx="10" />
      {person === "man" && (
        <>
          <circle className="buddy-skin" cx="110" cy="116" r="9" />
          <circle className="buddy-skin" cx="210" cy="116" r="9" />
        </>
      )}
      <circle className="buddy-skin" cx="160" cy="112" r="50" />
      <path className="buddy-hair" d={HAIR[person].front} />

      <g className="buddy-eyes">
        <circle className="buddy-eye" cx="141" cy="116" r="10" />
        <circle className="buddy-eye" cx="179" cy="116" r="10" />
        <g className="buddy-pupils">
          <circle cx="141" cy="116" r="5" />
          <circle cx="179" cy="116" r="5" />
        </g>
      </g>
      <path className="buddy-brow" d="M132 100Q141 95 149 99M171 99Q179 95 188 100" />

      <circle className="buddy-cheek" cx="126" cy="133" r="7" />
      <circle className="buddy-cheek" cx="194" cy="133" r="7" />
      {person === "woman" && (
        <>
          <circle className="buddy-earring" cx="112" cy="138" r="4" />
          <circle className="buddy-earring" cx="208" cy="138" r="4" />
        </>
      )}

      <path className="buddy-smile" d="M146 138Q160 153 174 138" />
      <g transform="translate(160 143)">
        <ellipse className="buddy-mouth" rx="10" ry="8" />
      </g>
    </>
  );
}

export default function Character({
  action,
  person,
  outfit,
}: {
  action: Action;
  person: Person;
  outfit: Outfit;
}) {
  const colors = {
    "--skin": outfit.skin,
    "--hair": outfit.hair,
    "--trousers": outfit.bottoms,
    "--shoes": outfit.shoes,
  } as CSSProperties;

  return (
    <svg
      className={`buddy buddy-${person} buddy-${FLAT_MOVES[action] ?? action} buddy-in-${outfit.top} buddy-in-${outfit.bottom}`}
      style={colors}
      viewBox="0 0 320 350"
      aria-hidden="true"
      focusable="false"
    >
      <ellipse className="buddy-shadow" cx="160" cy="334" rx="82" ry="9" />

      <g className="buddy-notes">
        <text x="22" y="90">♪</text>
        <text x="282" y="70">♫</text>
        <text x="62" y="42">♪</text>
      </g>

      <g className="buddy-whole">
        {HAIR[person].back && (
          <g className="buddy-torso">
            <path className="buddy-hair" d={HAIR[person].back} />
          </g>
        )}
        <Leg side="left" />
        <Leg side="right" />

        <g className="buddy-torso">
          <path className="buddy-trousers-fill" d="M129 244H191V270Q191 276 184 276H136Q129 276 129 270Z" />
          <path
            className="buddy-shirt"
            d="M136 176H184Q210 178 210 202L196 224V252Q196 258 190 258H130Q124 258 124 252V224L110 202Q110 178 136 176Z"
          />
          {outfit.bottom === "skirt" && (
            <path className="buddy-trousers-fill" d="M128 250H192L210 300H110Z" />
          )}
          <Head person={person} />
          {outfit.top !== "tshirt" && (
            <path className="buddy-collar" d={`M140 178L160 192L180 178M160 192V${outfit.top === "polo" ? 212 : 256}`} />
          )}
        </g>

        <Arm side="left" />
        <Arm side="right" />
      </g>
    </svg>
  );
}
