/**
 * Web mentions config and blocklist.
 *
 * Edit `content/data/mentions.yaml`, not this file.
 */

import { z } from "zod";
import mentionsYaml from "./data/mentions.yaml";
import { validateYaml } from "@/lib/content";

const MentionsFileSchema = z.object({
  webmentionDomain: z.string().min(1),
  blockedSources: z.array(z.string().min(1)).default([]),
  blockedAuthors: z.array(z.string().min(1)).default([]),
});

export type MentionsConfig = z.infer<typeof MentionsFileSchema>;

export const mentionsConfig: MentionsConfig = validateYaml(
  mentionsYaml,
  MentionsFileSchema,
  "mentions.yaml",
);
