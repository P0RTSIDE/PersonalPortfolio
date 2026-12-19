import { projectHref, projectHrefIsExternal, type Project } from "../projects";
import { ProjectPreview } from "./previews";

function Arrow() {
  return (
    <svg className="arrow" width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden>
      <path
        d="M1 7h12M8 2l5 5-5 5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ProjectCard({ project }: { project: Project }) {
  const href = projectHref(project);
  const external = projectHrefIsExternal(project);
  const linkLabel = project.internal
    ? "Case study"
    : project.liveUrl || project.url.startsWith("http")
      ? "Live app"
      : "GitHub";

  return (
    <article className="project">
      <div className="project-visual">
        <ProjectPreview id={project.preview} />
      </div>
      <div className="project-body">
        <header>
          <h3>
            <a
              href={href}
              {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            >
              {project.title}
            </a>
          </h3>
          <p className="project-sub">{project.subtitle}</p>
        </header>
        <p className="project-desc">{project.description}</p>
        <div className="project-links">
          {project.internal && (
            <a
              href={href}
              {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            >
              {project.liveUrl ? "Live app" : "GitHub"}
              <Arrow />
            </a>
          )}
          <a
            href={project.internal ? project.url : href}
            {...(project.internal
              ? {}
              : { target: "_blank", rel: "noopener noreferrer" })}
          >
            {linkLabel}
            <Arrow />
          </a>
        </div>
      </div>
    </article>
  );
}
