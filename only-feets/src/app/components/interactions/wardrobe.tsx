import { useState } from "react";
import { BOTTOMS, PALETTES, TOPS, type ColorPart, type Outfit } from "./outfit";

type WardrobeProps = {
  outfit: Outfit;
  onChange: (changes: Partial<Outfit>) => void;
};

type Category = "top" | "bottom" | ColorPart;

const focus =
  "cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

function Garments<T extends string>({
  options,
  value,
  onPick,
}: {
  options: { value: T; label: string }[];
  value: T;
  onPick: (value: T) => void;
}) {
  return options.map((option) => (
    <button
      key={option.value}
      type="button"
      aria-pressed={value === option.value}
      onClick={() => onPick(option.value)}
      className={`rounded-full border px-4 py-1.5 text-sm font-medium transition-colors ${focus} ${
        value === option.value
          ? "border-accent bg-accent text-accent-foreground"
          : "border-border text-foreground hover:border-accent"
      }`}
    >
      {option.label}
    </button>
  ));
}

export default function Wardrobe({ outfit, onChange }: WardrobeProps) {
  // One category at a time keeps this short, so the character stays in view.
  const [category, setCategory] = useState<Category>("top");

  const categories: { value: Category; label: string }[] = [
    { value: "top", label: "Top" },
    { value: "bottom", label: "Bottoms" },
    { value: "hair", label: "Hair" },
    { value: "skin", label: "Skin" },
    { value: "bottoms", label: outfit.bottom === "skirt" ? "Skirt color" : "Pants color" },
    { value: "shoes", label: "Shoes" },
  ];

  return (
    <>
      <div role="group" aria-label="What to change" className="flex flex-wrap gap-1">
        {categories.map(({ value, label }) => (
          <button
            key={value}
            type="button"
            aria-pressed={category === value}
            onClick={() => setCategory(value)}
            className={`rounded-lg px-3 py-1.5 text-sm transition-colors ${focus} ${
              category === value ? "bg-surface-2 text-accent" : "text-muted hover:text-foreground"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div
        role="group"
        aria-label={categories.find(({ value }) => value === category)?.label}
        className="mt-3 flex min-h-10 flex-wrap items-center gap-2 px-1"
      >
        {category === "top" ? (
          <Garments options={TOPS} value={outfit.top} onPick={(top) => onChange({ top })} />
        ) : category === "bottom" ? (
          <Garments options={BOTTOMS} value={outfit.bottom} onPick={(bottom) => onChange({ bottom })} />
        ) : (
          PALETTES[category].map(({ name, color }) => (
            <button
              key={name}
              type="button"
              title={name}
              aria-label={name}
              aria-pressed={outfit[category] === color}
              onClick={() => onChange({ [category]: color })}
              style={{ backgroundColor: color }}
              className={`h-8 w-8 rounded-full border border-white/25 ${focus} ${
                outfit[category] === color ? "ring-2 ring-accent ring-offset-2 ring-offset-surface" : ""
              }`}
            />
          ))
        )}
      </div>
    </>
  );
}
