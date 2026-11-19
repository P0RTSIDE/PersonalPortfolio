import { useLayoutEffect, useMemo } from "react";
import { useGLTF, useTexture } from "@react-three/drei";
import {
  Box3,
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  Matrix4,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  RepeatWrapping,
  SRGBColorSpace,
  Vector3,
  type Material,
  type Object3D,
  type Texture
} from "three";
import { meshIsHotspot, styleMaterial } from "./config";

const MODEL = "/models/room.glb";
const WOOD = "/textures/mahogany.jpg";
const EARTH = "/textures/earth.jpg";
const TANK_BASE_TOP = 1.02;
const TANK_LID_BOTTOM = 1.9;

function keepTankFrame(mesh: Mesh) {
  mesh.updateWorldMatrix(true, false);
  const geometry = mesh.geometry;
  const index = geometry.getIndex();
  const position = geometry.getAttribute("position");
  const normal = geometry.getAttribute("normal");
  if (!index || !position) return;

  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const local = new Vector3();
  const world = [new Vector3(), new Vector3(), new Vector3()];
  const worldNormal = new Vector3();

  for (let i = 0; i < index.count; i += 3) {
    let minY = Infinity;
    let maxY = -Infinity;
    for (let corner = 0; corner < 3; corner += 1) {
      world[corner].fromBufferAttribute(position, index.getX(i + corner)).applyMatrix4(mesh.matrixWorld);
      if (world[corner].y < minY) minY = world[corner].y;
      if (world[corner].y > maxY) maxY = world[corner].y;
    }
    const base = maxY <= TANK_BASE_TOP;
    const lid = minY >= TANK_LID_BOTTOM;
    if (!base && !lid) continue;
    const flat = maxY - minY < 0.02;
    // Drop the inner lid panels. They sit on the water and show through the wood.
    if (lid && flat && minY > 1.945 && minY < 2.42) continue;

    if (normal) {
      worldNormal.fromBufferAttribute(normal, index.getX(i)).transformDirection(mesh.matrixWorld);
    } else {
      worldNormal
        .copy(world[1])
        .sub(world[0])
        .cross(world[2].clone().sub(world[0]))
        .normalize();
    }

    for (let corner = 0; corner < 3; corner += 1) {
      local.fromBufferAttribute(position, index.getX(i + corner));
      positions.push(local.x, local.y, local.z);
      if (normal) {
        const ix = index.getX(i + corner);
        normals.push(normal.getX(ix), normal.getY(ix), normal.getZ(ix));
      }
      const point = world[corner];
      const alongX = Math.abs(worldNormal.x) >= Math.abs(worldNormal.z);
      const u = Math.abs(worldNormal.y) > 0.6 ? point.x : alongX ? point.z : point.x;
      const v = Math.abs(worldNormal.y) > 0.6 ? point.z : point.y;
      uvs.push(u * 1.4, v * 1.4);
    }
  }

  const frame = new BufferGeometry();
  frame.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  if (normals.length > 0) frame.setAttribute("normal", new BufferAttribute(new Float32Array(normals), 3));
  frame.setAttribute("uv", new BufferAttribute(new Float32Array(uvs), 2));
  if (normals.length === 0) frame.computeVertexNormals();
  mesh.geometry = frame;
}

function pullInsideTank(mesh: Mesh, bounds: Box3) {
  mesh.updateWorldMatrix(true, false);
  const position = mesh.geometry.getAttribute("position");
  const inverse = new Matrix4().copy(mesh.matrixWorld).invert();
  const world = new Vector3();
  const margin = 0.02;
  const minX = bounds.min.x + margin;
  const maxX = bounds.max.x - margin;
  const minZ = bounds.min.z + margin;
  const maxZ = bounds.max.z - margin;
  for (let i = 0; i < position.count; i += 1) {
    world.fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld);
    world.x = Math.min(maxX, Math.max(minX, world.x));
    world.z = Math.min(maxZ, Math.max(minZ, world.z));
    if (world.y > 2.4) world.y = 2.4;
    if (world.y > 1.9 && world.y < 2.05) world.y = 1.9;
    world.applyMatrix4(inverse);
    position.setXYZ(i, world.x, world.y, world.z);
  }
  position.needsUpdate = true;
}

