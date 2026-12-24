const env = import.meta.env;
const on = (value: unknown) => String(value ?? '') === 'true';

export const siteName = '인슈위브';

/** 배포 하위 경로(BASE_PATH)를 붙인 내부 주소. */
export const url = (path: string) => env.BASE_URL.replace(/\/$/, '') + path;

export const config = {
  indexable: on(env.PUBLIC_INDEXABLE),
  operator: String(env.PUBLIC_OPERATOR_NAME ?? ''),
  email: String(env.PUBLIC_CONTACT_EMAIL ?? ''),
  ads: {
    // 게시자 ID와 슬롯이 모두 있어야만 켜진다.
    enabled:
      on(env.PUBLIC_ADS_ENABLED) &&
      /^ca-pub-\d+$/.test(String(env.PUBLIC_ADSENSE_CLIENT ?? '')) &&
      /^\d+$/.test(String(env.PUBLIC_ADSENSE_SLOT ?? '')),
    client: String(env.PUBLIC_ADSENSE_CLIENT ?? ''),
    slot: String(env.PUBLIC_ADSENSE_SLOT ?? ''),
    position: env.PUBLIC_ADS_POSITION === 'after-faq' ? 'after-faq' : 'after-related',
  },
  analytics: /^https:\/\//.test(String(env.PUBLIC_ANALYTICS_ENDPOINT ?? ''))
    ? String(env.PUBLIC_ANALYTICS_ENDPOINT)
    : '',
} as const;

export const thirdParty = config.ads.enabled || config.analytics !== '';

/** 암호·본문·명단·파일을 다루는 도구. 광고와 측정 스크립트를 아예 싣지 않는다. */
export const isSensitive = (id: string) =>
  /^(text|image|qr)-/.test(id) ||
  ['dev-json', 'dev-url', 'dev-base64', 'random-pick', 'random-teams', 'random-shuffle'].includes(id);
