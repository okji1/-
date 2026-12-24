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
/** 가이드 목록의 묶음. 순서대로 보여 준다. */
const topics = [
  ['pay', '일과 급여'], ['photo', '사진과 파일'], ['money', '예금과 대출'], ['life', '생활 계산'], ['writing', '글과 QR 코드'], ['site', '인슈위브 활용'],
] as const;
export const guideTopics = topics.map(([id, name]) => ({ id, name, guides: guides.filter((g) => g.data.topic === id) })).filter((t) => t.guides.length > 0);

export type Guide = (typeof guides)[number];

export const guidesFor = (id: string) => guides.filter((guide) => guide.data.tools.includes(id));
export const guidesIn = (category: string) => guides.filter((guide) => guide.data.topic !== 'site' && guide.tools.some((tool) => tool.category === category));
export const renderGuide = (guide: Guide) => render(guide.doc);
