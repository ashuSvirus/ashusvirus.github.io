// Static site for ashutoshmittal.me: plain HTML, one inlined stylesheet, and one small script for the canvas.
// SITE_BASE serves it from a sub-path, e.g. /portfolio for the preview at ashutoshmittal.me/portfolio/.
import {defineConfig} from 'astro/config';
import {readdir, readFile, rename, rmdir, writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';

const base = process.env.SITE_BASE || '/';
const prefix = base.replace(/\/$/, '');

// After the build:
// - Old post URLs end in .html. Astro writes those pages as name.html/index.html; move each to name.html.
// - Under a base path (the preview), put the base in front of root-relative links written in Markdown.
const htmlUrls = {
  name: 'html-urls',
  hooks: {
    'astro:build:done': async ({dir}) => {
      const fix = async (d) => {
        for (const e of await readdir(d, {withFileTypes: true})) {
          const p = join(d, e.name);
          if (e.isDirectory() && e.name.endsWith('.html')) {
            await rename(join(p, 'index.html'), p + '.tmp');
            await rmdir(p);
            await rename(p + '.tmp', p);
          } else if (e.isDirectory()) await fix(p);
        }
      };
      const rebase = async (d) => {
        for (const e of await readdir(d, {withFileTypes: true})) {
          const p = join(d, e.name);
          if (e.isDirectory()) await rebase(p);
          else if (e.name.endsWith('.html')) {
            const html = await readFile(p, 'utf8');
            const out = html.replace(/href="(\/(?!\/)[^"]*)"/g, (m, h) => (h === prefix || h.startsWith(prefix + '/') ? m : `href="${prefix}${h}"`));
            if (out !== html) await writeFile(p, out);
          }
        }
      };
      const root = fileURLToPath(dir);
      await fix(root);
      if (prefix) await rebase(root);
    },
  },
};

export default defineConfig({
  site: 'https://ashutoshmittal.me',
  base,
  trailingSlash: 'ignore',
  build: {inlineStylesheets: 'always'},
  compressHTML: true,
  integrations: [htmlUrls],
  markdown: {
    // code blocks carry both colour sets; the stylesheet picks one for the current theme
    shikiConfig: {themes: {light: 'github-light', dark: 'github-dark-default'}, defaultColor: false},
  },
});
