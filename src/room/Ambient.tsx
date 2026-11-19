import { Sparkles, useAnimations, useGLTF, useVideoTexture } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { Suspense, useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  Box3,
  LoopRepeat,
  MeshStandardMaterial,
  Vector3,
  type Mesh,
  type Object3D
} from "three";

const MODEL = "/models/room.glb";
const SCREEN = "/media/screen.mp4";
const LIGHT_MESH = "Cube067_1";
const SCREEN_MESH = "Cube013";
const MUG_MESH = "cup";
const LIGHT_MID = 1.1;
const LIGHT_AMP = 0.3;
const LIGHT_PERIOD = 4;

interface Props {
  root: Object3D;
  revision: number;
  playing: boolean;
}

export function Ambient({ root, revision, playing }: Props) {
  const scene = useThree((state) => state.scene);
  const gltf = useGLTF(MODEL);
  const { actions, names, mixer } = useAnimations(gltf.animations, root);
  const lightMaterial = useRef<MeshStandardMaterial | null>(null);
  const phase = useRef(0);
  const mugPoint = useRef(new Vector3());
  const [mugReady, setMugReady] = useState(false);
  const [videoReady, setVideoReady] = useState(false);

  useEffect(() => {
    console.log("[room] animation clips:", names.length ? names.join(", ") : "(none)");
    console.log("[room] meshes:", [`light ${LIGHT_MESH}`, `monitor ${SCREEN_MESH}`, `mug ${MUG_MESH}`].join(" | "));
  }, [names]);

  useEffect(() => {
    if (names.length === 0) return;
    names.forEach((name) => {
      const action = actions[name];
      if (!action) return;
      action.reset();
      action.setLoop(LoopRepeat, Infinity);
      action.fadeIn(0.25).play();
    });
    return () => {
      names.forEach((name) => actions[name]?.fadeOut(0.25));
    };
  }, [actions, names]);

  useEffect(() => {
    mixer.timeScale = playing ? 1 : 0;
  }, [mixer, playing]);

  useLayoutEffect(() => {
    const mesh = scene.getObjectByName(LIGHT_MESH) as Mesh | undefined;
    if (!mesh?.isMesh) {
      console.warn(`[room] no mesh named light. Looked for ${LIGHT_MESH}.`);
      lightMaterial.current = null;
      return;
    }
    const current = mesh.material as MeshStandardMaterial;
    const material = current.clone();
    mesh.material = material;
    lightMaterial.current = material;
    return () => {
      mesh.material = current;
      material.dispose();
      lightMaterial.current = null;
    };
  }, [scene]);

  useLayoutEffect(() => {
    const mesh = scene.getObjectByName(MUG_MESH) as Mesh | undefined;
    if (!mesh?.isMesh) {
      console.warn(`[room] no mesh named mug. Looked for ${MUG_MESH}.`);
      setMugReady(false);
      return;
    }
    const box = new Box3().setFromObject(mesh);
    box.getCenter(mugPoint.current);
    mugPoint.current.y = box.max.y + 0.08;
    setMugReady(true);
  }, [scene, revision]);

  useEffect(() => {
    let cancelled = false;
    const fail = () => {
      if (cancelled) return;
      setVideoReady(false);
      console.warn(`[room] ${SCREEN} did not load. The monitor keeps its emissive color.`);
    };
    const video = document.createElement("video");
    const ready = () => {
      if (!cancelled) setVideoReady(true);
    };
    video.muted = true;
    video.preload = "metadata";
    video.addEventListener("loadedmetadata", ready);
    video.addEventListener("error", fail);

    fetch(SCREEN, { headers: { Range: "bytes=0-15" } })
      .then((res) => {
        const type = res.headers.get("content-type") || "";
        if (!res.ok || !type.startsWith("video/")) {
          fail();
          return;
        }
        if (!cancelled) video.src = SCREEN;
      })
      .catch(fail);

    return () => {
      cancelled = true;
      video.removeEventListener("loadedmetadata", ready);
      video.removeEventListener("error", fail);
      video.src = "";
    };
  }, []);

  useFrame((_, delta) => {
    if (!playing) return;
    const material = lightMaterial.current;
    if (!material) return;
    phase.current += delta;
    const cycle = (phase.current % LIGHT_PERIOD) / LIGHT_PERIOD;
    material.emissiveIntensity = LIGHT_MID + LIGHT_AMP * Math.sin(cycle * Math.PI * 2);
  });

  return (
    <>
      {mugReady && playing && (
        <Sparkles
          count={12}
          scale={0.15}
          size={1}
          speed={0.2}
          position={mugPoint.current}
          color="#f4efe8"
        />
      )}
      {videoReady && (
        <Suspense fallback={null}>
          <MonitorScreen playing={playing} />
        </Suspense>
      )}
    </>
  );
}

function MonitorScreen({ playing }: { playing: boolean }) {
  const scene = useThree((state) => state.scene);
  const texture = useVideoTexture(SCREEN, {
    muted: true,
    loop: true,
    playsInline: true,
    start: playing,
    crossOrigin: "anonymous"
  });

  useLayoutEffect(() => {
    const mesh = scene.getObjectByName(SCREEN_MESH) as Mesh | undefined;
    if (!mesh?.isMesh) {
      console.warn(`[room] no mesh named monitor. Looked for ${SCREEN_MESH}.`);
      return;
    }
    const current = mesh.material as MeshStandardMaterial;
    const material = current.clone();
    material.map = texture;
    material.emissiveMap = texture;
    material.emissive.set("#ffffff");
    material.emissiveIntensity = 0.55;
    material.needsUpdate = true;
    mesh.material = material;
    return () => {
      mesh.material = current;
      material.dispose();
    };
  }, [scene, texture]);

  useEffect(() => {
    const video = texture.image as HTMLVideoElement;
    if (playing) {
      const pending = video.play();
      if (pending) pending.catch(() => undefined);
      return;
    }
    video.pause();
  }, [playing, texture]);

  return null;
}
