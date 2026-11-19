import { useFrame, useThree } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import { DoubleSide, Mesh, ShaderMaterial, type BufferGeometry } from "three";

const SCREEN = "Cube013_2";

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
  uniform vec4 uX;
  uniform vec2 uY;
  varying vec3 vNormal;
  varying vec3 vPos;

  void main() {
    vec3 bezel = vec3(0.05, 0.06, 0.07);
    if (vNormal.z < 0.55) {
      gl_FragColor = vec4(bezel, 1.0);
      return;
    }

    float u = clamp((vPos.x - uX.x) / (uX.y - uX.x), 0.0, 1.0);
    float v = clamp((vPos.y - uY.x) / (uY.y - uY.x), 0.0, 1.0);
    vec3 col = vec3(0.03, 0.045, 0.07);

    float scroll = v * 3.0 + uTime * 0.28;
    float rowId = floor(scroll);
    float row = fract(scroll);
    float band = step(0.08, row) * step(row, 0.72);
    float hash = fract(sin(rowId * 17.13) * 43758.5453);
    float len = 0.34 + hash * 0.5;
    vec3 mark = hash < 0.34 ? vec3(0.3, 0.58, 0.98) : (hash < 0.67 ? vec3(0.82, 0.82, 0.76) : vec3(0.95, 0.34, 0.3));
    if (v > 0.38) {
      col = mix(col, vec3(0.16, 0.2, 0.28), band * step(0.18, u) * step(u, len));
      col = mix(col, mark, band * step(0.05, u) * step(u, 0.16));
    }

    float inBar = step(0.06, u) * step(u, 0.94) * step(0.06, v) * step(v, 0.34);
    float t = clamp((u - 0.06) / 0.88, 0.0, 1.0);
    vec3 spectrum = mix(vec3(0.22, 0.46, 0.95), vec3(0.7, 0.72, 0.74), smoothstep(0.0, 0.5, t));
    spectrum = mix(spectrum, vec3(0.92, 0.28, 0.26), smoothstep(0.5, 1.0, t));
    col = mix(col, spectrum, inBar);

    float needleU = 0.5 + 0.3 * sin(uTime * 0.9);
    float needle = smoothstep(0.045, 0.0, abs(u - needleU)) * step(0.04, v) * step(v, 0.36);
    col = mix(col, vec3(0.96, 0.95, 0.9), needle);

    gl_FragColor = vec4(col, 1.0);
  }
`;

function boundsOf(geometry: BufferGeometry) {
  const position = geometry.getAttribute("position");
  const box = { minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity };
  for (let i = 0; i < position.count; i += 1) {
    const x = position.getX(i);
    const y = position.getY(i);
    if (x < box.minX) box.minX = x;
    if (x > box.maxX) box.maxX = x;
    if (y < box.minY) box.minY = y;
    if (y > box.maxY) box.maxY = y;
  }
  return box;
}

export function MonitorBias({ playing }: { playing: boolean }) {
  const scene = useThree((state) => state.scene);
  const time = useRef(0);
  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader,
        fragmentShader,
        uniforms: {
          uTime: { value: 0 },
          uX: { value: { x: 0, y: 1, z: 0, w: 0 } },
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
    material.uniforms.uX.value.x = box.minX;
    material.uniforms.uX.value.y = box.maxX;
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
