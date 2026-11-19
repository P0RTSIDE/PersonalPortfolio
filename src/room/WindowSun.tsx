import { useLayoutEffect, useMemo, useRef } from "react";
import {
  AdditiveBlending,
  CanvasTexture,
  DoubleSide,
  Object3D,
  SpotLight,
  SRGBColorSpace
} from "three";

/** Window opening on the low-X wall. Blinds cover the upper half. */
const WINDOW = {
  x: 0.5,
  y: 1.66,
  z: 1.22,
  width: 1.12
};

const BLIND_GAPS = [-0.16, -0.05, 0.06, 0.17];

function shaftFade() {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 16;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const fade = ctx.createLinearGradient(0, 0, canvas.width, 0);
  fade.addColorStop(0, "rgba(255, 226, 170, 0.45)");
  fade.addColorStop(0.4, "rgba(255, 206, 140, 0.18)");
  fade.addColorStop(1, "rgba(255, 190, 120, 0)");
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

export function WindowSun() {
  const sun = useRef<SpotLight>(null);
  const target = useRef<Object3D>(null);
  const fade = useMemo(() => shaftFade(), []);

  useLayoutEffect(() => {
    if (sun.current && target.current) sun.current.target = target.current;
  }, []);

  return (
    <>
      <object3D ref={target} position={[2.1, 0.55, WINDOW.z]} />
      <mesh position={[0.4, 0.73, WINDOW.z]} castShadow raycast={() => undefined}>
        <boxGeometry args={[0.1, 0.66, 1.7]} />
        <meshBasicMaterial colorWrite={false} depthWrite={false} />
      </mesh>
      <spotLight
        ref={sun}
        position={[-1.4, 2.05, WINDOW.z]}
        color="#ffe0b0"
        intensity={8}
        angle={0.34}
        penumbra={0.75}
        distance={10}
        decay={1.2}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-bias={-0.0004}
      />
      {fade && (
        <group position={[WINDOW.x, WINDOW.y, WINDOW.z]} rotation={[0, 0, -0.48]}>
          {BLIND_GAPS.map((gap) => (
            <mesh key={gap} position={[0.85, gap, 0]} rotation={[-Math.PI / 2, 0, 0]} raycast={() => undefined}>
              <planeGeometry args={[1.7, WINDOW.width]} />
              <meshBasicMaterial
                map={fade}
                transparent
                opacity={0.16}
                blending={AdditiveBlending}
                depthWrite={false}
                side={DoubleSide}
                toneMapped={false}
              />
            </mesh>
          ))}
        </group>
      )}
    </>
  );
}
