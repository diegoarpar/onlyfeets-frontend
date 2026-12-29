import { useEffect, useRef, useState, type MouseEvent, type PointerEvent, type RefObject } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import Character, { type Action, type Person } from "./character";
import type { Outfit } from "./outfit";
import { createFigure, type Figure } from "./figure";

type Character3DProps = {
  action: Action;
  person: Person;
  outfit: Outfit;
  /** Where the pointer is, from -1 to 1 on each axis. */
  look: RefObject<{ x: number; y: number }>;
};

const DRAG_THRESHOLD = 6;
const FULL_TURN = Math.PI * 2;

// What the camera looks at, and how close it gets, for each action.
const WHOLE_BODY = { height: 1.68, zoom: 0.92 };
const CLOSE_UPS: Partial<Record<Action, typeof WHOLE_BODY>> = {
  talk: { height: 2.62, zoom: 0.5 },
  nails: { height: 2.66, zoom: 0.44 },
  rabbit: { height: 2.02, zoom: 1.08 },
  horse: { height: 1.85, zoom: 0.97 },
  feet: { height: 0.36, zoom: 0.32 },
};

export default function Character3D({ action, person, outfit, look }: Character3DProps) {
  const mount = useRef<HTMLDivElement>(null);
  const scene = useRef<THREE.Scene | null>(null);
  const figure = useRef<Figure | null>(null);
  const actionNow = useRef(action);
  const spin = useRef(0);
  const worn = useRef({ person, top: outfit.top, bottom: outfit.bottom });
  const drag = useRef({ active: false, moved: false, startX: 0, startSpin: 0 });
  const [unsupported, setUnsupported] = useState(false);

  // Face the visitor again for each new action, so none is seen from behind.
  useEffect(() => {
    actionNow.current = action;
    if (action !== "idle") spin.current = Math.round(spin.current / FULL_TURN) * FULL_TURN;
  }, [action]);

  useEffect(() => {
    const container = mount.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    } catch {
      setUnsupported(true);
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.domElement.style.display = "block";
    container.append(renderer.domElement);

    const world = new THREE.Scene();
    scene.current = world;
    const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 50);

    // Soft studio light from all around, which gives skin, eyes and cloth their sheen
    const studio = new THREE.PMREMGenerator(renderer);
    const surroundings = studio.fromScene(new RoomEnvironment(), 0.04);
    studio.dispose();
    world.environment = surroundings.texture;
    world.environmentIntensity = 0.55;
    const sun = new THREE.DirectionalLight("#fff0dd", 2.1);
    sun.position.set(2.5, 6, 5);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.radius = 5;
    sun.shadow.normalBias = 0.02;
    Object.assign(sun.shadow.camera, { left: -2.5, right: 2.5, top: 4, bottom: -2.5 });
    const rim = new THREE.DirectionalLight("#ffd9a0", 1.8);
    rim.position.set(-4, 3, -4);
    world.add(sun, rim);

    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(1.25, 64),
      new THREE.MeshStandardMaterial({ color: "#26262c", roughness: 0.9 }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    world.add(floor);

    // Keep the raised arms and the head in view at any shape of canvas.
    let distance = 10;
    const resize = () => {
      const { clientWidth: width, clientHeight: height } = container;
      if (!width || !height) return;
      renderer.setSize(width, height);
      camera.aspect = width / height;
      const halfView = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      distance = Math.max(2.3 / halfView, 1.75 / (halfView * camera.aspect));
      camera.updateProjectionMatrix();
    };
    const sizes = new ResizeObserver(resize);
    sizes.observe(container);
    resize();

    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    let previous = performance.now();
    const view = { ...WHOLE_BODY };
    const render = () => {
      const now = performance.now();
      const delta = Math.min((now - previous) / 1000, 0.1);
      previous = now;
      const current = figure.current;
      if (current) {
        current.update(actionNow.current, now / 1000, delta, look.current, calm.matches);
        current.root.rotation.y = calm.matches
          ? spin.current
          : THREE.MathUtils.damp(current.root.rotation.y, spin.current, 7, delta);
      }

      const shot = CLOSE_UPS[actionNow.current] ?? WHOLE_BODY;
      const follow = (from: number, to: number) =>
        calm.matches ? to : THREE.MathUtils.damp(from, to, 5, delta);
      view.height = follow(view.height, shot.height);
      view.zoom = follow(view.zoom, shot.zoom);
      camera.position.set(0, view.height + 0.6, distance * view.zoom);
      camera.lookAt(0, view.height, 0);
      renderer.render(world, camera);
    };

    // Only draw while the character is on screen.
    const visibility = new IntersectionObserver(([entry]) => {
      previous = performance.now();
      renderer.setAnimationLoop(entry.isIntersecting ? render : null);
    });
    visibility.observe(container);

    return () => {
      visibility.disconnect();
      sizes.disconnect();
      renderer.setAnimationLoop(null);
      floor.geometry.dispose();
      floor.material.dispose();
      sun.shadow.dispose();
      surroundings.dispose();
      renderer.dispose();
      renderer.domElement.remove();
      scene.current = null;
    };
  }, [look]);

  // Runs after the scene above exists, and again whenever the person changes.
  useEffect(() => {
    const world = scene.current;
    if (!world) return;
    const next = createFigure(person);
    figure.current = next;
    world.add(next.root);
    return () => {
      world.remove(next.root);
      next.dispose();
      figure.current = null;
    };
  }, [person]);

  // Dress the figure, with a twirl to show off a new garment.
  useEffect(() => {
    figure.current?.dress(outfit);
    const before = worn.current;
    if (before.person === person && (before.top !== outfit.top || before.bottom !== outfit.bottom)) {
      spin.current = (Math.round(spin.current / FULL_TURN) + 1) * FULL_TURN;
    }
    worn.current = { person, top: outfit.top, bottom: outfit.bottom };
  }, [outfit, person]);

  const startDrag = (event: PointerEvent<HTMLDivElement>) => {
    drag.current = { active: true, moved: false, startX: event.clientX, startSpin: spin.current };
  };

  const moveDrag = (event: PointerEvent<HTMLDivElement>) => {
    const state = drag.current;
    if (!state.active) return;
    const distance = event.clientX - state.startX;
    if (!state.moved && Math.abs(distance) > DRAG_THRESHOLD) {
      state.moved = true;
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    if (state.moved) spin.current = state.startSpin + distance * 0.012;
  };

  const endDrag = () => {
    drag.current.active = false;
  };

  // Turning the character should not also count as clicking on it.
  const ignoreDragClick = (event: MouseEvent) => {
    if (drag.current.moved) event.stopPropagation();
    drag.current.moved = false;
  };

  if (unsupported) {
    return (
      <div className="mx-auto w-64 max-w-full">
        <Character action={action} person={person} outfit={outfit} />
      </div>
    );
  }

  return (
    <div
      ref={mount}
      onPointerDown={startDrag}
      onPointerMove={moveDrag}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onClick={ignoreDragClick}
      className="h-96 w-full cursor-grab touch-pan-y select-none active:cursor-grabbing sm:h-[28rem]"
    />
  );
}
