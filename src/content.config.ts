import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

// One Markdown file per portfolio case study.
// Featured projects drive the Hero WebGL carousel; all build /projects/<slug> pages.
const projects = defineCollection({
  loader: glob({ pattern: "*.md", base: "./src/content/projects" }),
  schema: z.object({
    title: z.string(),
    category: z.string(),
    order: z.number(),
    featured: z.boolean().default(true),
    role: z.string(),
    timeline: z.string(),
    year: z.string(),
    tools: z.array(z.string()).default([]),
    overview: z.string(),
    challenge: z.string(),
    solution: z.string().optional(),
    results: z.string().optional(),
    cover: z.string(),
    coverAlt: z.string(),
    showcase: z.string(),
    showcaseAlt: z.string(),
    heroImage: z.string(),
    heroAlt: z.string(),
    panoramaVenue: z.enum(["lotus", "commercial"]).optional(),
    gallery: z
      .array(
        z.object({
          src: z.string(),
          alt: z.string(),
          caption: z.string(),
        })
      )
      .default([]),
  }),
});

export const collections = { projects };