function earthSurface(mesh: Mesh, map: Texture) {
  const geometry = mesh.geometry;
  const index = geometry.getIndex();
  const position = geometry.getAttribute("position");
  const normal = geometry.getAttribute("normal");
  if (!index || !position) return;
  geometry.computeBoundingBox();
  const center = geometry.boundingBox?.getCenter(new Vector3()) ?? new Vector3();
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const point = new Vector3();
  const cornerU = [0, 0, 0];
  const cornerV = [0, 0, 0];

  for (let i = 0; i < index.count; i += 3) {
    for (let corner = 0; corner < 3; corner += 1) {
      point.fromBufferAttribute(position, index.getX(i + corner)).sub(center).normalize();
      cornerU[corner] = 0.5 + Math.atan2(point.z, point.x) / (Math.PI * 2);
      cornerV[corner] = 0.5 + Math.asin(Math.min(1, Math.max(-1, point.y))) / Math.PI;
    }
    if (Math.max(cornerU[0], cornerU[1], cornerU[2]) - Math.min(cornerU[0], cornerU[1], cornerU[2]) > 0.5) {
      for (let corner = 0; corner < 3; corner += 1) {
        if (cornerU[corner] < 0.5) cornerU[corner] += 1;
      }
    }
    for (let corner = 0; corner < 3; corner += 1) {
      const ix = index.getX(i + corner);
      positions.push(position.getX(ix), position.getY(ix), position.getZ(ix));
      if (normal) normals.push(normal.getX(ix), normal.getY(ix), normal.getZ(ix));
      uvs.push(cornerU[corner], cornerV[corner]);
    }
  }

  const surface = new BufferGeometry();
  surface.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  if (normals.length > 0) surface.setAttribute("normal", new BufferAttribute(new Float32Array(normals), 3));
  surface.setAttribute("uv", new BufferAttribute(new Float32Array(uvs), 2));
  mesh.geometry = surface;

  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 8;
  mesh.material = new MeshStandardMaterial({
    name: "earth",
    map,
    color: "#ffffff",
    roughness: 0.62,
    metalness: 0,
    emissive: new Color("#ffffff"),
    emissiveMap: map,
    emissiveIntensity: 1.15
  });
}

function tankWood(map: Texture) {
  map.colorSpace = SRGBColorSpace;
  map.wrapS = RepeatWrapping;
  map.wrapT = RepeatWrapping;
  map.repeat.set(0.5, 1);
  map.anisotropy = 8;
  return new MeshStandardMaterial({
    name: "tank-wood",
    map,
    color: "#ffffff",
    roughness: 0.72,
    metalness: 0,
    side: DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1
  });
}

function tankGlass() {
  return new MeshPhysicalMaterial({
    name: "tank-glass",
    color: "#d5e4ec",
    roughness: 0.28,
    metalness: 0,
    transmission: 0.42,
    thickness: 0.15,
    ior: 1.45,
    opacity: 0.28,
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    envMapIntensity: 0.18,
    attenuationColor: "#b9d7e6",
    attenuationDistance: 1.4
  });
}

function tankWater() {
  return new MeshPhysicalMaterial({
    name: "tank-water",
    color: "#1786b8",
    roughness: 0.42,
    metalness: 0,
    transmission: 0.22,
    thickness: 0.55,
    ior: 1.33,
    opacity: 0.62,
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    envMapIntensity: 0.1,
    attenuationColor: "#0b6288",
    attenuationDistance: 0.5
  });
}

