# onlyfeets-frontend

The Only Feets website, built with [Next.js](https://nextjs.org). The app is in [`only-feets/`](only-feets).

## Run it locally

```bash
cd only-feets
npm install
npm run dev
```

Then open [http://localhost:3002](http://localhost:3002).

Photos and videos are not in the repository. Copy them into `only-feets/public/images` and `only-feets/public/videos` to see the galleries.

## Pages

| Page | Path |
|---|---|
| Home | `/` |
| Videos | `/pages/videos` |
| Colorfull | `/pages/colorfull` |
| Nails | `/pages/nails` |
| Interactions | `/pages/interactions` |

## Interactions

A 3D woman or man that reacts to buttons and chat messages. Drag the character to turn it around, or click it to make it wave.

### Quick actions

Open them with the lightning icon in the chat box, or ask in the chat in English or Spanish.

| Action | Example messages |
|---|---|
| Dance | "can you dance?", "baila" |
| Talk | "tell me something", "háblame" |
| Show hands | "show me your hands", "muéstrame las manos" |
| Show nails | "show me your nails", "muéstrame las uñas" |
| Show feet | "show your feet", "enséñame los pies" |
| Wave | "hello", "adiós" |
| Be a dog | "act like a dog", "perro" |
| Be a cat | "act like a cat", "gato" |
| Be a horse | "be a horse", "caballo" |
| Be a rabbit | "be a rabbit", "conejo" |

### Change the look

Open it with the shirt icon in the chat box. The woman and the man each keep their own look until the page is reloaded.

| Option | Choices | Example messages |
|---|---|---|
| Top | T-shirt, shirt, polo | "change t-shirt to polo" |
| Bottoms | Pants, skirt | "change pants to skirt" |
| Colors | Hair, skin, pants or skirt, shoes | "pink hair and blue shoes", "ponte una falda verde" |

### How it works

- The characters are modeled and animated in code with [three.js](https://threejs.org), so there are no model files to download. A flat SVG character is the fallback for browsers without WebGL.
- The chat matches keywords in the browser. Messages are not sent to a server or saved, and replies are in English.
- Looping movement is turned off for visitors who prefer reduced motion.

The code is in [`only-feets/src/app/components/interactions`](only-feets/src/app/components/interactions):

| To change | Edit |
|---|---|
| Buttons, replies and how long each action lasts | `interactions.tsx` |
| Words the chat understands | `understand.ts` (actions), `outfit.ts` (looks) |
| Colors and clothes on offer | `outfit.ts` |
| Movements | `poses.ts` |
| Bodies and clothes | `figure.ts` |
| Faces and hair | `sculpt.ts` |
| Animal ears and tails | `animals.ts` |
| Lighting and camera close-ups | `character3d.tsx` |
