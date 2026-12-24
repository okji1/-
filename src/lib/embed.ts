/** 다른 사이트의 iframe에 ?embed=1로 넣은 화면인지. 이때는 기록, 측정, 광고를 모두 끈다. */
export const isEmbedded = () => document.documentElement.hasAttribute('data-embed');

/** 퍼가기 코드. 출처 링크는 iframe 밖에 둔다. */
export const embedCode = (name: string, link: string) =>
  `<iframe src="${link}?embed=1" title="${name} - 인슈위브" width="100%" height="760" style="border:1px solid #dde4ef;border-radius:12px" loading="lazy" allow="clipboard-write"></iframe>
<p><a href="${link}">${name} - 인슈위브</a></p>`;
