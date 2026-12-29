import * as THREE from "three";

/** One cross-section of a shape: its height, half width, half depth and offset. */
export type Ring = { y: number; rx: number; rz?: number; x?: number; z?: number };

type LoftOptions = {
  /** How rounded each end is; 0 leaves it open. */
  bottom?: number;
  top?: number;
  /** 2 is an ellipse, higher is boxier. */
  power?: number;
  segments?: number;
  /** Pleats: how many, and how deep they get at the bottom. */
  pleats?: number;
  pleatDepth?: number;
};

const mix = THREE.MathUtils.lerp;
const smooth = THREE.MathUtils.smoothstep;

function catmull(a: number, b: number, c: number, d: number, t: number) {
  return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3);
}

/** Wraps a smooth skin around a stack of cross-sections. */
export function loft(source: Ring[], options: LoftOptions = {}): THREE.BufferGeometry {
  const { power = 2, segments = 36, pleats = 0, pleatDepth = 0 } = options;
  const rings = source
    .map(({ y, rx, rz = rx, x = 0, z = 0 }) => [y, rx, rz, x, z])
    .sort((a, b) => a[0] - b[0]);
  const at = (i: number) => rings[THREE.MathUtils.clamp(i, 0, rings.length - 1)];

  const slices: number[][] = [];
  for (let i = 0; i < rings.length - 1; i++) {
    for (let k = 0; k < 6; k++) {
      const t = k / 6;
      const slice = rings[i].map((_, n) => catmull(at(i - 1)[n], at(i)[n], at(i + 1)[n], at(i + 2)[n], t));
      slice[0] = mix(rings[i][0], rings[i + 1][0], t);
      slices.push(slice);
    }
  }
  slices.push(at(rings.length));

  const cap = (end: number[], depth: number, direction: number) =>
    [0.25, 0.5, 0.75, 0.92, 1].map((t) => {
      const shrink = Math.max(Math.cos((t * Math.PI) / 2), 0.001);
      return [end[0] + direction * depth * Math.sin((t * Math.PI) / 2), end[1] * shrink, end[2] * shrink, end[3], end[4]];
    });
  const first = slices[0];
  const last = slices[slices.length - 1];
  const bottom = options.bottom ?? Math.min(first[1], first[2]) * 0.7;
  const top = options.top ?? Math.min(last[1], last[2]) * 0.7;
  const all = [
    ...(bottom ? cap(first, bottom, -1).reverse() : []),
    ...slices,
    ...(top ? cap(last, top, 1) : []),
  ];

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const low = all[0][0];
  const high = all[all.length - 1][0];
  all.forEach(([y, rx, rz, x, z], i) => {
    for (let j = 0; j <= segments; j++) {
      // The seam sits at the back.
      const angle = Math.PI + (j / segments) * Math.PI * 2;
      const sin = Math.sin(angle);
      const cos = Math.cos(angle);
      const fold = 1 + Math.cos(angle * pleats) * pleatDepth * ((high - y) / (high - low));
      positions.push(
        x + Math.sign(sin) * Math.abs(sin) ** (2 / power) * Math.max(rx, 0.0005) * fold,
        y,
        z + Math.sign(cos) * Math.abs(cos) ** (2 / power) * Math.max(rz, 0.0005) * fold,
      );
      uvs.push((j / segments) * 4, (y - low) * 3);
      if (i < all.length - 1 && j < segments) {
        const a = i * (segments + 1) + j;
        const c = a + segments + 1;
        indices.push(a, a + 1, c, a + 1, c + 1, c);
      }
    }
  });

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();

  // Blend the normals across the seam so it does not show as a line.
  const normals = geometry.getAttribute("normal");
  const left = new THREE.Vector3();
  const right = new THREE.Vector3();
  for (let i = 0; i < all.length; i++) {
    const a = i * (segments + 1);
    const b = a + segments;
    left.fromBufferAttribute(normals, a).add(right.fromBufferAttribute(normals, b)).normalize();
    normals.setXYZ(a, left.x, left.y, left.z);
    normals.setXYZ(b, left.x, left.y, left.z);
  }
  return geometry;
}

/** The half depth of a stack of rings at a given height. */
export function depthAt(rings: Ring[], y: number): number {
  const sorted = [...rings].sort((a, b) => a.y - b.y);
  const i = THREE.MathUtils.clamp(sorted.findIndex((ring) => ring.y >= y), 1, sorted.length - 1);
  const [a, b] = [sorted[i - 1], sorted[i]];
  return mix((a.rz ?? a.rx) + (a.z ?? 0), (b.rz ?? b.rx) + (b.z ?? 0), (y - a.y) / (b.y - a.y));
}

const bump = (x: number, y: number, cx: number, cy: number, sx: number, sy: number) =>
  Math.exp(-(((x - cx) / sx) ** 2) - ((y - cy) / sy) ** 2);

