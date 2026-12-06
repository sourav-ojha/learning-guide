import { defineCollection } from 'astro:content';
import { DOMAINS_DIR, loadAll } from '../../scripts/lib/content.mjs';
import sanitizeHtml from 'sanitize-html';
import { preprocess, callouts, SANITIZE_OPTIONS } from './lib/markdown.mjs';

// One collection holds every rendered document. Entry ids:
//   <domain>/<topic>/<notes|guide|deep-dive>      <domain>/case/<slug>
// Metadata is validated by `npm run validate` (JSON Schema), not here, so there is one source of truth.
const docs = defineCollection({
  loader: {
    name: 'learning-guide-docs',
    async load({ store, renderMarkdown, watcher, config, logger }) {
      const sync = async () => {
        store.clear();
        for (const d of loadAll()) {
          for (const doc of [...d.documents, ...d.caseStudies]) {
            if (!doc.data) {
              logger.warn(`${doc.file}: no frontmatter, skipped`);
              continue;
            }
            const id = doc.type === 'case-study' ? `${d.id}/case/${doc.slug}` : `${d.id}/${doc.topicDir}/${doc.type}`;
            const source = preprocess(doc.body, { domain: d.id, references: doc.data.references ?? [], base: config.base });
            const rendered = await renderMarkdown(source);
            rendered.html = callouts(sanitizeHtml(rendered.html, SANITIZE_OPTIONS));
            store.set({ id, data: { ...doc.data, file: doc.file }, body: doc.body, rendered });
          }
        }
      };
      await sync();
      if (watcher) {
        watcher.add(DOMAINS_DIR);
        const onChange = (file) => {
          if (file.startsWith(DOMAINS_DIR)) sync().catch((e) => logger.error(String(e)));
        };
        watcher.on('change', onChange);
        watcher.on('add', onChange);
        watcher.on('unlink', onChange);
      }
    },
  },
});

export const collections = { docs };
