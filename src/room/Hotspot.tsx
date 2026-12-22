import { Html } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useRef, useState } from "react";
import { Box3, Color, DoubleSide, Group, MeshStandardMaterial, Vector3, type Mesh, type Object3D } from "three";
import type { Hotspot as HotspotConfig } from "./config";
import { findMesh } from "./Room";

interface Props {
  hotspot: HotspotConfig;
  root: Object3D;
  revision: number;
  selected: boolean;
  ambient: boolean;
  highlight: boolean;
  onSelect: (hotspot: HotspotConfig, point: Vector3) => void;
  onPlace?: (point: Vector3) => void;
}

export function Hotspot({ hotspot, root, revision, selected, ambient, highlight, onSelect, onPlace }: Props) {
  const group = useRef<Group>(null);
  const onPlaceRef = useRef(onPlace);
  onPlaceRef.current = onPlace;
  const [hovered, setHovered] = useState(false);
  const [labelY, setLabelY] = useState(0.2);
  const reduceMotion = useRef(false);
  const scale = useRef(new Vector3(1, 1, 1));
  const glow = useRef(new Color("#ffd7a1"));
  const highlightGlow = useRef(new Color("#ffe14a"));

  useLayoutEffect(() => {
    reduceMotion.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const holder = group.current;
    if (!holder) return;

    const meshes = hotspot.meshNames
      .map((name) => findMesh(root, name))
      .filter((mesh): mesh is Mesh => mesh !== null);

    if (hotspot.meshPrefix || hotspot.meshPrefixes?.length) {
      const prefixes = [...(hotspot.meshPrefixes ?? [])];
      if (hotspot.meshPrefix) prefixes.push(hotspot.meshPrefix);
      root.traverse((obj) => {
        const mesh = obj as Mesh;
        if (mesh.isMesh && prefixes.some((prefix) => mesh.name.startsWith(prefix))) meshes.push(mesh);
      });
    }

    if (hotspot.meshNames.length > 0 && meshes.length < hotspot.meshNames.length) {
      const missing = hotspot.meshNames.filter((name) => !findMesh(root, name));
      console.warn(`[room] missing meshes for ${hotspot.id}:`, missing);
    }
    if (meshes.length === 0) return;

    const box = new Box3();
    meshes.forEach((mesh) => box.expandByObject(mesh));
    const center = box.getCenter(new Vector3());
    const size = box.getSize(new Vector3());
    setLabelY(size.y * 0.5 + 0.06);

    holder.position.copy(center);
    holder.updateWorldMatrix(true, false);
    onPlaceRef.current?.(center.clone());
    const homes: { mesh: Mesh; parent: Mesh["parent"] }[] = [];
    meshes.forEach((mesh) => {
      if (mesh.name === "Mesh_0" || mesh.name === "Mesh_0001" || mesh.name === "Mesh_0002") return;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      const cloned = mats.map((material) => material.clone());
      mesh.material = cloned.length === 1 ? cloned[0] : cloned;
      const painted = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      const raycast = mesh.raycast.bind(mesh);
      mesh.raycast = (raycaster, intersects) => {
        const sides = painted.map((material) => material.side);
        painted.forEach((material) => {
          material.side = DoubleSide;
        });
        raycast(raycaster, intersects);
        painted.forEach((material, index) => {
          material.side = sides[index];
        });
      };
      const parent = mesh.parent;
      holder.attach(mesh);
      homes.push({ mesh, parent });
    });

    return () => {
      homes.forEach(({ mesh, parent }) => parent?.attach(mesh));
    };
  }, [hotspot, revision, root]);

  useFrame(({ clock }) => {
    const holder = group.current;
    if (!holder) return;
    const wave =
      highlight && !reduceMotion.current
        ? Math.sin(clock.elapsedTime * 2.4 + hotspot.id.length) * 0.028
        : !ambient || reduceMotion.current || hovered || selected
          ? 0
          : Math.sin(clock.elapsedTime * 2.2) * 0.018;
    const target = (hovered || selected ? 1.045 : 1) + wave;
    scale.current.set(target, target, target);
    holder.scale.lerp(scale.current, 0.14);

    holder.traverse((obj) => {
      const mesh = obj as Mesh;
      if (!mesh.isMesh) return;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const material of mats) {
        if (!("emissive" in material) || !("emissiveIntensity" in material)) continue;
        const standard = material as MeshStandardMaterial;
        if (standard.userData.baseEmissive === undefined) {
          standard.userData.baseEmissive = standard.emissiveIntensity;
          standard.userData.baseEmissiveColor = standard.emissive.clone();
        }
        const resting = standard.userData.baseEmissive as number;
        const glowOn = highlight || hovered || selected;
        const nextIntensity = glowOn ? Math.max(resting, highlight ? 0.95 : 0.65) : resting;
        standard.emissiveIntensity += (nextIntensity - standard.emissiveIntensity) * 0.16;
        const baseColor = standard.userData.baseEmissiveColor as Color | undefined;
        if (!baseColor) continue;
        if (highlight) standard.emissive.lerp(highlightGlow.current, 0.2);
        else if (hovered || selected) standard.emissive.lerp(glow.current, 0.18);
        else standard.emissive.lerp(baseColor, 0.16);
      }
    });
  });

  return (
    <group
      ref={group}
      onPointerOver={(event) => {
        event.stopPropagation();
        setHovered(true);
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={(event) => {
        event.stopPropagation();
        setHovered(false);
        document.body.style.cursor = "";
      }}
      onPointerDown={(event) => {
        event.stopPropagation();
        const point = new Vector3();
        group.current?.getWorldPosition(point);
        onSelect(hotspot, point);
      }}
      onClick={(event) => {
        event.stopPropagation();
        const point = new Vector3();
        group.current?.getWorldPosition(point);
        onSelect(hotspot, point);
      }}
    >
      {(hovered || selected) && (
        <Html position={[0, labelY, 0]} center zIndexRange={[20, 0]} style={{ pointerEvents: "none" }}>
          <div className="hotspot-label">{hotspot.label}</div>
        </Html>
      )}
    </group>
  );
}
