// public/og.png를 다시 만든다: node scripts/og.mjs
import { chromium } from '@playwright/test';
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(`<html lang="ko"><body style="margin:0;height:630px;display:flex;flex-direction:column;justify-content:center;padding:0 96px;box-sizing:border-box;background:#f5f7fb;color:#15253d;font-family:Pretendard,'Malgun Gothic',sans-serif;letter-spacing:-.05em">
<svg width="120" height="120" viewBox="0 0 32 32" fill="none" stroke-width="6.5" stroke-linecap="round"><path stroke="#76b8ff" d="M5 23c8 0 14-14 22-14"/><path stroke="#174bc7" d="M5 9c8 0 14 14 22 14"/></svg>
<div style="font-size:112px;font-weight:700;line-height:1.3">인슈위브</div>
<div style="font-size:44px;color:#52637a">로그인 없이 바로 쓰는 생활 계산기와 온라인 도구</div></body></html>`);
await page.screenshot({ path: 'public/og.png' });
await browser.close();
