import { z } from "zod";
import { studioId } from "./studio-projects";
const label = z
  .object({
    vi: z.string().trim().min(1).max(80),
    en: z.string().trim().min(1).max(80),
  })
  .strict();
export const siteConfig = z
  .object({
    tracks: z
      .array(
        z
          .object({
            id: studioId,
            label,
            path: z
              .string()
              .regex(/^\/(?:roadmaps|practice|projects)(?:\/[a-z0-9-]+)?$/),
            versionKey: z
              .string()
              .regex(/^[a-zA-Z0-9-]{1,200}$/)
              .optional(),
          })
          .strict(),
      )
      .max(10),
    featured: z
      .array(
        z
          .object({
            label,
            versionKey: z.string().regex(/^[a-zA-Z0-9-]{1,200}$/),
          })
          .strict(),
      )
      .max(12),
    navigation: z
      .array(
        z
          .object({
            label,
            path: z.enum([
              "/roadmaps",
              "/practice",
              "/projects",
              "/interview-board",
              "/companies",
              "/salaries",
              "/progress",
            ]),
          })
          .strict(),
      )
      .max(7),
  })
  .strict()
  .superRefine((v, ctx) => {
    if (
      new Set(v.tracks.map((t) => t.id)).size !== v.tracks.length ||
      new Set(v.navigation.map((n) => n.path)).size !== v.navigation.length
    )
      ctx.addIssue({ code: "custom", message: "Duplicate destination" });
  });
export type SiteConfig = z.infer<typeof siteConfig>;
export interface SiteConfigRecord {
  input: SiteConfig;
  revision: number;
  authorUid: string;
  changedAtMs: number;
  status: "draft" | "review" | "approved";
  approvedBy?: string;
  approvedHash?: string;
  liveRevision?: number;
  reason?: string;
}
export const defaultSiteConfig: SiteConfig = {
  tracks: [
    { id: "dsa", label: { vi: "DSA", en: "DSA" }, path: "/roadmaps/dsa" },
  ],
  featured: [],
  navigation: [
    { label: { vi: "Lộ trình", en: "Roadmaps" }, path: "/roadmaps" },
    { label: { vi: "Luyện tập", en: "Practice" }, path: "/practice" },
    { label: { vi: "AI Builder", en: "AI Builder" }, path: "/projects" },
    { label: { vi: "Phỏng vấn", en: "Interviews" }, path: "/interview-board" },
  ],
};
