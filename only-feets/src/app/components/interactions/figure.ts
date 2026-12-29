import * as THREE from "three";
import { createCostumes } from "./animals";
import type { Action, Person } from "./character";
import { DEFAULT_OUTFITS, type Outfit } from "./outfit";
import { poseAt, REST, type Pose } from "./poses";
import {
  bumpTexture,
  depthAt,
  EYE,
  eyeTexture,
  headGeometry,
  loft,
  MOUTH_Y,
  onFace,
  scalpGeometry,
  type FaceShape,
  type Ring,
} from "./sculpt";

type Build = {
  face: FaceShape;
  paint: { lips: string; blush: number; stubble: number };
  iris: string;
  brow: number;
  lashes: number;
  shoulder: number;
  /** Thickness of the arms, hands and neck. */
  limb: number;
  torso: Ring[];
  top: string;
  nails: string[];
};

const BUILDS: Record<Person, Build> = {
  woman: {
    face: { jaw: 0.34, nose: 0.05, lips: 0.017, brow: 0.004, chin: 0.018 },
    paint: { lips: "#d07f7b", blush: 0.4, stubble: 0 },
    iris: "#6b4526",
    brow: 0.75,
    lashes: 1,
    shoulder: 0.262,
    limb: 0.88,
    torso: [
      { y: 1.55, rx: 0.318, rz: 0.222 },
      { y: 1.7, rx: 0.292, rz: 0.196 },
      { y: 1.92, rx: 0.236, rz: 0.158 },
      { y: 2.12, rx: 0.246, rz: 0.172, z: 0.008 },
      { y: 2.32, rx: 0.268, rz: 0.196, z: 0.014 },
      { y: 2.47, rx: 0.292, rz: 0.166 },
      { y: 2.6, rx: 0.252, rz: 0.125, z: -0.012 },
      { y: 2.7, rx: 0.128, rz: 0.105, z: -0.02 },
    ],
    top: "#d9a637",
    nails: ["#d8343c", "#eac46a", "#e0608f", "#7552cc", "#d8343c"],
  },
  man: {
    face: { jaw: 0.17, nose: 0.056, lips: 0.012, brow: 0.009, chin: 0.026 },
    paint: { lips: "#dba9a3", blush: 0.25, stubble: 0.32 },
    iris: "#4f6b78",
    brow: 1.25,
    lashes: 0.4,
    shoulder: 0.32,
    limb: 1.08,
    torso: [
      { y: 1.55, rx: 0.318, rz: 0.222 },
      { y: 1.7, rx: 0.298, rz: 0.198 },
      { y: 1.95, rx: 0.28, rz: 0.18 },
      { y: 2.15, rx: 0.3, rz: 0.19, z: 0.004 },
      { y: 2.35, rx: 0.332, rz: 0.205, z: 0.008 },
      { y: 2.49, rx: 0.352, rz: 0.18 },
      { y: 2.61, rx: 0.3, rz: 0.135, z: -0.012 },
      { y: 2.71, rx: 0.142, rz: 0.115, z: -0.02 },
    ],
    top: "#2f7f76",
    nails: ["#2f63bf", "#35a596", "#2f63bf", "#d9a637", "#2f63bf"],
  },
};

const HIP = { x: 0.142, y: 1.6 };
const THIGH = 0.72;
const SHIN = 0.74;
const FOREARM = 0.45;

const matte = (color: string, options: THREE.MeshPhysicalMaterialParameters = {}) =>
  new THREE.MeshPhysicalMaterial({ color, roughness: 0.7, ...options });

type Vec = [number, number, number];

function add(
  parent: THREE.Object3D,
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  position: Vec = [0, 0, 0],
  scale: Vec = [1, 1, 1],
) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(...position);
  mesh.scale.set(...scale);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function pivot(parent: THREE.Object3D, x: number, y: number, z = 0) {
  const group = new THREE.Group();
  group.position.set(x, y, z);
  parent.add(group);
  return group;
}

const ball = (radius: number) => new THREE.SphereGeometry(radius, 28, 20);
const scaled = (rings: Ring[], amount: number): Ring[] =>
  rings.map((ring) => ({ ...ring, rx: ring.rx * amount, rz: (ring.rz ?? ring.rx) * amount }));

