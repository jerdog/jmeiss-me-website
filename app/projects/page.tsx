import type { Metadata } from "next";
import { BPaper } from "@/components/surfaces/BPaper";
import { Container } from "@/components/layout/Container";
import { Tape } from "@/components/surfaces/Tape";
import { ProjectCard } from "@/components/projects/ProjectCard";
import { projectGroups } from "@/content/projects";

export const metadata: Metadata = {
  title: "Projects",
  description:
    "Side projects by Jeremy Meiss: Bluesky bots, Claude skills, community event tools, and apps.",
  alternates: {
    canonical: "/projects",
  },
};

export default function ProjectsPage() {
  return (
    <BPaper>
      <Container className="page-pad-standard">
        <Tape rotation={-3} color="highlight">
          side projects
        </Tape>
        <h1 className="page-title-speaking">things i built because i needed them. you might too.</h1>
        <p className="page-lede-narrow">
          bots, apps, and claude skills. some are useful, some are for fun, a few are both.
        </p>
      </Container>

      {projectGroups.map((group, i) => (
        <Container
          key={group.id}
          className={i === projectGroups.length - 1 ? "page-pad-footer" : "page-pad-section"}
        >
          <section id={group.id} aria-labelledby={`${group.id}-heading`}>
            <div className="section-header">
              <h2 id={`${group.id}-heading`} className="section-title-inline">
                {group.title}
              </h2>
            </div>
            <div className="projects-grid">
              {group.projects.map((project) => (
                <ProjectCard key={project.name} project={project} />
              ))}
            </div>
          </section>
        </Container>
      ))}
    </BPaper>
  );
}
