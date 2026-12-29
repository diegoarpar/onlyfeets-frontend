import * as THREE from "three";
import type { Action } from "./character";
import { loft } from "./sculpt";

export type Animal = Extract<Action, "dog" | "cat" | "horse" | "rabbit">;

type Costume = { ears: THREE.Group; tail: THREE.Group; animate: (time: number, bounce: number) => void };

type Place = [number, number, number];

/**
 * Ears and tails the character puts on to play each animal. They grow in when
 * the act starts. `head` is centered on the head and `hips` on the lower back.
 */
export function createCostumes(head: THREE.Object3D, hips: THREE.Object3D) {
  const materials: THREE.Material[] = [];
  const fur = (color: string) => {
    const material = new THREE.MeshPhysicalMaterial({ color, roughness: 0.95, sheen: 1, sheenRoughness: 0.5, sheenColor: new THREE.Color(color) });
    materials.push(material);
    return material;
  };
  const piece = (parent: THREE.Object3D, geometry: THREE.BufferGeometry, material: THREE.Material, place: Place = [0, 0, 0]) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(...place);
    mesh.castShadow = true;
    parent.add(mesh);
    return mesh;
  };
  const group = (parent: THREE.Object3D, place: Place = [0, 0, 0]) => {
    const joint = new THREE.Group();
    joint.position.set(...place);
    parent.add(joint);
    return joint;
  };
  const pinkSkin = fur("#e0a29c");
  const black = new THREE.MeshPhysicalMaterial({ color: "#1b1716", roughness: 0.3, clearcoat: 0.6 });
  materials.push(black);
  const NOSE: Place = [0, -0.056, 0.352];

  /** A tail made of linked pieces, so a wave can travel along it. */
  const chain = (parent: THREE.Object3D, material: THREE.Material, links: number, length: number, radius: (t: number) => number) => {
    const joints: THREE.Group[] = [];
    let at = parent;
    for (let i = 0; i < links; i++) {
      const joint = group(at, [0, i ? length : 0, 0]);
      piece(joint, loft([{ y: 0, rx: radius(i / links) }, { y: length, rx: radius((i + 1) / links) }], { segments: 14 }), material);
      joints.push(joint);
      at = joint;
    }
    return joints;
  };

  const dog = (): Costume => {
    const coat = fur("#8a5a34");
    const ears = group(head);
    const flaps = [-1, 1].map((side) => {
      const ear = group(ears, [side * 0.17, 0.25, 0.02]);
      ear.rotation.z = side * 0.35;
      piece(ear, loft([{ y: 0.03, rx: 0.05, rz: 0.03 }, { y: -0.08, rx: 0.075, rz: 0.022, x: side * 0.03 }, { y: -0.2, rx: 0.085, rz: 0.02, x: side * 0.035 }, { y: -0.29, rx: 0.05, rz: 0.015, x: side * 0.03 }]), coat);
      return ear;
    });
    piece(ears, new THREE.SphereGeometry(0.038, 24, 18), black, NOSE).scale.set(1.15, 0.8, 0.7);
    const tongue = piece(ears, loft([{ y: 0, rx: 0.024, rz: 0.007 }, { y: -0.05, rx: 0.027, rz: 0.008, z: 0.008 }, { y: -0.085, rx: 0.02, rz: 0.006, z: 0.008 }], { segments: 18 }), pinkSkin, [0, -0.168, 0.268]);
    tongue.material = fur("#d9606a");
    const tail = group(hips);
    tail.rotation.x = -0.75;
    const links = chain(tail, coat, 5, 0.085, (t) => 0.042 - t * 0.022);
    return {
      ears,
      tail,
      animate: (time, bounce) => {
        links.forEach((link) => (link.rotation.z = Math.sin(time * 16) * 0.2));
        flaps.forEach((ear, i) => (ear.rotation.z = (i ? 1 : -1) * (0.3 + bounce * 0.3 + Math.sin(time * 11) * 0.05)));
      },
    };
  };

  const pointedEar = (parent: THREE.Object3D, coat: THREE.Material, height: number, width: number) => {
    piece(parent, loft([{ y: 0, rx: width, rz: width * 0.45 }, { y: height * 0.5, rx: width * 0.68, rz: width * 0.32 }, { y: height, rx: width * 0.12, rz: width * 0.1 }]), coat);
    piece(parent, loft([{ y: 0.01, rx: width * 0.68, rz: width * 0.2 }, { y: height * 0.5, rx: width * 0.45, rz: width * 0.14 }, { y: height * 0.85, rx: width * 0.1, rz: width * 0.05 }]), pinkSkin, [0, 0, width * 0.3]);
  };

  const cat = (): Costume => {
    const coat = fur("#d08a45");
    const ears = group(head);
    const pair = [-1, 1].map((side) => {
      const ear = group(ears, [side * 0.125, 0.28, 0.03]);
      ear.rotation.set(0, side * 0.2, -side * 0.28);
      pointedEar(ear, coat, 0.16, 0.075);
      return ear;
    });
    piece(ears, new THREE.SphereGeometry(0.02, 20, 14), fur("#d97f86"), [0, -0.05, 0.36]).scale.set(1.2, 0.8, 0.7);
    const whisker = new THREE.CylinderGeometry(0.0012, 0.002, 0.17, 5);
    const white = fur("#f4efe8");
    [-1, 1].forEach((side) =>
      [-0.16, 0, 0.16].forEach((angle) => {
        const hair = piece(ears, whisker, white, [side * 0.145, -0.095 + angle * 0.1, 0.262]);
        hair.rotation.set(0, side * 0.5, Math.PI / 2 + side * angle);
        hair.castShadow = false;
      }),
    );
    const tail = group(hips);
    tail.rotation.x = -1.1;
    const links = chain(tail, coat, 9, 0.1, (t) => 0.033 - t * 0.01);
    return {
      ears,
      tail,
      animate: (time) => {
        links.forEach((link, i) => link.rotation.set(0.16, 0, Math.sin(time * 2.4 - i * 0.55) * 0.24));
        pair.forEach((ear, i) => (ear.rotation.y = (i ? 1 : -1) * (0.2 + Math.max(0, Math.sin(time * 3 + i * 2) - 0.85) * 3)));
      },
    };
  };

  const horse = (): Costume => {
    const coat = fur("#8b5a35");
    const mane = fur("#33231a");
    const ears = group(head);
    [-1, 1].forEach((side) => {
      const ear = group(ears, [side * 0.1, 0.29, 0.02]);
      ear.rotation.set(0.1, side * 0.3, -side * 0.18);
      pointedEar(ear, coat, 0.19, 0.05);
    });
    const tufts = Array.from({ length: 11 }, (_, i) => {
      const angle = -0.55 + i * 0.24;
      const tuft = group(ears, [0, Math.cos(angle) * 0.31, -Math.sin(angle) * 0.3]);
      tuft.rotation.x = -angle;
      piece(tuft, loft([{ y: -0.03, rx: 0.03, rz: 0.05 }, { y: 0.06, rx: 0.024, rz: 0.045, z: -0.02 }, { y: 0.13, rx: 0.008, rz: 0.018, z: -0.06 }], { segments: 14 }), mane);
      return tuft;
    });
    const tail = group(hips);
    tail.rotation.x = -2.1;
    const links = chain(tail, mane, 7, 0.1, (t) => 0.035 + Math.sin(t * Math.PI) * 0.035 - t * 0.02);
    return {
      ears,
      tail,
      animate: (time, bounce) => {
        links.forEach((link, i) => link.rotation.set(-0.12 + bounce * 0.1, 0, Math.sin(time * 5 - i * 0.5) * 0.1));
        tufts.forEach((tuft, i) => (tuft.rotation.z = Math.sin(time * 7.5 - i * 0.4) * 0.18));
      },
    };
  };

  const rabbit = (): Costume => {
    const coat = fur("#efe8df");
    const ears = group(head);
    const pair = [-1, 1].map((side) => {
      const ear = group(ears, [side * 0.075, 0.29, 0]);
      const shell = [{ y: 0, rx: 0.036, rz: 0.024 }, { y: 0.17, rx: 0.058, rz: 0.026 }, { y: 0.34, rx: 0.045, rz: 0.02 }, { y: 0.42, rx: 0.016, rz: 0.012 }];
      piece(ear, loft(shell), coat);
      piece(ear, loft(shell.map(({ y, rx }) => ({ y: y * 0.9 + 0.02, rx: rx * 0.62, rz: 0.008 }))), pinkSkin, [0, 0, 0.02]);
      return ear;
    });
    piece(ears, new THREE.SphereGeometry(0.022, 20, 14), fur("#d97f86"), [0, -0.05, 0.36]).scale.set(1.2, 0.8, 0.7);
    const tail = group(hips);
    piece(tail, new THREE.IcosahedronGeometry(0.085, 5), coat, [0, -0.02, -0.05]);
    return {
      ears,
      tail,
      animate: (time, bounce) => {
        pair.forEach((ear, i) => {
          const side = i ? 1 : -1;
          ear.rotation.set(-0.1 - bounce * 1.3, side * 0.15, -side * (0.12 + bounce * 0.5));
        });
      },
    };
  };

  const costumes: Record<Animal, Costume> = { dog: dog(), cat: cat(), horse: horse(), rabbit: rabbit() };
  const names = Object.keys(costumes) as Animal[];
  const worn: Record<Animal, number> = { dog: 0, cat: 0, horse: 0, rabbit: 0 };

  return {
    /** `bounce` is how fast the body is falling, so loose parts trail behind. */
    update(action: Action, time: number, bounce: number, ease: (from: number, to: number) => number) {
      names.forEach((name) => {
        worn[name] = ease(worn[name], action === name ? 1 : 0);
        const { ears, tail, animate } = costumes[name];
        ears.visible = tail.visible = worn[name] > 0.02;
        if (!ears.visible) return;
        ears.scale.setScalar(0.6 + worn[name] * 0.4);
        tail.scale.setScalar(worn[name]);
        animate(time, bounce);
      });
    },
    dispose: () => materials.forEach((material) => material.dispose()),
  };
}
