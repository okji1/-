import { defineConfig } from 'astro/config';
import react from '@astrojs/react';

// 배포 위치는 환경 변수로만 바꾼다. 예) GitHub Pages: SITE_URL=https://okji1.github.io BASE_PATH=/-/
export default defineConfig({
  site: process.env.SITE_URL || 'https://insuweave.co.kr',
  base: process.env.BASE_PATH || '/',
  outDir: process.env.OUT_DIR || './dist',
  output: 'static',
  trailingSlash: 'always',
  build: { format: 'directory' },
  devToolbar: { enabled: false },
  integrations: [react()],
});
