import { OrbitControls } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import { Box3, MathUtils, Spherical, Vector3 } from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";

interface Frame {
  position: Vector3;
  target: Vector3;
  minDistance: number;
  maxDistance: number;
  focusDistance: number;
  minAzimuth: number;
  maxAzimuth: number;
  minPolar: number;
  maxPolar: number;
}

function frameRoom(box: Box3, aspect: number): Frame {
  const target = box.getCenter(new Vector3());
  const size = box.getSize(new Vector3());
  const radius = Math.max(size.x, size.y, size.z) * 0.62;
  const fov = 32 * MathUtils.DEG2RAD;
  const fit = radius / Math.sin(fov / 2);
  const distance = fit * (aspect < 1 ? 1.55 : 1.12);
  const position = target.clone().add(new Vector3(distance * 0.42, distance * 0.38, distance * 0.82));
  const spherical = new Spherical().setFromVector3(position.clone().sub(target));

  return {
    position,
    target,
    minDistance: distance * 0.28,
    maxDistance: distance * 1.45,
    focusDistance: distance * 0.36,
    minAzimuth: spherical.theta - 1.15,
    maxAzimuth: spherical.theta + 1.15,
    minPolar: Math.max(0.18, spherical.phi - 0.5),
    maxPolar: Math.min(Math.PI - 0.12, spherical.phi + 0.55)
  };
}

export function CameraRig({
  box,
  focus
}: {
  box: Box3;
  focus: Vector3 | null;
}) {
  const camera = useThree((state) => state.camera);
  const { size, pointer } = useThree();
  const controls = useRef<OrbitControlsImpl>(null);
  const home = useMemo(() => frameRoom(box, size.width / Math.max(size.height, 1)), [box, size.width, size.height]);
  const returning = useRef<{ position: Vector3; target: Vector3; at: number } | null>(null);
  const focusStart = useRef<{ position: Vector3; target: Vector3; at: number } | null>(null);
  const wasFocusing = useRef(false);
  const focusKey = useRef<Vector3 | null>(null);
  const parallax = useRef(new Vector3());

  useLayoutEffect(() => {
    camera.position.copy(home.position);
    camera.lookAt(home.target);
    controls.current?.target.copy(home.target);
    controls.current?.update();
  }, [camera, home]);

  useFrame((state) => {
    const orbit = controls.current;
    if (!orbit) return;

    const focusing = focus !== null;
    if (focus && focus !== focusKey.current) {
      focusKey.current = focus;
      returning.current = null;
      focusStart.current = {
        position: camera.position.clone(),
        target: orbit.target.clone(),
        at: state.clock.elapsedTime
      };
    }
    if (!focus && wasFocusing.current) {
      returning.current = {
        position: camera.position.clone(),
        target: orbit.target.clone(),
        at: state.clock.elapsedTime
      };
      focusKey.current = null;
    }
    wasFocusing.current = focusing;

    if (focusing && focus && focusStart.current) {
      orbit.enabled = false;
      const elapsed = state.clock.elapsedTime - focusStart.current.at;
      const t = Math.min(1, elapsed / 0.8);
      const eased = 1 - Math.pow(1 - t, 3);
      const viewDir = home.position.clone().sub(home.target).normalize();
      const end = focus.clone().add(viewDir.multiplyScalar(home.focusDistance));
      camera.position.lerpVectors(focusStart.current.position, end, eased);
      orbit.target.lerpVectors(focusStart.current.target, focus, eased);
      camera.lookAt(orbit.target);
      return;
    }

    if (returning.current) {
      orbit.enabled = false;
      const elapsed = state.clock.elapsedTime - returning.current.at;
      const t = Math.min(1, elapsed / 0.8);
      const eased = 1 - Math.pow(1 - t, 3);
      camera.position.lerpVectors(returning.current.position, home.position, eased);
      orbit.target.lerpVectors(returning.current.target, home.target, eased);
      camera.lookAt(orbit.target);
      if (t >= 1) returning.current = null;
      return;
    }

    orbit.enabled = true;
    parallax.current.set(pointer.x * 0.08, pointer.y * 0.05, 0);
    const desired = home.target.clone().add(parallax.current);
    orbit.target.lerp(desired, 0.06);
  });

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      enablePan={false}
      enableDamping
      dampingFactor={0.08}
      minDistance={home.minDistance}
      maxDistance={home.maxDistance}
      minAzimuthAngle={home.minAzimuth}
      maxAzimuthAngle={home.maxAzimuth}
      minPolarAngle={home.minPolar}
      maxPolarAngle={home.maxPolar}
    />
  );
}