/** Built upright from heel (bottom) to toe (top), then laid flat. */
const shoeRings = (grow: number, height: number): Ring[] =>
  [
    [-0.14, 0.05, 0.075], [-0.08, 0.072, 0.092], [0.02, 0.072, 0.088], [0.13, 0.088, 0.066], [0.23, 0.086, 0.05], [0.3, 0.062, 0.04],
  ].map(([y, rx, tall]) => ({ y, rx: rx + grow, rz: tall * height, z: -tall * height }));

export type Figure = {
  root: THREE.Group;
  update: (action: Action, time: number, delta: number, look: { x: number; y: number }, still: boolean) => void;
  dress: (outfit: Outfit) => void;
  dispose: () => void;
};

export function createFigure(person: Person): Figure {
  const build = BUILDS[person];
  const { face } = build;

  const strands = bumpTexture("hair");
  const weave = bumpTexture("cloth");
  const irisMap = eyeTexture(build.iris);
  const cloth = { roughness: 0.88, sheen: 0.35, sheenRoughness: 0.6, bumpMap: weave, bumpScale: 0.6 };
  const flesh = { roughness: 0.52, sheen: 0.35, sheenRoughness: 0.45, sheenColor: new THREE.Color("#ff9c80") };

  // dress() sets the colors the visitor can change.
  const skin = matte("#ffffff", flesh);
  const faceSkin = matte("#ffffff", { ...flesh, vertexColors: true });
  const hair = matte("#ffffff", { roughness: 0.45, bumpMap: strands, bumpScale: 2.5, sheen: 0.4, sheenRoughness: 0.35, side: THREE.DoubleSide });
  const browHair = matte("#ffffff", { roughness: 0.8 });
  const trousers = matte("#ffffff", { ...cloth, side: THREE.DoubleSide });
  const shoes = matte("#ffffff", { roughness: 0.55, bumpMap: weave, bumpScale: 0.3 });
  const shirt = matte(build.top, cloth);
  const trim = matte(build.top, cloth);
  trim.color.multiplyScalar(0.78);
  const soles = matte("#e9e6df", { roughness: 0.8 });
  const eyeball = matte("#ffffff", { map: irisMap, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.04 });
  const white = matte("#f4f1ea", { roughness: 0.3 });
  const ink = matte("#1c1210", { roughness: 0.7 });
  const mouthDark = matte("#3b1212", { roughness: 0.6 });
  const gold = matte("#e8c069", { roughness: 0.25, metalness: 0.9 });
  const polish = build.nails.map((color) => matte(color, { roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.08 }));

  const root = new THREE.Group();
  const body = pivot(root, 0, 0);
  const upper = pivot(body, 0, HIP.y);
  const fromHip = (rings: Ring[]) => rings.map((ring) => ({ ...ring, y: ring.y - HIP.y }));

  // Legs
  const toes: { toe: THREE.Group; phase: number }[] = [];
  const legs = [-1, 1].map((side) => {
    const hip = pivot(body, side * HIP.x, HIP.y);
    const knee = pivot(hip, 0, -THIGH);
    const ankle = pivot(knee, 0, -SHIN);

    const trouserLeg = [
      add(hip, loft([{ y: 0, rx: 0.135, rz: 0.155 }, { y: -0.12, rx: 0.147, rz: 0.163 }, { y: -0.4, rx: 0.124, rz: 0.134 }, { y: -0.66, rx: 0.103, rz: 0.111 }, { y: -THIGH, rx: 0.103, rz: 0.111 }]), trousers),
      add(knee, loft([{ y: 0, rx: 0.103, rz: 0.111 }, { y: -0.06, rx: 0.103, rz: 0.111 }, { y: -0.2, rx: 0.105, rz: 0.114, z: -0.012 }, { y: -0.5, rx: 0.09, rz: 0.1 }, { y: -0.69, rx: 0.09, rz: 0.104 }], { bottom: 0.004 }), trousers),
    ];
    const bareLeg = [
      add(hip, loft([{ y: 0, rx: 0.13, rz: 0.145 }, { y: -0.35, rx: 0.11, rz: 0.118 }, { y: -0.6, rx: 0.08, rz: 0.084 }, { y: -THIGH, rx: 0.074, rz: 0.078 }]), skin),
      add(knee, loft([{ y: 0.02, rx: 0.074, rz: 0.08 }, { y: -0.08, rx: 0.07, rz: 0.076 }, { y: -0.24, rx: 0.08, rz: 0.088, z: -0.016 }, { y: -0.5, rx: 0.054, rz: 0.06 }, { y: -0.66, rx: 0.045, rz: 0.052 }]), skin),
    ];
    const ankleSkin = add(ankle, loft([{ y: 0.14, rx: 0.045, rz: 0.052 }, { y: 0.04, rx: 0.046, rz: 0.054 }, { y: -0.04, rx: 0.05, rz: 0.064 }]), skin);

    const shoe = pivot(ankle, 0, 0);
    add(shoe, loft(shoeRings(0, 1), { power: 2.5 }), shoes, [0, -0.115, 0]).rotation.x = Math.PI / 2;
    add(shoe, loft([{ y: 0.06, rx: 0.062, rz: 0.075 }, { y: 0.02, rx: 0.066, rz: 0.08 }, { y: -0.05, rx: 0.07, rz: 0.09 }], { top: 0.006 }), shoes);
    add(shoe, loft(shoeRings(0.007, 1).map((ring) => ({ ...ring, rz: 0.02, z: 0 })), { power: 2.6 }), soles, [0, -0.115, 0.004]).rotation.x = Math.PI / 2;
    for (let i = 0; i < 4; i++) {
      add(shoe, new THREE.CapsuleGeometry(0.0065, 0.06, 4, 8), white, [0, 0.012 - i * 0.021, 0.085 + i * 0.032]).rotation.z = Math.PI / 2;
    }

    // Bare foot, with the big toe on the inner side
    const foot = pivot(ankle, 0, -0.13);
    const footRings: Ring[] = [
      [-0.12, 0.036, 0.04], [-0.07, 0.05, 0.05], [0.02, 0.046, 0.056], [0.12, 0.062, 0.038], [0.2, 0.069, 0.024], [0.235, 0.06, 0.018],
    ].map(([y, rx, tall]) => ({ y, rx, rz: tall, z: -tall }));
    add(foot, loft(footRings), skin).rotation.x = Math.PI / 2;
    [0.0225, 0.0165, 0.0155, 0.0145, 0.013].forEach((size, i) => {
      const toe = pivot(foot, -side * (0.046 - i * 0.0265), size, 0.238 - i * i * 0.0035);
      const length = 0.05 - i * 0.005;
      add(toe, loft([{ y: 0, rx: size }, { y: length * 0.5, rx: size * 0.88 }, { y: length, rx: size * 0.98 }], { segments: 16 }), skin).rotation.x = Math.PI / 2;
      add(toe, ball(size * 0.68), polish[i], [0, size * 0.8, length + size * 0.05], [1, 0.42, 1.05]).rotation.x = 0.35;
      toes.push({ toe, phase: i * 0.7 });
    });
    return { hip, knee, ankle, trouserLeg, bareLeg, ankleSkin, shoe, foot };
  });

  // Hips and skirt
  add(body, loft([{ y: 1.555, rx: 0.262, rz: 0.16 }, { y: 1.62, rx: 0.28, rz: 0.178 }, { y: 1.75, rx: 0.26, rz: 0.166 }], { bottom: 0.05 }), trousers);
  // The skirt has two more shapes, opening forwards and sideways to make room for
  // the legs. Its waist stays put, tucked under the top.
  const skirtShape = (rings: [number, number, number, number][]) =>
    loft(rings.map(([y, rx, rz, z]) => ({ y, rx, rz, z })), { bottom: 0, top: 0, segments: 144, pleats: 18, pleatDepth: 0.045 });
  const skirtGeometry = skirtShape([[0, 0.2, 0.12, 0], [-0.2, 0.25, 0.155, 0], [-0.3, 0.315, 0.215, 0], [-0.5, 0.345, 0.25, 0], [-0.8, 0.4, 0.31, 0]]);
  skirtGeometry.morphAttributes.position = [
    skirtShape([[0, 0.2, 0.12, 0], [-0.2, 0.25, 0.165, 0.01], [-0.3, 0.32, 0.38, 0.19], [-0.45, 0.35, 0.46, 0.28], [-0.74, 0.4, 0.5, 0.27]]),
    skirtShape([[0, 0.2, 0.12, 0], [-0.2, 0.27, 0.155, 0], [-0.3, 0.37, 0.22, 0], [-0.5, 0.48, 0.26, 0], [-0.79, 0.62, 0.32, 0]]),
  ].map((shape) => shape.getAttribute("position"));
  const skirt = add(body, skirtGeometry, trousers, [0, 1.76, 0]);

  // Torso and neck
  const torso = fromHip(build.torso);
  add(upper, loft(torso, { power: 2.25, bottom: 0.004, top: 0.01, segments: 56 }), shirt);
  const neckBase = 2.71 - HIP.y;
  add(upper, loft([{ y: neckBase - 0.1, rx: 0.125, rz: 0.1, z: -0.025 }, { y: neckBase, rx: 0.092, rz: 0.088, z: -0.022 }, { y: neckBase + 0.14, rx: 0.08, rz: 0.084, z: -0.012 }, { y: neckBase + 0.3, rx: 0.084, rz: 0.09, z: -0.005 }].map((ring) => ({ ...ring, rx: ring.rx * build.limb })), {}), skin);

  // Neckband, or a collar and buttons
  const neckline = build.torso[build.torso.length - 1];
  const ringAround = (thickness: number, y: number) => {
    const band = new THREE.TorusGeometry(1, thickness / 0.12, 14, 56);
    const geometry = band.rotateX(Math.PI / 2).scale(neckline.rx * 0.95, 0.12, neckline.rz! * 0.98);
    return { geometry, place: [0, y - HIP.y, neckline.z!] as Vec };
  };
  const crew = ringAround(0.014, neckline.y + 0.004);
  const neckband = add(upper, crew.geometry, trim, crew.place);
  const collar = pivot(upper, 0, 0);
  const stand = ringAround(0.026, neckline.y + 0.012);
  add(collar, stand.geometry, trim, stand.place);
  [-1, 1].forEach((side) => {
    const flap = add(
      collar,
      loft([{ y: 0.035, rx: 0.044, rz: 0.008 }, { y: -0.02, rx: 0.037, rz: 0.008 }, { y: -0.07, rx: 0.008, rz: 0.005, x: -side * 0.012 }], { power: 3, segments: 20 }),
      trim,
      [side * 0.068, neckline.y - 0.012 - HIP.y, neckline.rz! + 0.012],
    );
    flap.rotation.set(-0.42, side * 0.45, side * 0.25);
  });
  const buttonStrip = (from: number, to: number, count: number) => {
    const strip = pivot(upper, 0, 0);
    const steps = 12;
    const rings = Array.from({ length: steps + 1 }, (_, i) => {
      const y = THREE.MathUtils.lerp(from, to, i / steps);
      return { y: y - HIP.y, rx: 0.02, rz: 0.004, z: depthAt(build.torso, y) + 0.001 };
    });
    add(strip, loft(rings, { power: 5, segments: 16, top: 0.002, bottom: 0.002 }), trim);
    for (let i = 0; i < count; i++) {
      const y = THREE.MathUtils.lerp(from - 0.04, to + 0.04, i / Math.max(1, count - 1));
      add(strip, new THREE.CylinderGeometry(0.0095, 0.0095, 0.005, 18), white, [0, y - HIP.y, depthAt(build.torso, y) + 0.006]).rotation.x = Math.PI / 2;
    }
    return strip;
  };
  const poloStrip = buttonStrip(2.66, 2.44, 2);
  const shirtStrip = buttonStrip(2.66, 1.62, 6);

  // Arms
  const longSleeves: THREE.Object3D[] = [];
  const shortSleeves: THREE.Object3D[] = [];
  const fingers: { base: THREE.Group; tip: THREE.Group; phase: number; side: number; rest: number }[] = [];
  const thick = build.limb;
  const arms = [-1, 1].map((side) => {
    const shoulder = pivot(upper, side * build.shoulder, 2.52 - HIP.y);
    const elbow = pivot(shoulder, 0, -0.52);
    const wrist = pivot(elbow, 0, -FOREARM);
    const hand = pivot(wrist, 0, 0);

    add(shoulder, loft(scaled([{ y: 0, rx: 0.076 }, { y: -0.18, rx: 0.075, rz: 0.08 }, { y: -0.4, rx: 0.06, rz: 0.062 }, { y: -0.52, rx: 0.053 }], thick)), skin);
    add(elbow, loft(scaled([{ y: 0.01, rx: 0.053 }, { y: -0.11, rx: 0.058, rz: 0.056 }, { y: -0.3, rx: 0.044, rz: 0.04 }, { y: -FOREARM, rx: 0.036, rz: 0.028 }], thick)), skin);
    shortSleeves.push(
      add(shoulder, loft(scaled([{ y: 0.015, rx: 0.088, rz: 0.1 }, { y: -0.1, rx: 0.096, rz: 0.106 }, { y: -0.27, rx: 0.092, rz: 0.098 }], thick), { bottom: 0.004 }), shirt),
    );
    longSleeves.push(
      add(shoulder, loft(scaled([{ y: 0.015, rx: 0.088, rz: 0.1 }, { y: -0.12, rx: 0.094, rz: 0.103 }, { y: -0.36, rx: 0.077, rz: 0.081 }, { y: -0.52, rx: 0.07, rz: 0.073 }], thick)), shirt),
      add(elbow, loft(scaled([{ y: 0, rx: 0.07, rz: 0.073 }, { y: -0.14, rx: 0.072, rz: 0.072 }, { y: -0.37, rx: 0.058, rz: 0.054 }], thick)), shirt),
      add(elbow, loft(scaled([{ y: -0.35, rx: 0.056, rz: 0.05 }, { y: -0.425, rx: 0.054, rz: 0.047 }], thick), { top: 0.004, bottom: 0.004 }), trim),
    );

    // Hand: a flat palm, four jointed fingers and a thumb on the inner side
    add(hand, loft(scaled([{ y: 0.03, rx: 0.036, rz: 0.028 }, { y: -0.03, rx: 0.044, rz: 0.028 }, { y: -0.09, rx: 0.058, rz: 0.024 }, { y: -0.145, rx: 0.056, rz: 0.018 }], thick), { power: 2.4 }), skin);
    const finger = (parent: THREE.Object3D, length: number, radius: number, color: THREE.Material) => {
      const near = length * 0.55;
      const far = length * 0.45;
      add(parent, loft([{ y: 0.012, rx: radius * 1.05 }, { y: -near * 0.5, rx: radius * 0.93 }, { y: -near, rx: radius * 0.97 }], { segments: 16 }), skin);
      const tip = pivot(parent, 0, -near);
      add(tip, loft([{ y: 0, rx: radius * 0.97 }, { y: -far * 0.5, rx: radius * 0.86 }, { y: -far, rx: radius * 0.74 }], { segments: 16 }), skin);
      add(tip, ball(radius * 0.66), color, [0, -far + radius * 0.1, radius * 0.68], [0.95, 1.6, 0.5]).rotation.x = 0.12;
      return tip;
    };
    [0.113, 0.128, 0.12, 0.094].forEach((length, i) => {
      // From the index finger, next to the thumb, outwards
      const across = (-0.041 + i * 0.0275) * side * thick;
      const base = pivot(hand, across, -0.142 + (i === 3 ? 0.01 : 0));
      const rest = (-0.07 + i * 0.05) * side;
      const tip = finger(base, length, (0.0142 - (i === 3 ? 0.002 : 0)) * thick, polish[i + 1]);
      fingers.push({ base, tip, phase: i * 0.8, side, rest });
    });
    add(hand, loft(scaled([{ y: 0, rx: 0.026, rz: 0.024 }, { y: -0.06, rx: 0.02 }], thick), { segments: 18 }), skin, [-side * 0.03 * thick, -0.03, 0.004]).rotation.z = -side * 0.62;
    const thumb = pivot(hand, -side * 0.063 * thick, -0.074, 0.004);
    thumb.rotation.z = -side * 0.5;
    finger(thumb, 0.1, 0.0158 * thick, polish[0]);
    return { shoulder, elbow, wrist, hand };
  });

  // Head
  const neck = pivot(upper, 0, 2.755 - HIP.y, -0.01);
  const head = pivot(neck, 0, 0.32, 0.03);
  const faceMesh = add(head, headGeometry(face, build.paint), faceSkin);
  faceMesh.receiveShadow = false;
  const [OPEN, SMILE] = [0, 1];

  const eyes = [-1, 1].map((side) => {
    const surface = onFace(side * EYE.x, EYE.y, face);
    const radius = 0.046;
    const socket = pivot(head, side * EYE.x, EYE.y, surface.z - radius + 0.017);
    const eye = add(socket, new THREE.SphereGeometry(radius, 40, 30), eyeball);
    eye.castShadow = false;
    const lid = (material: THREE.Material) => {
      const mesh = add(socket, new THREE.SphereGeometry(radius * 1.06, 36, 16, 0, Math.PI * 2, 0, Math.PI / 2), material, [0, 0, 0], [1.05, 1, 1]);
      mesh.castShadow = false;
      return mesh;
    };
    const upperLid = lid(skin);
    const lowerLid = lid(skin);
    const lash = new THREE.TorusGeometry(radius * 1.075, 0.0016 + build.lashes * 0.0022, 8, 40, Math.PI * 0.86);
    lash.rotateZ(Math.PI * 0.07).rotateX(Math.PI / 2);
    add(upperLid, lash, ink).castShadow = false;
    return { eye, upperLid, lowerLid, side };
  });

  // Eyebrows, hair by hair
  const browGeometry = new THREE.CylinderGeometry(0.0006, 0.0019, 0.026, 5);
  const brows = new THREE.InstancedMesh(browGeometry, browHair, 150);
  const place = new THREE.Object3D();
  for (let i = 0; i < brows.count; i++) {
    const side = i % 2 ? 1 : -1;
    const along = Math.floor(i / 2) / (brows.count / 2 - 1);
    const jitter = Math.sin(i * 12.9898) * 0.5;
    const thickness = 0.0085 * build.brow * (1 - along * 0.65);
    const x = 0.03 + along * 0.098;
    const y = 0.079 + Math.sin(Math.min(1, along * 1.35) * Math.PI * 0.55) * 0.009 - Math.max(0, along - 0.6) * 0.04 + jitter * thickness;
    place.position.copy(onFace(side * x, y, face));
    place.position.z += 0.002;
    place.rotation.set(-0.15, side * along * 0.6, -side * (0.85 + along * 0.85));
    place.updateMatrix();
    brows.setMatrixAt(i, place.matrix);
  }
  head.add(brows);

  // Inside of the mouth, hidden behind the lips until they part
  const lipsAt = onFace(0, MOUTH_Y, face);
  const mouth = pivot(head, 0, MOUTH_Y - 0.002, lipsAt.z);
  add(mouth, ball(1), mouthDark, [0, -0.015, -0.012], [0.036, 0.016, 0.02]).castShadow = false;
  add(mouth, loft([{ y: 0, rx: 0.027, rz: 0.01 }, { y: -0.009, rx: 0.025, rz: 0.01 }], { segments: 24 }), white, [0, -0.002, -0.001]).castShadow = false;

  // Ears
  [-1, 1].forEach((side) => {
    const ear = pivot(head, side * 0.212, -0.015, -0.03);
    ear.rotation.set(-0.12, side * 0.35, side * -0.12);
    add(ear, ball(1), skin, [0, 0, 0], [0.018, 0.062, 0.036]);
    const rim = add(ear, new THREE.TorusGeometry(0.04, 0.0085, 10, 36, Math.PI * 1.45), skin, [side * 0.012, 0.012, 0], [0.8, 1.15, 1]);
    rim.rotation.set(0, Math.PI / 2, 0);
    if (person === "woman") add(ear, ball(0.012), gold, [side * 0.01, -0.066, 0.012]);
  });

  // Hair
  add(head, scalpGeometry(face, person === "woman"), hair).receiveShadow = false;
  if (person === "woman") {
    add(
      head,
      loft([
        { y: 0.12, rx: 0.205, rz: 0.17, z: -0.09 },
        { y: -0.02, rx: 0.236, rz: 0.17, z: -0.095 },
        { y: -0.2, rx: 0.232, rz: 0.13, z: -0.115 },
        { y: -0.4, rx: 0.222, rz: 0.09, z: -0.135 },
        { y: -0.6, rx: 0.19, rz: 0.062, z: -0.155 },
        { y: -0.72, rx: 0.12, rz: 0.035, z: -0.16 },
      ], { segments: 160, pleats: 26, pleatDepth: 0.035, power: 2.3 }),
      hair,
    ).receiveShadow = false;
  }

  // Music notes, only seen while dancing
  const notes = pivot(root, 0, 0);
  const noteSpots: Vec[] = [[-1.15, 3.1, 0], [1.2, 3.2, 0], [-0.8, 3.6, -0.2]];
  const noteMeshes = noteSpots.map(([x, y, z]) => {
    const note = pivot(notes, x, y, z);
    add(note, ball(0.06), gold, [0, 0, 0], [1.2, 0.85, 0.7]);
    add(note, new THREE.CylinderGeometry(0.012, 0.012, 0.26, 8), gold, [0.062, 0.13, 0]);
    add(note, new THREE.CapsuleGeometry(0.017, 0.08, 6, 10), gold, [0.095, 0.23, 0]).rotation.z = 0.8;
    return note;
  });

  // Nails are too thin to take shadows without speckling.
  root.traverse((object) => {
    if (object instanceof THREE.Mesh && polish.includes(object.material)) {
      object.castShadow = false;
      object.receiveShadow = false;
    }
  });

  const costumes = createCostumes(head, pivot(upper, 0, 0.1, -0.17));

  const pose: Pose = { ...REST };
  const keys = Object.keys(pose) as (keyof Pose)[];
  let notesShown = 0;
  let heightBefore = 0;
  let bounce = 0;

  const update: Figure["update"] = (action, time, delta, look, still) => {
    // People who prefer reduced motion get the pose without the looping movement.
    const clock = still ? 0 : time;
    const target = poseAt(action, clock);
    const ease = (from: number, to: number, speed: number) =>
      still ? to : THREE.MathUtils.damp(from, to, speed, delta);
    keys.forEach((key) => {
      pose[key] = ease(pose[key], target[key], key === "mouth" || key === "lift" ? 26 : 13);
    });

    // Bending the knees lowers the body so that the feet stay on the floor.
    const drop = (THIGH + SHIN) * (1 - Math.cos(pose.crouch));
    body.position.y = pose.lift - drop;
    body.rotation.set(0, pose.turn, pose.lean);
    upper.rotation.x = pose.bow + pose.crouch * 0.25;

    const speed = delta > 0 ? (body.position.y - heightBefore) / delta : 0;
    heightBefore = body.position.y;
    bounce = ease(bounce, THREE.MathUtils.clamp(speed * 0.35, -0.6, 0.6), 10);

    const [leftLeg, rightLeg] = legs;
    const bend = (leg: (typeof legs)[number], out: number, step: number, knee: number) => {
      leg.hip.rotation.set(-step - pose.crouch, 0, out);
      leg.knee.rotation.x = knee + pose.crouch * 2;
      // The planted foot stays flat; a lifted one follows the leg.
      leg.ankle.rotation.x = -pose.crouch + (step - knee) * 0.35;
    };
    bend(leftLeg, -pose.legL, pose.stepL, pose.kneeL);
    bend(rightLeg, pose.legR, pose.stepR, pose.kneeR);
    skirt.morphTargetInfluences![0] = Math.min(1.1, Math.max(pose.stepL, pose.stepR) + pose.crouch);
    skirt.morphTargetInfluences![1] = Math.min(1, Math.max(pose.legL, pose.legR) * 2);

    const [left, right] = arms;
    left.shoulder.rotation.set(-pose.reachL, 0, -pose.armL);
    right.shoulder.rotation.set(-pose.reachR, 0, pose.armR);
    left.elbow.rotation.set(-pose.foldL, 0, -pose.elbowL);
    right.elbow.rotation.set(-pose.foldR, 0, pose.elbowR);
    arms.forEach(({ wrist, hand }) => {
      wrist.rotation.x = pose.droop;
      hand.scale.setScalar(pose.hands);
    });
    fingers.forEach(({ base, tip, phase, side, rest }) => {
      const spread = 1 + pose.wiggle * 1.6;
      const curl = 0.16 * (1 - pose.wiggle) + pose.droop * 0.35;
      base.rotation.set(curl, 0, rest * spread + Math.sin(clock * 7 + phase) * 0.06 * pose.wiggle * side);
      tip.rotation.x = curl * 1.4 + Math.max(0, Math.sin(clock * 7 + phase)) * 0.25 * pose.wiggle;
    });
    legs.forEach(({ shoe, foot }) => {
      shoe.visible = pose.bare < 0.5;
      foot.visible = !shoe.visible;
    });
    toes.forEach(({ toe, phase }) => {
      toe.rotation.x = -Math.max(0, Math.sin(clock * 6 + phase)) * 0.45 * pose.bare;
    });

    neck.rotation.set(
      ease(neck.rotation.x, look.y * 0.14 + pose.nod - pose.bow * 0.8, 9),
      ease(neck.rotation.y, look.x * 0.35, 9),
      pose.tilt,
    );

    const sinceBlink = clock % 4.2;
    const blink = sinceBlink > 4.02 ? Math.sin(((sinceBlink - 4.02) / 0.18) * Math.PI) : 0;
    const closed = Math.max(blink, pose.squint);
    eyes.forEach(({ eye, upperLid, lowerLid, side }) => {
      eye.rotation.set(ease(eye.rotation.x, look.y * 0.22, 14), ease(eye.rotation.y, look.x * 0.35 - side * 0.03, 14), 0);
      upperLid.rotation.set(THREE.MathUtils.lerp(-0.5 + look.y * 0.1, 0.3, closed), 0, -side * 0.06);
      lowerLid.rotation.set(Math.PI + 0.42 - pose.smile * 0.06 - closed * 0.1, 0, 0);
    });

    faceMesh.morphTargetInfluences![OPEN] = pose.mouth;
    faceMesh.morphTargetInfluences![SMILE] = pose.smile;
    mouth.visible = pose.mouth > 0.05;
    mouth.scale.set(1, 0.3 + pose.mouth * 0.95, 1);

    costumes.update(action, clock, bounce, (from, to) => ease(from, to, 9));

    notesShown = ease(notesShown, action === "dance" ? 1 : 0, 8);
    notes.visible = notesShown > 0.02;
    notes.scale.setScalar(Math.max(notesShown, 0.001));
    noteMeshes.forEach((note, i) => {
      note.position.y = noteSpots[i][1] + Math.sin(clock * 3 + i * 2) * 0.1;
      note.rotation.z = Math.sin(clock * 4 + i) * 0.2;
    });
  };

  const dress = (outfit: Outfit) => {
    skin.color.set(outfit.skin);
    faceSkin.color.set(outfit.skin);
    hair.color.set(outfit.hair);
    hair.sheenColor.set(outfit.hair);
    browHair.color.set(outfit.hair).multiplyScalar(0.55);
    trousers.color.set(outfit.bottoms);
    shoes.color.set(outfit.shoes);

    skirt.visible = outfit.bottom === "skirt";
    legs.forEach(({ trouserLeg, bareLeg }) => {
      trouserLeg.forEach((part) => (part.visible = !skirt.visible));
      bareLeg.forEach((part) => (part.visible = skirt.visible));
    });

    neckband.visible = outfit.top === "tshirt";
    collar.visible = !neckband.visible;
    poloStrip.visible = outfit.top === "polo";
    shirtStrip.visible = outfit.top === "shirt";
    longSleeves.forEach((sleeve) => (sleeve.visible = shirtStrip.visible));
    shortSleeves.forEach((sleeve) => (sleeve.visible = !shirtStrip.visible));
  };
  dress(DEFAULT_OUTFITS[person]);

  const dispose = () => {
    root.traverse((object) => {
      if (object instanceof THREE.Mesh) object.geometry.dispose();
    });
    brows.dispose();
    costumes.dispose();
    [strands, weave, irisMap].forEach((texture) => texture.dispose());
    [skin, faceSkin, hair, browHair, trousers, shoes, shirt, trim, soles, eyeball, white, ink, mouthDark, gold, ...polish].forEach(
      (material) => material.dispose(),
    );
  };

  return { root, update, dress, dispose };
}
