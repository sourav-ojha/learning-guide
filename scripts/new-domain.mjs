#!/usr/bin/env node
// Scaffold a new domain: node scripts/new-domain.mjs <id> "<Title>"
// Creates domains/<id>/ with an empty curriculum and registers it (research off until you enable it).
import fs from 'node:fs';
import path from 'node:path';
import { DOMAINS_DIR } from './lib/content.mjs';

const [id, title] = process.argv.slice(2);
if (!id || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id) || !title) {
  console.error('usage: node scripts/new-domain.mjs <kebab-case-id> "<Title>"');
  process.exit(2);
}
const dir = path.join(DOMAINS_DIR, id);
if (fs.existsSync(dir)) {
  console.error(`domains/${id} already exists`);
  process.exit(1);
}
fs.mkdirSync(path.join(dir, 'topics'), { recursive: true });
fs.mkdirSync(path.join(dir, 'case-studies'), { recursive: true });
fs.writeFileSync(path.join(dir, 'topics', '.gitkeep'), '');
fs.writeFileSync(path.join(dir, 'case-studies', '.gitkeep'), '');
fs.writeFileSync(
  path.join(dir, 'domain.yaml'),
  `id: ${id}\ntitle: ${JSON.stringify(title)}\ndescription: TODO describe the scope of this domain in one or two sentences.\nrationale: TODO why this domain, and why now.\ntracks:\n  - id: foundations\n    title: Foundations\n    description: TODO\n`,
);
fs.writeFileSync(path.join(dir, 'curriculum.yaml'), '# List order is the recommended learning order. See docs/content-spec.md.\ntopics: []\n');
fs.writeFileSync(path.join(dir, 'glossary.yaml'), 'terms: []\n');
const registry = path.join(DOMAINS_DIR, 'registry.yaml');
fs.appendFileSync(registry, `  - id: ${id}\n    research: false\n`);
console.log(`created domains/${id}/ and registered it. Next: docs/adding-a-domain.md`);
