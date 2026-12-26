import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';

// 生产域名：canonical 一律使用小写主机名与尾斜杠
export default defineConfig({
  site: 'https://v2rayng2027.blog',
  trailingSlash: 'always',
  output: 'static',
  build: { format: 'directory' },
  integrations: [mdx()],
  markdown: {
    shikiConfig: {
      themes: { light: 'github-light', dark: 'github-dark-dimmed' },
      wrap: false,
    },
  },
  devToolbar: { enabled: false },
});
