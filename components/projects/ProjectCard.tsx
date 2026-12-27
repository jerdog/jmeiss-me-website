import Link from "next/link";
import { NewTabHint } from "@/components/a11y/NewTabHint";
import { InlineMarkdown } from "@/components/content/InlineMarkdown";
import { Card } from "@/components/surfaces/Card";
import type { Project } from "@/content/projects";
import { isOffSiteHref, offSiteAnchorProps } from "@/lib/off-site-href";

function SmartLink({
  href,
  className,
  children,
}: {
  href: string;
  className: string;
  children: React.ReactNode;
}) {
  if (isOffSiteHref(href)) {
    return (
      <a href={href} className={className} {...offSiteAnchorProps(href)}>
        {children}
        <NewTabHint />
      </a>
    );
  }
  return (
    <Link href={href} className={className}>
      {children}
    </Link>
  );
}

/** One project: name links to the live site (or the repo), with an optional "source" link. */
export function ProjectCard({ project }: { project: Project }) {
  // The schema guarantees at least one of these.
  const primary = (project.href ?? project.repo)!;
  const showSource = Boolean(project.href && project.repo);

  return (
    <Card as="article" shadow="ink-sm" className="project-card">
      <h3 className="project-card__title">
        <SmartLink href={primary} className="project-card__link">
          {project.name}
        </SmartLink>
      </h3>
      <p className="project-card__body">
        <InlineMarkdown>{project.blurb}</InlineMarkdown>
      </p>
      <div className="project-card__footer">
        {project.tags?.length ? (
          <ul className="project-card__tags" aria-label="Built with">
            {project.tags.map((tag) => (
              <li key={tag}>{tag}</li>
            ))}
          </ul>
        ) : null}
        {showSource ? (
          <SmartLink href={project.repo!} className="project-card__source">
            source<span className="sr-only"> code for {project.name}</span>
          </SmartLink>
        ) : null}
      </div>
    </Card>
  );
}
