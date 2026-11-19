import { useLoader } from "@react-three/fiber";
import { useLayoutEffect, useMemo } from "react";
import { Box3, Mesh, MeshStandardMaterial, Vector3, type Material, type Object3D } from "three";
import { OBJLoader } from "three/examples/jsm/loaders/OBJLoader.js";

const MODEL = "/models/monstera.obj";
const FLOOR = 0.46;
const HEIGHT = 1.02;

type Paint = {
  color: string;
  roughness: number;
  metalness?: number;
  transparent?: boolean;
  opacity?: number;
};

function paintFor(name: string): Paint {
  if (name.includes("Pflanze")) return { color: "#3c8f42", roughness: 0.55 };
  if (name.includes("Plant_leaves")) return { color: "#2a6e36", roughness: 0.62 };
  if (name.includes("Water")) return { color: "#7ebfd0", roughness: 0.12, transparent: true, opacity: 0.5 };
  if (name.includes("Plastic")) return { color: "#f0ebe3", roughness: 0.4, metalness: 0.02 };
  if (name.includes("Earth")) return { color: "#3d2a1b", roughness: 0.92 };
  return { color: "#b5b0a6", roughness: 0.84 };
}

export function Monstera({ onReady }: { onReady: (plant: Object3D) => void }) {
  const source = useLoader(OBJLoader, MODEL);
  const plant = useMemo(() => source.clone(), [source]);

  useLayoutEffect(() => {
    let index = 0;
    plant.traverse((obj) => {
      const mesh = obj as Mesh;
      if (!mesh.isMesh) return;
      const current = mesh.material as Material;
      const paint = paintFor(current.name || mesh.name);
      mesh.name = index === 0 ? "monstera" : `monstera${index}`;
      index += 1;
      mesh.material = new MeshStandardMaterial({
        name: current.name,
        color: paint.color,
        roughness: paint.roughness,
        metalness: paint.metalness ?? 0,
        transparent: paint.transparent ?? false,
        opacity: paint.opacity ?? 1,
        depthWrite: !paint.transparent
      });
      mesh.castShadow = true;
      mesh.receiveShadow = true;
    });

    plant.rotation.set(-Math.PI / 2, 0, 0);
    plant.scale.setScalar(1);
    plant.position.set(0.94, 0, 0.78);
    plant.updateMatrixWorld(true);
    const unscaled = new Box3().setFromObject(plant).getSize(new Vector3()).y;
    if (unscaled > 0) plant.scale.setScalar(HEIGHT / unscaled);
    plant.updateMatrixWorld(true);
    const box = new Box3().setFromObject(plant);
    plant.position.y += FLOOR - box.min.y;
    plant.updateMatrixWorld(true);
    onReady(plant);
  }, [onReady, plant]);

  return <primitive object={plant} />;
}

useLoader.preload(OBJLoader, MODEL);