export type FaceShape = { jaw: number; nose: number; lips: number; brow: number; chin: number };
type Expression = { open: number; smile: number };

export const MOUTH_Y = -0.15;
export const EYE = { x: 0.083, y: 0.02 };

/** Where the face surface is in a given direction from the middle of the head. */
export function headPoint(
  direction: THREE.Vector3,
  shape: FaceShape,
  { open, smile }: Expression = { open: 0, smile: 0 },
): THREE.Vector3 {
  const { x: dx, y: dy, z: dz } = direction;
  let x = dx * 0.218;
  let y = dy * 0.3;
  let z = dz * (dz < 0 ? 0.27 : 0.25);

  const low = Math.max(0, -dy);
  const front = smooth(dz, 0.15, 0.6);
  x *= 1 - shape.jaw * low ** 1.7;
  z += front * low * low * 0.075;
  if (dz < 0) z *= 1 - 0.4 * low;

  const side = Math.abs(x);
  z +=
    front *
    (0.03 * bump(x, y, 0, 0.0, 0.024, 0.075) +
      shape.nose * bump(x, y, 0, -0.06, 0.028, 0.034) +
      0.024 * bump(side, y, 0.028, -0.07, 0.016, 0.017) -
      0.012 * bump(x, y, 0, -0.105, 0.012, 0.02) -
      0.036 * bump(side, y, EYE.x, EYE.y, 0.05, 0.034) +
      shape.brow * bump(side, y, 0.075, 0.075, 0.06, 0.02) +
      0.016 * bump(side, y, 0.115, -0.05, 0.045, 0.04) +
      shape.lips * bump(x, y, 0, MOUTH_Y + 0.014, 0.05, 0.012) +
      shape.lips * 1.15 * bump(x, y, 0, MOUTH_Y - 0.016, 0.04, 0.014) -
      0.012 * bump(x, y, 0, MOUTH_Y, 0.058, 0.0045) -
      0.01 * bump(x, y, 0, MOUTH_Y - 0.045, 0.05, 0.014) +
      shape.chin * bump(x, y, 0, -0.24, 0.065, 0.04));

  // Expressions: the jaw drops, and the corners of the mouth go up and out.
  const jaw = smooth(-y, -MOUTH_Y - 0.002, -MOUTH_Y + 0.012) * Math.exp(-((x / 0.11) ** 2)) * front;
  const corner = bump(side, y, 0.056, MOUTH_Y, 0.024, 0.022) * front;
  y += smile * 0.016 * corner - open * 0.04 * jaw;
  x += Math.sign(x) * smile * 0.011 * corner;
  z -= smile * 0.006 * corner;
  y += smile * 0.006 * bump(side, y, 0.1, -0.06, 0.04, 0.04) * front;
  return new THREE.Vector3(x, y, z);
}

/** The point on the face at a position seen from the front. */
export function onFace(x: number, y: number, shape: FaceShape): THREE.Vector3 {
  const direction = new THREE.Vector3(x / 0.218, y / 0.3, 0);
  direction.z = Math.sqrt(Math.max(0.05, 1 - direction.x ** 2 - direction.y ** 2));
  return headPoint(direction, shape);
}

/** The head, with lips, blush and stubble painted on and shapes to talk and smile. */
export function headGeometry(shape: FaceShape, paint: { lips: string; blush: number; stubble: number }) {
  const geometry = new THREE.SphereGeometry(1, 180, 140);
  const base = geometry.getAttribute("position");
  const count = base.count;
  const directions = Array.from({ length: count }, (_, i) => new THREE.Vector3().fromBufferAttribute(base, i));

  const surface = (expression: Expression) => {
    const values = new Float32Array(count * 3);
    directions.forEach((direction, i) => headPoint(direction, shape, expression).toArray(values, i * 3));
    return new THREE.BufferAttribute(values, 3);
  };
  const rest = surface({ open: 0, smile: 0 });

  const colors = new Float32Array(count * 3);
  const lips = new THREE.Color(paint.lips);
  const blush = new THREE.Color("#f0a090");
  const stubble = new THREE.Color("#8d8a88");
  const color = new THREE.Color();
  for (let i = 0; i < count; i++) {
    const x = rest.getX(i);
    const y = rest.getY(i);
    const front = smooth(directions[i].z, 0.3, 0.6);
    const side = Math.abs(x);
    color.set("#ffffff");
    color.lerp(blush, front * paint.blush * (bump(side, y, 0.11, -0.06, 0.04, 0.035) + 0.5 * bump(x, y, 0, -0.06, 0.025, 0.025)));
    const beard = smooth(-y, 0.075, 0.13) * smooth(directions[i].z, -0.1, 0.25) * (1 - bump(x, y, 0, MOUTH_Y, 0.05, 0.022));
    color.lerp(stubble, beard * paint.stubble);
    // Lip outline: a cupid's bow on top, a fuller curve below.
    const width = Math.max(0, 1 - (side / 0.057) ** 2);
    const bow = 0.021 * width ** 0.6 * (1 - 0.22 * Math.exp(-((x / 0.009) ** 2)));
    const edge = y > MOUTH_Y ? bow : 0.029 * width ** 0.6;
    const inside = front * (1 - smooth(Math.abs(y - MOUTH_Y), edge - 0.004, edge + 0.002)) * Math.min(1, width * 5);
    color.lerp(lips, inside);
    color.toArray(colors, i * 3);
  }

  geometry.setAttribute("position", rest);
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geometry.morphAttributes.position = [surface({ open: 1, smile: 0 }), surface({ open: 0, smile: 1 })];
  geometry.computeVertexNormals();
  return geometry;
}

