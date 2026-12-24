import { getCollection, render } from 'astro:content';
import { tools } from './tools';

export const guides = (await getCollection('guides'))
  .sort((a, b) => a.data.order - b.data.order)
  .map((doc) => {
    const linked = doc.data.tools.map((id) => {
      const tool = tools.find((t) => t.id === id);
      if (!tool) throw new Error(`가이드 ${doc.id}가 없는 도구 ${id}를 가리킵니다`);
      return tool;
    });
    return { id: doc.id, path: `/guide/${doc.id}/`, data: doc.data, tools: linked, doc };
  });
export type Guide = (typeof guides)[number];

export const guidesFor = (id: string) => guides.filter((guide) => guide.data.tools.includes(id));
export const renderGuide = (guide: Guide) => render(guide.doc);
