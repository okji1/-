import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

export const collections = {
  tools: defineCollection({
    loader: glob({ pattern: '*.md', base: './src/content/tools' }),
    schema: z.object({
      seoTitle: z.string().max(60),
      description: z.string().min(30).max(160),
      purpose: z.string().max(60),
      reviewed: z.coerce.date(),
      faq: z.array(z.object({ q: z.string(), a: z.string() })).min(1),
    }),
  }),
};
