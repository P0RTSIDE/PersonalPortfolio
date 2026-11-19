import type { PreviewId } from "../../projects";
import { BlindspotPreview } from "./BlindspotPreview";
import { CongressPreview } from "./CongressPreview";
import { DeforestationPreview } from "./DeforestationPreview";
import { EJScreenPreview } from "./EJScreenPreview";
import { FilerrankPreview } from "./FilerrankPreview";
import { GlobePreview } from "./GlobePreview";
import { RipplePreview } from "./RipplePreview";
import { ThronePreview } from "./ThronePreview";
import { ToesDownPreview } from "./ToesDownPreview";

export function ProjectPreview({ id }: { id: PreviewId }) {
  switch (id) {
    case "globe":
      return <GlobePreview />;
    case "blindspot":
      return <BlindspotPreview />;
    case "toes-down":
      return <ToesDownPreview />;
    case "deforestation":
      return <DeforestationPreview />;
    case "filerrank":
      return <FilerrankPreview />;
    case "ripple":
      return <RipplePreview />;
    case "ejscreen":
      return <EJScreenPreview />;
    case "congress":
      return <CongressPreview />;
    case "throne":
      return <ThronePreview />;
  }
}
