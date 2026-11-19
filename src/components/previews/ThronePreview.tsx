import { useEffect, useState } from "react";

/** Mini THRONE text with a shifting distance measure. */
export function ThronePreview() {
  const [distance, setDistance] = useState(37);

  useEffect(() => {
    const id = setInterval(() => {
      setDistance(18 + Math.floor(Math.random() * 62));
    }, 2200);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="preview preview--throne">
      <p className="th-title">THRONE</p>
      <p className="th-line">You came about a boy.</p>
      <p className="th-hint">Drag toward what waits in the dark.</p>
      <div className="th-measure">
        <span>Distance from the rim</span>
        <span className="th-distance">{distance}</span>
      </div>
    </div>
  );
}
