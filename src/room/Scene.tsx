import { ContactShadows, Environment } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import { Bloom, EffectComposer } from "@react-three/postprocessing";
import { Component, Suspense, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Box3, Vector3 } from "three";
import { projects } from "../projects";
import { CameraRig } from "./CameraRig";
import { HOTSPOTS, type Hotspot } from "./config";
import { Hotspot as HotspotMesh } from "./Hotspot";
import { Overlay } from "./Overlay";
import { Ambient } from "./Ambient";
import { MonitorBias } from "./MonitorBias";
import { Monstera } from "./Monstera";
import { Room } from "./Room";
import { TvChart } from "./TvChart";
import { WindowSun } from "./WindowSun";

class CanvasBoundary extends Component<{ children: ReactNode; onFail: () => void }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    this.props.onFail();
  }

  render() {
    if (this.state.failed) return null;
    return this.props.children;
  }
}

function supportsWebGL() {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

export function RoomScene({ onSwitch }: { onSwitch: () => void }) {
  const [box, setBox] = useState<Box3 | null>(null);
  const [root, setRoot] = useState<import("three").Object3D | null>(null);
  const [plant, setPlant] = useState<import("three").Object3D | null>(null);
  const places = useRef(new Map<string, Vector3>());
  const [selected, setSelected] = useState<Hotspot | null>(null);
  const [focus, setFocus] = useState<Vector3 | null>(null);
  const [cardOpen, setCardOpen] = useState(false);
  const [listOpen, setListOpen] = useState(false);
  const [webglFailed, setWebglFailed] = useState(() => !supportsWebGL());
  const [started, setStarted] = useState(false);
  const [ambientOn, setAmbientOn] = useState(true);
  const [highlightOn, setHighlightOn] = useState(false);
  const [pageVisible, setPageVisible] = useState(() => !document.hidden);
  const [reducedMotion, setReducedMotion] = useState(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
  const ambient = ambientOn && pageVisible && !reducedMotion;

  const onBounds = useCallback((next: Box3, sceneRoot: import("three").Object3D) => {
    setBox(next);
    setRoot(sceneRoot);
  }, []);

  useEffect(() => {
    if (!selected) {
      setCardOpen(false);
      return;
    }
    const timer = window.setTimeout(() => setCardOpen(true), 800);
    return () => window.clearTimeout(timer);
  }, [selected]);

  useEffect(() => {
    const onVisibility = () => setPageVisible(!document.hidden);
    document.addEventListener("visibilitychange", onVisibility);
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onMotion = () => setReducedMotion(media.matches);
    media.addEventListener("change", onMotion);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      media.removeEventListener("change", onMotion);
    };
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setSelected(null);
      setFocus(null);
      setCardOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const select = (hotspot: Hotspot, point: Vector3) => {
    setStarted(true);
    setSelected(hotspot);
    setFocus(point.clone());
    setCardOpen(false);
  };

  const closeCard = () => {
    setSelected(null);
    setFocus(null);
    setCardOpen(false);
  };

  return (
    <div className="room-shell">
      {!webglFailed && (
        <CanvasBoundary onFail={() => setWebglFailed(true)}>
          <Canvas
            shadows
            frameloop={pageVisible ? "always" : "never"}
            dpr={[1, 2]}
            camera={{ fov: 32, position: [3, 2, 5], near: 0.05, far: 80 }}
            gl={{ antialias: true, toneMappingExposure: 0.82 }}
            style={{ position: "relative", zIndex: 0 }}
          >
            <color attach="background" args={["#1c1714"]} />
            <hemisphereLight args={["#f3e0c4", "#3a322c", 0.34]} />
            <WindowSun />
            <Suspense fallback={null}>
              <Room onBounds={onBounds} />
              <Suspense fallback={null}>
                <Monstera onReady={setPlant} />
              </Suspense>
              {HOTSPOTS.map((hotspot) => {
                const target = hotspot.id === "forest" ? plant : root;
                if (!target) return null;
                return (
                  <HotspotMesh
                    key={hotspot.id}
                    hotspot={hotspot}
                    root={target}
                    revision={0}
                    selected={selected?.id === hotspot.id}
                    ambient={ambient}
                    highlight={highlightOn}
                    onSelect={select}
                    onPlace={(point) => places.current.set(hotspot.id, point)}
                  />
                );
              })}
              {root && <Ambient root={root} revision={0} playing={ambient} />}
              {root && <TvChart playing={ambient} />}
              {root && <MonitorBias playing={ambient} />}
              <Environment preset="apartment" environmentIntensity={0.35} />
              {box && (
                <ContactShadows
                  position={[box.getCenter(new Vector3()).x, box.min.y + 0.01, box.getCenter(new Vector3()).z]}
                  opacity={0.38}
                  scale={Math.max(box.getSize(new Vector3()).x, box.getSize(new Vector3()).z) * 1.4}
                  blur={2.2}
                  far={3}
                />
              )}
              {box && <CameraRig box={box} focus={focus} />}
              <EffectComposer>
                <Bloom luminanceThreshold={0.92} mipmapBlur intensity={0.28} luminanceSmoothing={0.25} />
              </EffectComposer>
            </Suspense>
          </Canvas>
        </CanvasBoundary>
      )}
      <button type="button" className="view-switch view-switch--room" onClick={onSwitch}>
        Switch view
      </button>
      {!webglFailed && (
        <button
          type="button"
          className="room-highlight-toggle"
          aria-pressed={highlightOn}
          onClick={() => setHighlightOn((on) => !on)}
        >
          {highlightOn ? "Hide highlights" : "Highlight interactables"}
        </button>
      )}
      {!webglFailed && (
        <button
          type="button"
          className="room-ambient-toggle"
          aria-pressed={ambientOn && !reducedMotion}
          disabled={reducedMotion}
          onClick={() => setAmbientOn((on) => !on)}
        >
          {reducedMotion ? "Motion reduced" : ambientOn ? "Pause motion" : "Play motion"}
        </button>
      )}
      <Overlay
        selected={cardOpen ? selected : null}
        started={started}
        listOpen={listOpen || webglFailed}
        webglFailed={webglFailed}
        projects={projects}
        onClose={closeCard}
        onToggleList={() => {
          setStarted(true);
          setListOpen((open) => !open);
        }}
        onPick={(hotspot) => {
          const target = hotspot.id === "forest" ? plant : root;
          if (!target) return;
          let mesh: import("three").Object3D | null = hotspot.meshNames[0]
            ? target.getObjectByName(hotspot.meshNames[0]) ?? null
            : null;
          if (!mesh && hotspot.meshPrefix) {
            target.traverse((obj) => {
              if (!mesh && obj.name.startsWith(hotspot.meshPrefix!)) mesh = obj;
            });
          }
          const point = new Vector3();
          const saved = places.current.get(hotspot.id);
          if (mesh) mesh.getWorldPosition(point);
          else if (saved) point.copy(saved);
          else target.getWorldPosition(point);
          select(hotspot, point);
          setListOpen(false);
        }}
      />
    </div>
  );
}
