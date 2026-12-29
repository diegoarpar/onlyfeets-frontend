import { useEffect, useRef, useState, type PointerEvent } from "react";
import dynamic from "next/dynamic";
import { Cat, Dog, Footprints, Hand, MessageCircle, Music, Paintbrush, PawPrint, Rabbit, Shirt, Sparkles, Zap } from "lucide-react";
import Chat, { type Message } from "./chat";
import { understand, type Reaction } from "./understand";
import { DEFAULT_OUTFITS, understandOutfit, type Outfit } from "./outfit";
import Wardrobe from "./wardrobe";
import type { Action, Person } from "./character";

// three.js is large and needs a browser, so it loads only on this page.
const Character3D = dynamic(() => import("./character3d"), {
  ssr: false,
  loading: () => <div className="h-96 sm:h-[28rem]" />,
});

const REACTIONS: {
  action: Reaction;
  label: string;
  icon: typeof Hand;
  duration: number;
  lines: string[];
}[] = [
  { action: "dance", label: "Dance", icon: Music, duration: 5400, lines: ["This is my song!"] },
  {
    action: "talk",
    label: "Talk",
    icon: MessageCircle,
    duration: 4000,
    lines: [
      "Hi! Thanks for stopping by.",
      "Have you seen the nail art yet?",
      "Colorfull is my favorite section.",
      "Ask me to dance. I practiced!",
    ],
  },
  { action: "hands", label: "Show hands", icon: Sparkles, duration: 3500, lines: ["Look, ten fingers!"] },
  { action: "nails", label: "Show nails", icon: Paintbrush, duration: 4500, lines: ["Fresh polish. Do you like the colors?"] },
  { action: "feet", label: "Show feet", icon: Footprints, duration: 5000, lines: ["Shoes off! Look at these toes go."] },
  { action: "wave", label: "Wave", icon: Hand, duration: 3000, lines: ["Hello there!"] },
  { action: "dog", label: "Be a dog", icon: Dog, duration: 5000, lines: ["Woof! Woof! Throw the ball!"] },
  { action: "cat", label: "Be a cat", icon: Cat, duration: 5000, lines: ["Meow… purrrr."] },
  { action: "horse", label: "Be a horse", icon: PawPrint, duration: 5000, lines: ["Neigh! Clip-clop, clip-clop!"] },
  { action: "rabbit", label: "Be a rabbit", icon: Rabbit, duration: 5000, lines: ["Hop, hop, hop! Got a carrot?"] },
];

const PEOPLE: { person: Person; label: string }[] = [
  { person: "woman", label: "Woman" },
  { person: "man", label: "Man" },
];

const IDLE_LINE = "What should I do?";
const UNKNOWN_LINE = "I can dance, talk, wave, act like a dog, cat, horse or rabbit, or change my look.";
const MAX_MESSAGES = 50;

export default function Interactions() {
  const [action, setAction] = useState<Action>("idle");
  const [person, setPerson] = useState<Person>("woman");
  const [outfits, setOutfits] = useState(DEFAULT_OUTFITS);
  const [line, setLine] = useState(IDLE_LINE);
  const [messages, setMessages] = useState<Message[]>([]);
  const stage = useRef<HTMLDivElement>(null);
  const lookAt = useRef({ x: 0, y: 0 });
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const talkCount = useRef(0);
  const messageId = useRef(0);

  useEffect(() => () => clearTimeout(timer.current), []);

  const perform = (next: Reaction, says: string, duration: number) => {
    clearTimeout(timer.current);
    setAction(next);
    setLine(says);
    timer.current = setTimeout(() => {
      setAction("idle");
      setLine(IDLE_LINE);
    }, duration);
  };

  const react = (next: Reaction) => {
    const { lines, duration } = REACTIONS.find((r) => r.action === next)!;
    const index = next === "talk" ? talkCount.current++ : 0;
    const says = lines[index % lines.length];
    perform(next, says, duration);
    return says;
  };

  const restyle = (changes: Partial<Outfit>) =>
    setOutfits((all) => ({ ...all, [person]: { ...all[person], ...changes } }));

  const send = (text: string) => {
    const style = understandOutfit(text, outfits[person]);
    const asked = understand(text);
    let reply = UNKNOWN_LINE;
    if (style) {
      reply = style.reply;
      restyle(style.changes);
      perform("talk", reply, 3500);
    } else if (asked) reply = react(asked);
    else perform("talk", UNKNOWN_LINE, 4000);

    const added: Message[] = [
      { id: messageId.current++, from: "visitor", text },
      { id: messageId.current++, from: "character", text: reply },
    ];
    setMessages((previous) => [...previous, ...added].slice(-MAX_MESSAGES));
  };

  // The head and eyes follow the pointer without re-rendering. The CSS variables
  // are for the flat character, shown when the browser cannot draw in 3D.
  const look = (x: number, y: number) => {
    lookAt.current = { x, y };
    stage.current?.style.setProperty("--look-x", x.toFixed(2));
    stage.current?.style.setProperty("--look-y", y.toFixed(2));
  };

  const followPointer = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    look(
      ((event.clientX - box.left) / box.width) * 2 - 1,
      ((event.clientY - box.top) / box.height) * 2 - 1,
    );
  };

  const quickActions = (
    <div className="flex flex-wrap gap-2">
      {REACTIONS.map(({ action: name, label, icon: Icon }) => (
        <button
          key={name}
          type="button"
          onClick={() => react(name)}
          className={`flex grow basis-[calc(50%-0.5rem)] sm:basis-[calc(33%-0.5rem)] cursor-pointer items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
            action === name
              ? "border-accent bg-accent text-accent-foreground"
              : "border-border bg-surface-2 text-foreground hover:border-accent"
          }`}
        >
          <Icon size={18} aria-hidden="true" />
          {label}
        </button>
      ))}
    </div>
  );

  return (
    <section className="section">
      <div className="section-heading">
        <h2>Interactions</h2>
        <p>Choose a character, dress them up, then pick an action or ask in the chat.</p>
      </div>

      <div
        ref={stage}
        onPointerMove={followPointer}
        onPointerLeave={() => look(0, 0)}
        className="max-w-2xl mx-auto overflow-hidden rounded-2xl border border-border bg-surface px-4 py-8 shadow-2xl shadow-black/40"
      >
        <div
          role="group"
          aria-label="Character"
          className="mx-auto mb-6 flex w-fit gap-1 rounded-full border border-border bg-surface-2 p-1"
        >
          {PEOPLE.map(({ person: name, label }) => (
            <button
              key={name}
              type="button"
              aria-pressed={person === name}
              onClick={() => setPerson(name)}
              className={`cursor-pointer rounded-full px-5 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                person === name
                  ? "bg-accent text-accent-foreground"
                  : "text-muted hover:text-foreground"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <p
          role="status"
          className="mx-auto w-fit max-w-full rounded-2xl border border-border bg-surface-2 px-5 py-3 text-center text-foreground"
        >
          {line}
        </p>

        <button
          type="button"
          onClick={() => react("wave")}
          aria-label="Say hello to the character"
          className="mx-auto mt-4 block w-full max-w-md cursor-pointer rounded-2xl focus-visible:outline-2 focus-visible:outline-accent"
        >
          <Character3D action={action} person={person} outfit={outfits[person]} look={lookAt} />
        </button>
      </div>

      <Chat
        messages={messages}
        onSend={send}
        tools={[
          { name: "Quick actions", icon: Zap, content: quickActions },
          {
            name: "Change the look",
            icon: Shirt,
            content: <Wardrobe outfit={outfits[person]} onChange={restyle} />,
          },
        ]}
      />
    </section>
  );
}
