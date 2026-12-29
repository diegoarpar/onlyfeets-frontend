import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Send, type LucideIcon } from "lucide-react";

export type Message = { id: number; from: "visitor" | "character"; text: string };

export type Tool = { name: string; icon: LucideIcon; content: ReactNode };

type ChatProps = {
  messages: Message[];
  onSend: (text: string) => void;
  /** Toolbar icons, each opening its own options above the message box. */
  tools: Tool[];
};

const focus =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

export default function Chat({ messages, onSend, tools }: ChatProps) {
  const [draft, setDraft] = useState("");
  const [openTool, setOpenTool] = useState<string | null>(null);
  const log = useRef<HTMLUListElement>(null);
  const open = tools.find(({ name }) => name === openTool);

  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [messages]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const text = draft.trim();
    if (!text) return;
    onSend(text);
    setDraft("");
  };

  return (
    <div className="mx-auto mt-4 max-w-2xl rounded-2xl border border-border bg-surface p-4">
      {messages.length > 0 && (
        <ul
          ref={log}
          tabIndex={0}
          aria-label="Chat messages"
          className="mb-3 flex max-h-52 flex-col gap-2 overflow-y-auto pr-1"
        >
          {messages.map((message) => (
            <li
              key={message.id}
              className={`w-fit max-w-[85%] shrink-0 rounded-2xl px-4 py-2 text-sm wrap-anywhere ${
                message.from === "visitor"
                  ? "self-end bg-accent text-accent-foreground"
                  : "self-start border border-border bg-surface-2 text-foreground"
              }`}
            >
              <span className="sr-only">
                {message.from === "visitor" ? "You: " : "Character: "}
              </span>
              {message.text}
            </li>
          ))}
        </ul>
      )}

      {open && (
        <div id="chat-tool" role="group" aria-label={open.name} className="mb-3 border-b border-border pb-4">
          {open.content}
        </div>
      )}

      <form onSubmit={submit} className="rounded-xl border border-border bg-surface-2 p-2 focus-within:border-accent">
        <input
          type="text"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          maxLength={200}
          autoComplete="off"
          aria-label="Message to the character"
          placeholder="Try “act like a cat”"
          className="w-full bg-transparent px-2 py-2 text-base text-foreground outline-none placeholder:text-muted"
        />
        <div className="mt-1 flex items-center gap-1">
          {tools.map(({ name, icon: Icon }) => (
            <button
              key={name}
              type="button"
              title={name}
              aria-label={name}
              aria-expanded={openTool === name}
              aria-controls={openTool === name ? "chat-tool" : undefined}
              onClick={() => setOpenTool(openTool === name ? null : name)}
              className={`flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg transition-colors ${focus} ${
                openTool === name ? "bg-accent text-accent-foreground" : "text-muted hover:bg-surface hover:text-foreground"
              }`}
            >
              <Icon size={20} aria-hidden="true" />
            </button>
          ))}
          <button
            type="submit"
            aria-label="Send message"
            disabled={!draft.trim()}
            className={`ml-auto flex h-10 w-12 cursor-pointer items-center justify-center rounded-lg bg-accent text-accent-foreground transition-opacity disabled:cursor-default disabled:opacity-40 ${focus}`}
          >
            <Send size={18} aria-hidden="true" />
          </button>
        </div>
      </form>
    </div>
  );
}
