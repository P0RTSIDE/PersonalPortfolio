import { lazy, Suspense, useState } from "react";
import { ChoiceBackdrop } from "./ChoiceBackdrop";
import { Portfolio } from "./Portfolio";

const RoomScene = lazy(() => import("./room/Scene").then((mod) => ({ default: mod.RoomScene })));

type View = "ask" | "professional" | "fun";

export function App() {
  const [view, setView] = useState<View>("ask");

  if (view === "professional") {
    return <Portfolio onSwitch={() => setView("ask")} />;
  }

  if (view === "fun") {
    return (
      <Suspense fallback={<div className="room-loader"><p>Loading the room</p></div>}>
        <RoomScene onSwitch={() => setView("ask")} />
      </Suspense>
    );
  }

  return (
    <div className="view-choice-shell">
      <ChoiceBackdrop />
      <main className="view-choice">
        <p className="view-kicker">Hello, I&apos;m</p>
        <h1>Sol Abrian.</h1>
        <p>Do you want the professional view or the fun view?</p>
        <div className="view-choice-actions">
          <button type="button" onClick={() => setView("professional")}>
            Professional
            <span>Project list</span>
          </button>
          <button type="button" onClick={() => setView("fun")}>
            Fun
            <span>The bedroom</span>
          </button>
        </div>
      </main>
    </div>
  );
}
