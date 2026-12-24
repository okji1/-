/** 모든 페이지가 함께 쓰는 얇은 스크립트: 즐겨찾기, 최근 사용, 테마, 검색 창, 공유, 동의. */
import { track } from '../lib/analytics';
import { isEmbedded } from '../lib/embed';
import { config, url } from '../lib/site';
import * as store from '../lib/storage';

declare global {
  interface Window {
    iwRecent?: (ids: string[]) => void;
    adsbygoogle?: unknown[];
  }
}

const all = <T extends Element = HTMLElement>(selector: string) => [...document.querySelectorAll<T>(selector)];
const themeNames = { system: '기기 설정', light: '밝게', dark: '어둡게' } as const;
const darkQuery = matchMedia('(prefers-color-scheme: dark)');

let toastTimer: ReturnType<typeof setTimeout>;
function toast(text: string) {
  const box = document.getElementById('toast');
  if (!box) return;
  box.textContent = text;
  box.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => box.classList.remove('on'), 3500);
}

function applyTheme() {
  const theme = store.getTheme();
  const dark = theme === 'dark' || (theme === 'system' && darkQuery.matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  for (const button of all('[data-theme-toggle]')) {
    button.setAttribute('aria-label', `화면 테마: ${themeNames[theme]}. 눌러서 바꾸기`);
    button.title = `테마: ${themeNames[theme]}`;
  }
}

function syncSaved() {
  const favorites = store.getFavorites();
  for (const star of all('[data-fav]')) star.setAttribute('aria-pressed', String(favorites.includes(star.dataset.fav!)));
  window.iwRecent?.(store.getRecent());

  const list = document.querySelector('[data-favorite-list]');
  if (list) {
    const cards = new Map(all('[data-favorite-list] > [data-card]').map((card) => [card.dataset.card!, card]));
    cards.forEach((card) => (card.hidden = true));
    let count = 0;
    for (const id of favorites) {
      const card = cards.get(id);
      if (!card) continue;
      card.hidden = false;
      list.append(card);
      count++;
    }
    const empty = document.querySelector<HTMLElement>('[data-favorite-empty]');
    if (empty) empty.hidden = count > 0;
  }
}

const currentTool = () => document.querySelector<HTMLElement>('[data-tool]')?.dataset.tool;

function startAds() {
  if (isEmbedded()) return;
  const consent = store.getConsent();
  for (const slot of all('[data-ad]')) {
    if (consent && !consent.ads) {
      slot.remove();
      continue;
    }
    if (!consent?.ads || slot.dataset.started) continue;
    slot.dataset.started = '1';
    if (!document.querySelector('script[data-adsense]')) {
      const script = document.createElement('script');
      script.async = true;
      script.crossOrigin = 'anonymous';
      script.dataset.adsense = '';
      script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${config.ads.client}`;
      document.head.append(script);
    }
    try {
      (window.adsbygoogle ??= []).push({});
    } catch {
      slot.remove();
    }
  }
}

function onPage() {
  applyTheme();
  syncSaved();
  const banner = document.querySelector<HTMLElement>('[data-consent]');
  if (banner && !isEmbedded()) banner.hidden = store.getConsent() !== null;
  // 퍼간 화면 안에서는 링크를 새 탭으로 연다.
  if (isEmbedded()) for (const link of all<HTMLAnchorElement>('a[href]')) { link.target = '_blank'; link.rel = 'noopener'; }
  startAds();
  const tool = currentTool();
  if (tool) track('tool_view', tool);
}

async function copyEmbed() {
  const code = document.querySelector<HTMLTextAreaElement>('#embed-dialog textarea');
  if (!code) return;
  try {
    await navigator.clipboard.writeText(code.value);
    document.querySelector<HTMLDialogElement>('#embed-dialog')?.close();
    toast('퍼가기 코드를 복사했어요');
  } catch {
    // 복사가 막힌 브라우저에서는 직접 복사하도록 선택해 준다.
    code.focus();
    code.select();
  }
}

async function share(button: HTMLElement) {
  // 현재 주소창 값이 아니라 도구의 기본 주소만 건넨다.
  const link = document.querySelector<HTMLLinkElement>('link[rel="canonical"]')?.href ?? location.origin + location.pathname;
  try {
    if (navigator.share) await navigator.share({ title: button.dataset.share, url: link });
    else {
      await navigator.clipboard.writeText(link);
      toast('도구 주소를 복사했어요');
    }
  } catch (error) {
    if ((error as Error).name !== 'AbortError') toast('공유하지 못했어요. 주소창의 주소를 복사해 주세요');
  }
}

// 캡처 단계에서 받아, 라우터가 링크를 처리하기 전에 검색 창을 연다.
document.addEventListener('click', (event) => {
  const target = event.target as Element;
  const hit = (selector: string) => target.closest<HTMLElement>(selector);
  let el: HTMLElement | null;

  if ((el = hit('[data-fav]'))) {
    const id = el.dataset.fav!;
    const added = store.toggleFavorite(id);
    if (added) track('favorite_add', id);
    toast(
      store.sessionOnly()
        ? '이 브라우저에서는 저장이 막혀 있어 이번 방문 동안만 기억해요'
        : added ? '즐겨찾기에 담았어요' : '즐겨찾기에서 뺐어요',
    );
  } else if (hit('[data-theme-toggle]')) {
    const order = ['system', 'light', 'dark'] as const;
    const next = order[(order.indexOf(store.getTheme()) + 1) % 3]!;
    store.setTheme(next);
    applyTheme();
    toast(`테마: ${themeNames[next]}`);
  } else if ((el = hit('[data-open-search]'))) {
    const dialog = document.querySelector<HTMLDialogElement>('#search-dialog');
    const field = (dialog ?? document).querySelector<HTMLInputElement>('.search input');
    if (!field) return;
    event.preventDefault();
    dialog?.showModal();
    field.focus();
  } else if (hit('[data-close-search]')) {
    document.querySelector<HTMLDialogElement>('#search-dialog')?.close();
  } else if (hit('[data-clear-recent]')) {
    store.clearRecent();
    toast('최근 사용 기록을 지웠어요');
  } else if (hit('[data-clear-all]')) {
    store.clearAll();
    if ('caches' in window) void caches.keys().then((keys) => Promise.all(keys.filter((key) => key.startsWith('iw-')).map((key) => caches.delete(key)))).catch(() => {});
    applyTheme();
    toast('이 기기에 저장된 값을 모두 지웠어요');
  } else if (hit('[data-open-embed]')) {
    document.querySelector<HTMLDialogElement>('#embed-dialog')?.showModal();
  } else if (hit('[data-close-embed]')) {
    document.querySelector<HTMLDialogElement>('#embed-dialog')?.close();
  } else if (hit('[data-copy-embed]')) {
    void copyEmbed();
  } else if ((el = hit('[data-share]'))) {
    void share(el);
  } else if ((el = hit('[data-filter]'))) {
    const chosen = el.dataset.filter!;
    for (const tab of all('[data-filter]')) tab.setAttribute('aria-pressed', String(tab === el));
    for (const group of all('[data-group]')) group.hidden = chosen !== 'all' && group.dataset.group !== chosen;
  } else if (hit('[data-consent-save], [data-consent-reject]')) {
    const agree = !!hit('[data-consent-save]');
    const checked = (name: string) => agree && !!document.querySelector<HTMLInputElement>(`[data-consent] input[name="${name}"]`)?.checked;
    store.setConsent({ analytics: checked('analytics'), ads: checked('ads') });
    document.querySelector<HTMLElement>('[data-consent]')!.hidden = true;
    startAds();
  } else if ((el = hit('a[data-related]'))) {
    const card = el.closest<HTMLElement>('[data-card]');
    track('related_click', el.dataset.related!, card?.dataset.card);
  }
}, true);

store.subscribe(syncSaved);
darkQuery.addEventListener('change', applyTheme);
window.addEventListener('storage', () => { applyTheme(); syncSaved(); });
document.addEventListener('astro:after-swap', () => { applyTheme(); syncSaved(); });
document.addEventListener('astro:page-load', onPage);

// 한 번 연 도구는 인터넷이 끊겨도 쓸 수 있게 한다.
if (import.meta.env.PROD && 'serviceWorker' in navigator && !isEmbedded())
  window.addEventListener('load', () => void navigator.serviceWorker.register(url('/sw.js')).catch(() => {}));
