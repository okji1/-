import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

export const collections = {
  guides: defineCollection({
    loader: glob({ pattern: '*.md', base: './src/content/guides' }),
    schema: z.object({
      title: z.string().max(60),
      description: z.string().min(30).max(160),
      order: z.number(),
      reviewed: z.coerce.date(),
      /** 글과 이어지는 도구 ID */
      tools: z.array(z.string()),
    }),
  }),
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
