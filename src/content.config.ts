import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

export const collections = {
  guides: defineCollection({
    loader: glob({ pattern: '*.md', base: './src/content/guides' }),
    schema: z.object({
      title: z.string().max(60),
      description: z.string().min(30).max(160),
      topic: z.enum(['pay', 'photo', 'money', 'life', 'writing', 'site']),
      order: z.number(),
      reviewed: z.coerce.date(),
      /** 글과 이어지는 도구 ID */
      tools: z.array(z.string()),
    }),
  }),
  /** 카테고리 페이지의 도구 목록 아래에 붙는 설명. 파일 이름은 카테고리 ID */
  categories: defineCollection({ loader: glob({ pattern: '*.md', base: './src/content/categories' }) }),
  tools: defineCollection({
    loader: glob({ pattern: '*.md', base: './src/content/tools' }),
    schema: z.object({
      seoTitle: z.string().max(60),
      description: z.string().min(30).max(160),
      purpose: z.string().max(60),
      /** 도구 이름 대신 화면 맨 위에 크게 보일 문구 */
      headline: z.string().max(30).optional(),
      reviewed: z.coerce.date(),
      faq: z.array(z.object({ q: z.string(), a: z.string() })).min(1),
    }),
  }),
};
