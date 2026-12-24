import { getCollection, render } from 'astro:content';
import raw from './catalog.json';
import { categories, type CategoryId } from './categories';
import { badges } from './badges';
import { released } from './manifest';

export type CatalogEntry = (typeof raw)[number];

const byId = new Map(raw.map((tool) => [tool.id, tool]));

function validate(): void {
  const problems: string[] = [];
  if (byId.size !== raw.length) problems.push('catalog.json에 중복 id가 있습니다');
  if (new Set(raw.map((t) => t.path)).size !== raw.length) problems.push('catalog.json에 중복 path가 있습니다');
  if (new Set(released).size !== released.length) problems.push('manifest에 중복 id가 있습니다');
  for (const id of released) if (!byId.has(id)) problems.push(`manifest의 ${id}가 카탈로그에 없습니다`);
  for (const tool of raw) {
    if (!tool.path.startsWith(`/${tool.category}/`) || !tool.path.endsWith('/')) problems.push(`${tool.id} 경로 오류`);
    if (!badges[tool.id]) problems.push(`${tool.id} 표식 누락`);
    for (const id of tool.related) if (!byId.has(id)) problems.push(`${tool.id}의 연관 ${id}가 없습니다`);
  }
  if (problems.length) throw new Error(problems.join('\n'));
}
validate();

const docs = new Map((await getCollection('tools')).map((doc) => [doc.id, doc]));

export const tools = raw
  .filter((tool) => released.includes(tool.id))
  .map((tool) => {
    const doc = docs.get(tool.id);
    if (!doc) throw new Error(`src/content/tools/${tool.id}.md 본문이 없습니다`);
    return { ...tool, category: tool.category as CategoryId, badge: badges[tool.id]!, ...doc.data, doc };
  });
export type Tool = (typeof tools)[number];

export const activeCategories = categories
  .map((category) => ({ ...category, path: `/${category.id}/`, tools: tools.filter((t) => t.category === category.id) }))
  .filter((category) => category.tools.length > 0);

/** 카탈로그의 연관 도구 2개. 아직 없는 도구는 같은 카테고리의 다른 완성 도구로 채운다. */
export function relatedTo(tool: Tool): Tool[] {
  const listed = tool.related.map((id) => tools.find((t) => t.id === id)).filter((t) => t !== undefined);
  const fill = tools.filter((t) => t.category === tool.category && t.id !== tool.id && !listed.includes(t));
  return [...listed, ...fill].slice(0, 2);
}

export const searchItems = tools.map(({ id, name, path, aliases, category }) => ({ id, name, path, aliases, group: categories.find((c) => c.id === category)!.name }));
export const renderDoc = (tool: Tool) => render(tool.doc);
