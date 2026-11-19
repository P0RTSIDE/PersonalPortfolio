import { useFrame, useThree } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import { DoubleSide, Mesh, ShaderMaterial, type BufferGeometry } from "three";

const SCREEN = "Cube011_2";

const vertexShader = `
  varying vec3 vNormal;
  varying vec3 vPos;
  void main() {
    vNormal = normal;
    vPos = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const fragmentShader = `
  uniform float uTime;
  uniform vec4 uBounds;
  uniform vec2 uY;
  varying vec3 vNormal;
  varying vec3 vPos;

  void main() {
    vec3 bezel = vec3(0.05, 0.06, 0.08);
    if (abs(vNormal.x) < 0.55) {
      gl_FragColor = vec4(bezel, 1.0);
      return;
    }

    float u = (vPos.z - uBounds.z) / (uBounds.w - uBounds.z);
    float v = (vPos.y - uY.x) / (uY.y - uY.x);
    float x = u * 6.2 - uTime * 0.55;
    float wave = 0.56
      + 0.18 * sin(x * 1.7)
      + 0.1 * sin(x * 4.3 + 1.1)
      + 0.05 * sin(x * 9.0 - 0.4);
    float slope = 0.18 * 1.7 * cos(x * 1.7) + 0.1 * 4.3 * cos(x * 4.3 + 1.1);
    vec3 ink = slope >= 0.0 ? vec3(0.42, 0.95, 0.58) : vec3(1.0, 0.38, 0.42);
    vec3 col = vec3(0.03, 0.06, 0.1);
    float grid = step(0.985, fract(u * 6.0)) + step(0.985, fract(v * 4.0));
    col += vec3(0.07, 0.1, 0.14) * clamp(grid, 0.0, 1.0);
    col = mix(col, ink * 0.32, step(v, wave) * smoothstep(wave, wave - 0.5, v));
    float line = smoothstep(0.02, 0.0, abs(v - wave));
    col = mix(col, ink, line);
    gl_FragColor = vec4(col, 1.0);
  }
`;

function boundsOf(geometry: BufferGeometry) {
  const position = geometry.getAttribute("position");
  const box = { minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity, minZ: Infinity, maxZ: -Infinity };
  for (let i = 0; i < position.count; i += 1) {
    const x = position.getX(i);
    const y = position.getY(i);
    const z = position.getZ(i);
    if (x < box.minX) box.minX = x;
    if (x > box.maxX) box.maxX = x;
    if (y < box.minY) box.minY = y;
    if (y > box.maxY) box.maxY = y;
    if (z < box.minZ) box.minZ = z;
    if (z > box.maxZ) box.maxZ = z;
  }
  return box;
}

export function TvChart({ playing }: { playing: boolean }) {
  const scene = useThree((state) => state.scene);
  const time = useRef(0);
  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader,
        fragmentShader,
        uniforms: {
          uTime: { value: 0 },
          uBounds: { value: { x: 0, y: 1, z: 0, w: 1 } },
          uY: { value: { x: 0, y: 1 } }
        },
        side: DoubleSide
      }),
    []
  );

  useLayoutEffect(() => {
    const mesh = scene.getObjectByName(SCREEN) as Mesh | undefined;
    if (!mesh?.isMesh) return;
    const box = boundsOf(mesh.geometry as BufferGeometry);
    material.uniforms.uBounds.value.x = box.minX;
    material.uniforms.uBounds.value.y = box.maxX;
    material.uniforms.uBounds.value.z = box.minZ;
    material.uniforms.uBounds.value.w = box.maxZ;
    material.uniforms.uY.value.x = box.minY;
    material.uniforms.uY.value.y = box.maxY;
    const previous = mesh.material;
    mesh.material = material;
    return () => {
      mesh.material = previous;
    };
  }, [material, scene]);

  useFrame((_, delta) => {
    if (!playing) return;
    time.current += delta;
    material.uniforms.uTime.value = time.current;
  });

  return null;
}
