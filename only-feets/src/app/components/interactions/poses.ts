import type { Action } from "./character";

/** Everything that moves. Angles are in radians. */
export type Pose = {
  /** Arms out to the sides. */
  armL: number;
  armR: number;
  /** Arms forwards. */
  reachL: number;
  reachR: number;
  /** Elbows bent outwards, and forwards. */
  elbowL: number;
  elbowR: number;
  foldL: number;
  foldR: number;
  /** Hands hanging from the wrist, like paws. */
  droop: number;
  /** Legs out to the sides, forwards, and knees. */
  legL: number;
  legR: number;
  stepL: number;
  stepR: number;
  kneeL: number;
  kneeR: number;
  crouch: number;
  lift: number;
  lean: number;
  bow: number;
  turn: number;
  nod: number;
  tilt: number;
  mouth: number;
  smile: number;
  squint: number;
  hands: number;
  wiggle: number;
  bare: number;
};

export const REST: Pose = {
  armL: 0.13, armR: 0.13, reachL: 0.02, reachR: 0.02, elbowL: 0.06, elbowR: 0.06, foldL: 0.18, foldR: 0.18,
  droop: 0, legL: 0.03, legR: 0.03, stepL: 0, stepR: 0, kneeL: 0, kneeR: 0, crouch: 0,
  lift: 0, lean: 0, bow: 0, turn: 0, nod: 0, tilt: 0,
  mouth: 0, smile: 0.6, squint: 0, hands: 1, wiggle: 0, bare: 0,
};

/** The pose an action calls for at a given time, in seconds. */
export function poseAt(action: Action, time: number): Pose {
  const breath = Math.sin(time * 1.8);
  switch (action) {
    case "dance": {
      const beat = Math.sin(time * 6.5);
      return {
        ...REST,
        armL: 1.5 + beat * 0.65,
        armR: 1.5 - beat * 0.65,
        elbowL: 0.7 + beat * 0.4,
        elbowR: 0.7 - beat * 0.4,
        legL: 0.08 + Math.max(0, beat) * 0.35,
        legR: 0.08 + Math.max(0, -beat) * 0.35,
        kneeL: Math.max(0, beat) * 0.5,
        kneeR: Math.max(0, -beat) * 0.5,
        crouch: Math.abs(beat) * 0.12,
        lean: beat * 0.1,
        turn: Math.sin(time * 3.25) * 0.5,
        tilt: -beat * 0.13,
        smile: 1,
        mouth: 0.15,
      };
    }
    case "talk":
      return {
        ...REST,
        armL: 0.3 + Math.sin(time * 3.4) * 0.08,
        armR: 0.3 + Math.cos(time * 3.9) * 0.08,
        reachL: 0.35,
        reachR: 0.35,
        foldL: 1.1 + Math.sin(time * 4.1) * 0.2,
        foldR: 1.1 + Math.cos(time * 3.6) * 0.2,
        mouth: Math.max(0, 0.4 + Math.sin(time * 13) * 0.35 + Math.sin(time * 7.3) * 0.25),
        smile: 0.45,
        nod: Math.sin(time * 4) * 0.05,
        tilt: Math.sin(time * 2.2) * 0.06,
      };
    case "hands":
      return {
        ...REST, armL: 1.6, armR: 1.6, elbowL: 1.05, elbowR: 1.05, foldL: 0, foldR: 0, hands: 1.15, wiggle: 1, smile: 1,
      };
    case "nails":
      return {
        ...REST,
        armL: 0.45 + Math.sin(time * 2.2) * 0.04,
        armR: 0.45 - Math.sin(time * 2.2) * 0.04,
        elbowL: 2.45,
        elbowR: 2.45,
        foldL: 0,
        foldR: 0,
        reachL: 0.25,
        reachR: 0.25,
        hands: 1.2,
        wiggle: 0.5,
        tilt: Math.sin(time * 2.2) * 0.07,
        smile: 1,
      };
    case "feet": {
      const step = Math.sin(time * 2.4);
      return {
        ...REST,
        stepL: Math.max(0, step) * 0.5,
        stepR: Math.max(0, -step) * 0.5,
        turn: 0.35,
        nod: 0.25,
        bare: 1,
        smile: 1,
      };
    }
    case "wave":
      return {
        ...REST, armR: 1.75, elbowR: 0.95 + Math.sin(time * 9) * 0.35, foldR: 0, tilt: -0.08, lean: 0.02, smile: 1, mouth: 0.12,
      };
    case "dog": {
      const pant = Math.sin(time * 11);
      return {
        ...REST,
        reachL: 0.35, reachR: 0.35, foldL: 1.95 + pant * 0.05, foldR: 1.95 + pant * 0.05, droop: 1.2,
        crouch: 0.3 + pant * 0.02,
        bow: 0.12,
        lean: Math.sin(time * 5.5) * 0.04,
        tilt: Math.sin(time * 1.9) * 0.25,
        mouth: 0.65 + pant * 0.12,
        smile: 1,
      };
    }
    case "cat": {
      const swipe = Math.sin(time * 4.2);
      return {
        ...REST,
        reachL: 0.4, foldL: 1.9, droop: 0.9,
        reachR: 0.95 + swipe * 0.18, foldR: 1.95 - swipe * 0.3,
        legL: 0.05, legR: 0.1,
        crouch: 0.12,
        lean: -0.05 + Math.sin(time * 1.6) * 0.04,
        turn: 0.25,
        tilt: 0.14 + swipe * 0.05,
        squint: 0.5,
        smile: 1,
      };
    }
    case "horse": {
      const gait = Math.sin(time * 7.5);
      const left = Math.max(0, gait);
      const right = Math.max(0, -gait);
      return {
        ...REST,
        stepL: left * 1.05, kneeL: left * 1.5,
        stepR: right * 1.05, kneeR: right * 1.5,
        reachL: 0.55 + right * 0.5, reachR: 0.55 + left * 0.5, foldL: 1.5, foldR: 1.5, droop: 1.3,
        lift: Math.abs(gait) * 0.1,
        bow: 0.1,
        nod: Math.sin(time * 7.5 + 0.6) * 0.12,
        turn: 0.45,
        mouth: Math.max(0, Math.sin(time * 1.7)) * 0.4,
      };
    }
    case "rabbit": {
      const phase = (time * 1.5) % 1;
      const air = phase < 0.55 ? Math.sin((phase / 0.55) * Math.PI) : 0;
      const land = phase >= 0.55 ? Math.sin(((phase - 0.55) / 0.45) * Math.PI) : 0;
      return {
        ...REST,
        reachL: 0.3, reachR: 0.3, foldL: 2.1, foldR: 2.1, droop: 1.35,
        lift: air * 0.42,
        crouch: 0.15 + land * 0.55,
        bow: 0.08 + land * 0.1,
        nod: -air * 0.1,
        smile: 1,
      };
    }
    default:
      return { ...REST, armL: REST.armL + breath * 0.012, armR: REST.armR + breath * 0.012, tilt: Math.sin(time * 0.7) * 0.03 };
  }
}
