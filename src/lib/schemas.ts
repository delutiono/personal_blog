import { z } from "astro/zod";

const photoSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  original: z.string().min(1),
  display: z.string().min(1),
  thumbnail: z.string().min(1),
  capturedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  alt: z.string().min(1),
  camera: z.string().optional(),
  lens: z.string().optional(),
  exif: z.string().optional()
});

export const gallerySchema = z.object({
  title: z.string().min(1),
  summary: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  location: z.string().min(1),
  tags: z.array(z.string()).default([]),
  cover: z.string().min(1),
  photos: z.array(photoSchema).min(1)
});

export const journalSchema = z.object({
  title: z.string().min(1),
  summary: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  tags: z.array(z.string()).default([]),
  cover: z.string().optional(),
  relatedGalleries: z.array(z.string()).default([])
});

export const noteSchema = z.object({
  title: z.string().min(1),
  topic: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  updated: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  tags: z.array(z.string()).default([]),
  relatedNotes: z.array(z.string()).default([])
});

