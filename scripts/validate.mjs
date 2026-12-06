#!/usr/bin/env node
// Content validation CLI.
//   node scripts/validate.mjs                      structure, schemas, links, references, maturity
//   node scripts/validate.mjs --base origin/main   also check topic-id stability and status transitions against a git ref
//   node scripts/validate.mjs --actor automation   apply the stricter rules for AI-generated changes
//   node scripts/validate.mjs --paths-only <ref>   fail if the working tree differs from <ref> outside the automation allowlist
//   node scripts/validate.mjs --paths-staged       same check on the git index (used by CI after `git apply --cached`,
//                                                 before anything is written to the working tree); also rejects
//                                                 deletions, renames, symlinks, submodules and executable files
import { execFileSync } from 'node:child_process';
import YAML from 'yaml';
import { ROOT, loadAll, loadRegistry } from './lib/content.mjs';
import { validateDomains, validateTransitions, loadAnchorBaseline } from './lib/validate-core.mjs';

const args = process.argv.slice(2);
const opt = (name) => {
  const i = args.indexOf(name);
  return i === -1 ? null : args[i + 1];
};
const base = opt('--base');
const actor = opt('--actor') ?? 'human';
const pathsOnly = opt('--paths-only');
const pathsStaged = args.includes('--paths-staged');

// Paths an automated research run is allowed to change.
const AUTOMATION_ALLOWED = [/^domains\/[a-z0-9-]+\/(domain\.yaml|curriculum\.yaml|glossary\.yaml)$/, /^domains\/[a-z0-9-]+\/topics\/[a-z0-9-]+\/(notes|guide|lab|deep-dive)\.md$/, /^domains\/[a-z0-9-]+\/case-studies\/[a-z0-9-]+\.md$/, /^research\/reports\/[a-z0-9-]+\.md$/, /^research\/state\/[a-z0-9-]+\.json$/];

const git = (...a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });

let errors = [];
let warnings = [];

if (pathsStaged) {
  // Raw, NUL-separated, renames off: ":<oldmode> <newmode> <oldsha> <newsha> <status>\0<path>\0" per entry,
  // so a rename shows up as a delete plus an add and no path can hide behind quoting.
  const fields = git('diff', '--cached', '--raw', '-z', '--no-renames', '--no-abbrev', 'HEAD').split('\0').filter(Boolean);
  for (let i = 0; i + 1 < fields.length; i += 2) {
    const [, newMode, , , status] = fields[i].slice(1).split(' ');
    const file = fields[i + 1];
    if (!AUTOMATION_ALLOWED.some((re) => re.test(file))) errors.push(`${file}: automation is not allowed to change this path`);
    if (status !== 'A' && status !== 'M') errors.push(`${file}: automation may only add or modify files (status ${status})`);
    else if (newMode !== '100644') errors.push(`${file}: file mode ${newMode} is not allowed (regular non-executable files only)`);
  }
  console.log(`paths: ${fields.length / 2} staged file(s) checked against the automation allowlist`);
} else if (pathsOnly) {
  const changed = [...git('diff', '--name-only', '--no-renames', pathsOnly).split('\n'), ...git('ls-files', '--others', '--exclude-standard').split('\n')].filter(Boolean);
  for (const f of changed) if (!AUTOMATION_ALLOWED.some((re) => re.test(f))) errors.push(`${f}: automation is not allowed to change this path`);
  console.log(`paths: ${changed.length} changed file(s) checked against the automation allowlist`);
} else {
  let domains;
  try {
    domains = loadAll();
  } catch (e) {
    console.error(`FATAL: could not load content: ${e.message}`);
    process.exit(2);
  }
  ({ errors, warnings } = validateDomains(domains, { registry: loadRegistry(), anchorBaseline: loadAnchorBaseline() }));

  if (base) {
    const previous = new Map();
    for (const d of domains) {
      try {
        previous.set(d.id, YAML.parse(git('show', `${base}:domains/${d.id}/curriculum.yaml`)));
      } catch {
        // Domain did not exist at the base ref: nothing to compare.
      }
    }
    errors.push(...validateTransitions(domains, previous, { actor }).errors);
  }
  const topics = domains.reduce((n, d) => n + d.topics.length, 0);
  const docs = domains.reduce((n, d) => n + d.documents.length + d.caseStudies.length, 0);
  console.log(`validated ${domains.length} domain(s), ${topics} topic(s), ${docs} document(s)${base ? `, transitions vs ${base} (actor: ${actor})` : ''}`);
}

for (const w of warnings) console.log(`warn  ${w}`);
for (const e of errors) console.log(`ERROR ${e}`);
console.log(`${errors.length} error(s), ${warnings.length} warning(s)`);
process.exit(errors.length ? 1 : 0);