function keepsBlenderShading(material: MeshStandardMaterial) {
  const white = material.color.r > 0.99 && material.color.g > 0.99 && material.color.b > 0.99;
  const glow = material.emissive.r + material.emissive.g + material.emissive.b > 0.02;
  const physical = material as MeshPhysicalMaterial;
  const clear = (physical.transmission ?? 0) > 0.01 || material.opacity < 0.99;
  const ior = physical.ior !== undefined && Math.abs(physical.ior - 1.5) > 0.02;
  const tuned = material.roughness < 0.99 || material.metalness < 0.99;
  return !white || glow || clear || ior || tuned;
}

function paint(material: Material): Material {
  const source = material as MeshStandardMaterial;
  if (source.color && keepsBlenderShading(source)) {
    const next = source.clone();
    const physical = next as MeshPhysicalMaterial;
    if (next.transparent || (physical.transmission ?? 0) > 0) {
      next.depthWrite = false;
      next.side = DoubleSide;
    }
    return next;
  }
  const name = material.name || "None";
  const style = styleMaterial(name);
  const next = new MeshStandardMaterial({
    name,
    color: style.color,
    roughness: style.roughness,
    metalness: style.metalness,
    transparent: style.transparent,
    opacity: style.opacity,
    emissive: new Color(style.emissive ?? "#000000"),
    emissiveIntensity: style.emissiveIntensity ?? 0,
    map: source.map ?? null
  });
  if (style.transparent) {
    next.depthWrite = false;
    next.side = DoubleSide;
  }
  return next;
}

export function Room({ onBounds }: { onBounds: (box: Box3, root: Object3D) => void }) {
  const gltf = useGLTF(MODEL);
  const [woodMap, earthMap] = useTexture([WOOD, EARTH]);
  const root = useMemo(() => gltf.scene.clone(true), [gltf.scene]);

  useLayoutEffect(() => {
    const lines: string[] = ["[room] mesh | material"];
    const shared = new Map<string, Material>();

    const tankBounds = new Box3();

    root.traverse((obj) => {
      const mesh = obj as Mesh;
      if (!mesh.isMesh) return;

      const source = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      const named = source.map((material) => material?.name || "(unnamed)").join(", ");
      lines.push(`${mesh.name} | ${named}`);

      const painted = source.map((material) => {
        const key = material?.name || "None";
        const existing = shared.get(key);
        if (existing) return existing;
        const next = paint(material);
        shared.set(key, next);
        return next;
      });
      mesh.material = painted.length === 1 ? painted[0] : painted;

      if (mesh.name === "Cube011" || mesh.name === "Cube011_1") {
        mesh.material = new MeshStandardMaterial({
          name: "tv-case",
          color: "#121212",
          roughness: 0.62,
          metalness: 0.12
        });
      }
      if (mesh.name === "Cube011_2") {
        mesh.material = new MeshStandardMaterial({
          name: "tv-screen",
          color: "#0c1018",
          roughness: 0.35,
          metalness: 0
        });
      }

      if (mesh.name === "Cube") {
        mesh.updateWorldMatrix(true, false);
        tankBounds.setFromObject(mesh);
        keepTankFrame(mesh);
        mesh.material = tankWood(woodMap);
      }
      if ((mesh.name === "Cube001" || mesh.name === "Cube002") && !tankBounds.isEmpty()) {
        pullInsideTank(mesh, tankBounds);
      }
      if (mesh.name === "Cube001") mesh.material = tankGlass();
      if (mesh.name === "Cube002") mesh.material = tankWater();
      if (mesh.name === "Cylinder003_1") earthSurface(mesh, earthMap);

      mesh.castShadow = mesh.name !== "room";
      mesh.receiveShadow = true;

      if (!meshIsHotspot(mesh.name)) {
        mesh.raycast = () => undefined;
      }
    });

    console.log(lines.join("\n"));

    const box = new Box3().setFromObject(root);
    onBounds(box, root);
  }, [earthMap, onBounds, root, woodMap]);

  return <primitive object={root} />;
}

export function findMesh(root: Object3D, name: string): Mesh | null {
  const obj = root.getObjectByName(name);
  if (obj && (obj as Mesh).isMesh) return obj as Mesh;
  return null;
}

useGLTF.preload(MODEL);
useTexture.preload([WOOD, EARTH]);
