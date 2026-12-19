import { AnimatePresence, motion } from "framer-motion";
import { useProgress } from "@react-three/drei";
import { ProjectPreview } from "../components/previews";
import { projectHref, projects as allProjects } from "../projects";
import type { Hotspot } from "./config";
import { HOTSPOTS } from "./config";
import type { Project } from "../projects";

interface Props {
  selected: Hotspot | null;
  started: boolean;
  listOpen: boolean;
  webglFailed: boolean;
  projects: Project[];
  onClose: () => void;
  onToggleList: () => void;
  onPick: (hotspot: Hotspot) => void;
}

export function Overlay({
  selected,
  started,
  listOpen,
  webglFailed,
  projects,
  onClose,
  onToggleList,
  onPick
}: Props) {
  const { active, progress } = useProgress();
  const loading = !webglFailed && (active || progress < 100);

  return (
    <>
      {loading && (
        <div className="room-loader" role="status">
          <p>Loading the room</p>
          <div className="room-loader-bar">
            <span style={{ width: `${Math.round(progress)}%` }} />
          </div>
          <p>{Math.round(progress)}%</p>
        </div>
      )}

      <motion.div
        className="room-title"
        initial={false}
        animate={{ opacity: started ? 0 : 1, y: started ? -8 : 0 }}
        transition={{ duration: 0.45 }}
        style={{ pointerEvents: started ? "none" : "auto" }}
      >
        <p className="room-kicker">Hello, I&apos;m</p>
        <h1>Sol Abrian.</h1>
        <p>I build interactive web tools and useful things you can click around in.</p>
      </motion.div>

      {!webglFailed && (
        <button type="button" className="room-list-toggle" onClick={onToggleList}>
          {listOpen ? "Close list" : "List view"}
        </button>
      )}

      {(listOpen || webglFailed) && (
        <aside className="room-list" aria-label="Projects">
          <h2>{webglFailed ? "Projects" : "List view"}</h2>
          {webglFailed && <p>This view is the plain list of the same projects.</p>}
          <ul>
            {HOTSPOTS.map((hotspot) => (
              <li key={hotspot.id}>
                {hotspot.url ? (
                  <a
                    href={hotspot.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(event) => {
                      if (webglFailed) return;
                      event.preventDefault();
                      onPick(hotspot);
                    }}
                  >
                    {hotspot.label}
                  </a>
                ) : (
                  <button type="button" onClick={() => onPick(hotspot)}>
                    {hotspot.label}
                  </button>
                )}
                <span>{hotspot.description}</span>
              </li>
            ))}
            {projects
              .filter(
                (project) =>
                  !HOTSPOTS.some(
                    (hotspot) =>
                      hotspot.url === project.url ||
                      hotspot.url === project.githubUrl ||
                      (project.liveUrl !== undefined && hotspot.url === project.liveUrl)
                  )
              )
              .map((project) => (
                <li key={project.url}>
                  <a
                    href={projectHref(project)}
                    {...(projectHref(project).startsWith("http")
                      ? { target: "_blank", rel: "noopener noreferrer" }
                      : {})}
                  >
                    {project.title}
                  </a>
                  <span>{project.description}</span>
                </li>
              ))}
          </ul>
        </aside>
      )}

      <AnimatePresence>
        {selected && (
          <motion.div
            className="room-card-wrap"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <button type="button" className="room-card-scrim" aria-label="Close project" onClick={onClose} />
            <motion.article
              className="room-card"
              role="dialog"
              aria-modal="true"
              aria-labelledby="room-card-title"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              transition={{ duration: 0.35 }}
            >
              <button type="button" className="room-card-close" onClick={onClose}>
                Close
              </button>
              {(() => {
                const project = allProjects.find(
                  (item) =>
                    (item.url && item.url === selected.url) ||
                    (item.liveUrl && item.liveUrl === selected.url) ||
                    item.githubUrl === selected.url
                );
                const openUrl = project ? projectHref(project) : selected.url;
                const sameTab = Boolean(openUrl && !openUrl.startsWith("http"));
                return (
                  <>
                    {project && (
                      <div className="room-card-visual">
                        <ProjectPreview id={project.preview} />
                      </div>
                    )}
                    <h2 id="room-card-title">{project?.title ?? selected.label}</h2>
                    {project && <p className="room-card-sub">{project.subtitle}</p>}
                    <p>{project?.description ?? selected.description}</p>
                    {openUrl && (
                      <a
                        href={openUrl}
                        {...(sameTab ? {} : { target: "_blank", rel: "noopener noreferrer" })}
                      >
                        Open project
                      </a>
                    )}
                    {project?.internal && project.url !== openUrl && (
                      <a href={project.url}>Case study</a>
                    )}
                  </>
                );
              })()}
            </motion.article>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
