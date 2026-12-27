/**
 * Grouped project cards for the /projects page.
 *
 * Edit `content/data/projects.yaml`, not this file.
 */

import { z } from "zod";
import projectsYaml from "./data/projects.yaml";
import { validateYaml } from "@/lib/content";

const ProjectSchema = z
  .object({
    name: z.string().min(1),
    blurb: z.string().min(1),
    /** Primary link: live site or profile. */
    href: z.string().url().optional(),
    /** Source repository. */
    repo: z.string().url().optional(),
    tags: z.array(z.string().min(1)).optional(),
  })
  .refine((p) => p.href || p.repo, {
    message: "each project needs `href` or `repo`",
  });

const ProjectGroupSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/, "use a lowercase slug"),
  title: z.string().min(1),
  projects: z.array(ProjectSchema).min(1),
});

const ProjectsFileSchema = z.object({
  groups: z
    .array(ProjectGroupSchema)
    .min(1)
    .refine((groups) => new Set(groups.map((g) => g.id)).size === groups.length, {
      message: "group ids must be unique",
    }),
});

export type Project = z.infer<typeof ProjectSchema>;
export type ProjectGroup = z.infer<typeof ProjectGroupSchema>;

export const projectGroups: ProjectGroup[] = validateYaml(
  projectsYaml,
  ProjectsFileSchema,
  "projects.yaml",
).groups;
