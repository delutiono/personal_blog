import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { gallerySchema, journalSchema, noteSchema } from "./lib/schemas";

const galleries = defineCollection({
  loader: glob({ base: "./src/content/galleries", pattern: "**/*.{yml,yaml}" }),
  schema: gallerySchema
});

const journal = defineCollection({
  loader: glob({ base: "./src/content/journal", pattern: "**/*.{md,mdx}" }),
  schema: journalSchema
});

const notes = defineCollection({
  loader: glob({ base: "./src/content/notes", pattern: "**/*.{md,mdx}" }),
  schema: noteSchema
});

export const collections = { galleries, journal, notes };
