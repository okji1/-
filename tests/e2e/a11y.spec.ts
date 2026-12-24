import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { expect, test } from '@playwright/test';
import catalog from '../../src/data/catalog.json' with { type: 'json' };

const axe = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
const paths = ['/', '/tools/', '/favorites/', '/about/', '/privacy/', '/terms/', '/time/', '/guide/', '/guide/net-salary/', ...catalog.map((tool) => tool.path)];
const parts = 4;

for (const colorScheme of ['light', 'dark'] as const)
  for (let part = 0; part < parts; part++)
    test.describe(() => {
      // 검사 스크립트를 넣기 위해 이 테스트에서만 CSP를 끈다.
      test.use({ colorScheme, bypassCSP: true, viewport: { width: 390, height: 844 } });
      test(`접근성 자동 검사 ${colorScheme} (${part + 1}/${parts})`, async ({ page }, info) => {
        test.skip(info.project.name !== 'chrome');
        for (const path of paths.filter((_, i) => i % parts === part)) {
          await page.goto('.' + path);
          const example = page.getByRole('button', { name: '예시 불러오기' });
          if (await example.count()) await example.click();
          await page.evaluate(axe);
          const { passes, problems } = await page.evaluate(async () => {
            const result = await (window as unknown as { axe: typeof import('axe-core') }).axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] });
            return { passes: result.passes.length, problems: result.violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`) };
          });
          expect(passes, path).toBeGreaterThan(5);
          expect(problems, path).toEqual([]);
        }
      });
    });