/** Hair that grows out of the scalp above a hairline, sinking under the skin below it. */
export function scalpGeometry(shape: FaceShape, long: boolean) {
  const geometry = new THREE.SphereGeometry(1, 160, 110);
  const position = geometry.getAttribute("position");
  const direction = new THREE.Vector3();
  for (let i = 0; i < position.count; i++) {
    direction.fromBufferAttribute(position, i);
    const { x, y, z } = direction;
    // The hairline: high on the forehead, down past the temples, low at the back.
    const temple = smooth(z, 0.25, 0.75);
    const back = smooth(-z, 0.14, 0.42);
    const sideLine = long ? -0.75 : mix(0.16, -0.6, back);
    const part = long ? 0.05 * Math.exp(-(((x - 0.12) / 0.12) ** 2)) : 0.12 * smooth(Math.abs(x), 0.25, 0.5) + 0.015 * Math.sin(x * 11 + 1);
    const line = mix(sideLine, 0.6 + part, temple);
    const grown = smooth(y, line - 0.03, line + 0.12);

    const volume = long ? 0.036 : 0.012 + 0.05 * smooth(y, 0.35, 0.9) + 0.02 * smooth(z, 0.1, 0.6) * smooth(y, 0.5, 0.8);
    const angle = Math.atan2(x, z);
    const strands = 0.0035 * Math.sin(angle * 46 + y * 5) + 0.0025 * Math.sin(angle * 83 - y * 8);
    const lift = -0.02 + grown * (0.02 + volume + strands * smooth(y, -0.8, 0.2));
    const point = headPoint(direction, { ...shape, brow: 0, nose: 0, lips: 0, chin: 0 });
    point.addScaledVector(direction, lift);
    position.setXYZ(i, point.x, point.y, point.z);
  }
  geometry.computeVertexNormals();
  return geometry;
}

function canvasTexture(width: number, height: number, draw: (context: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext("2d")!);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 4;
  return texture;
}

/** An eyeball with the iris facing forwards. */
export function eyeTexture(iris: string) {
  const texture = canvasTexture(1024, 512, (context) => {
    context.fillStyle = "#f3efe9";
    context.fillRect(0, 0, 1024, 512);
    const disc = (radius: number, fill: string | CanvasGradient) => {
      context.beginPath();
      context.arc(256, 256, radius, 0, Math.PI * 2);
      context.fillStyle = fill;
      context.fill();
    };
    disc(88, "#241a14");
    const glow = context.createRadialGradient(256, 256, 30, 256, 256, 84);
    glow.addColorStop(0, "#1a120c");
    glow.addColorStop(0.35, iris);
    glow.addColorStop(0.8, iris);
    glow.addColorStop(1, "#1d140e");
    disc(83, glow);
    context.strokeStyle = "rgba(255,235,200,0.22)";
    for (let i = 0; i < 70; i++) {
      const angle = (i / 70) * Math.PI * 2;
      context.beginPath();
      context.moveTo(256 + Math.cos(angle) * 40, 256 + Math.sin(angle) * 40);
      context.lineTo(256 + Math.cos(angle) * 72, 256 + Math.sin(angle) * 72);
      context.stroke();
    }
    disc(37, "#0a0705");
  });
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** Fine streaks for hair, or a soft weave for cloth, used as a bump map. */
export function bumpTexture(kind: "hair" | "cloth") {
  let seed = 7;
  const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const texture = canvasTexture(256, 256, (context) => {
    context.fillStyle = "#808080";
    context.fillRect(0, 0, 256, 256);
    for (let i = 0; i < (kind === "hair" ? 700 : 9000); i++) {
      const shade = Math.floor(random() * 255);
      context.fillStyle = `rgba(${shade},${shade},${shade},0.35)`;
      if (kind === "hair") context.fillRect(random() * 256, 0, 1 + random() * 2, 256);
      else context.fillRect(random() * 256, random() * 256, 2, 2);
    }
  });
  texture.repeat.set(kind === "hair" ? 3 : 2, kind === "hair" ? 1 : 2);
  return texture;
}
