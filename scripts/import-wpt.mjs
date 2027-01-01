// Imports Web Platform Tests pass rates per area from warpdom's published WPT
// summary (a markdown file with one table per engine) into data/wpt.json.
//
//   node scripts/import-wpt.mjs <path to summary.md>
//
// The source run is described below; update SOURCE when importing a new run.

import { readFileSync, writeFileSync } from 'node:fs';

const SOURCE = {
  description:
    "Web Platform Tests run by warpdom's WPT workflow (wpt.yml) on GitHub-hosted runners at the newest WPT commit: the 18 areas a test DOM is expected to cover (22 jobs, encoding split in six), merged with the workflow's own merge and summary scripts.",
  repository: 'https://github.com/sonukapoor/warpdom',
  file: 'docs/research/data/wpt/ci-2026-12-30-cc20df6/summary.md',
  githubRun: '52779080514',
  wptCommit: '70b4854e7f37705a169be05bd59b816d4fc5aeaa',
  wptCommitUrl: 'https://github.com/web-platform-tests/wpt/tree/70b4854e7f37705a169be05bd59b816d4fc5aeaa',
  date: '2026-12-30',
  areas: [
    'dom',
    'domparsing',
    'html/dom',
    'css/cssom',
    'css/cssom-view',
    'html/semantics/forms',
    'html/semantics/interactive-elements',
    'url',
    'encoding',
    'encoding/streams',
    'FileAPI',
    'WebCryptoAPI',
    'hr-time',
    'user-timing',
    'resize-observer',
    'intersection-observer',
    'web-animations/interfaces',
    'xhr',
  ],
  node: 'v22.23.3',
  caveat:
    "warpdom ran from its main branch (commit cc20df6, 53 commits after the 0.3.0 release the other pages probe) with the jsdom option set to 31.3.0, as on the other pages; warpdom treats that as 31.0.1, the newest jsdom it models. It was worked on against the first four areas (dom, domparsing, html/dom and css/cssom), so those are not an independent check of it. Neither engine implements WebCrypto's subtle, the resize and intersection observers or Web Animations (warpdom has the observers and Web Animations only behind an option the runner does not set), which keeps both totals low. Most xhr tests need WPT's server, which the runner does not have. happy-dom and linkedom are not measured: the runner supports only warpdom and jsdom.",
  notes:
    'Subtests that the runner cannot run outside a browser (testdriver, tentative tests) are skipped for every engine alike. "Pass rate" is passed subtests / subtests; "score" averages the per-file pass fraction, so large files weigh less. Subtest counts can differ between engines when a test file stops early in one of them: the Subtests column is warpdom\'s, and each engine\'s rate is over its own count (jsdom stops early in several WebCryptoAPI files, so it has 181,408 subtests in total to warpdom\'s 192,060).',
};

// In the site's engine order (src/order.mjs).
const ENGINES = {
  warpdom: {
    version: 'commit cc20df6 (main, 2026-12-30, after the 0.3.0 release), run with jsdom: 31.3.0',
    measured: true,
  },
  'happy-dom': { version: null, measured: false },
  jsdom: { version: '31.3.0', measured: true },
  linkedom: { version: null, measured: false },
};

export function parseSummary(md) {
  const out = {};
  let engine = null;
  for (const line of md.split('\n')) {
    const h = line.match(/^## (\S+)\s*$/);
    if (h) {
      engine = h[1] in ENGINES ? h[1] : null;
      continue;
    }
    if (!engine || !line.startsWith('|') || line.includes('---') || line.includes('Directory')) continue;
    const cells = line
      .split('|')
      .slice(1, -1)
      .map((c) => c.trim().replace(/\*\*/g, ''));
    const [area, files, , allPass, subtests, passed] = cells.map((c, i) => (i === 0 ? c : Number(c)));
    if (!subtests) continue;
    (out[engine] ??= []).push({
      area: area === 'Total' ? 'total' : area.replace(/\/$/, ''),
      files,
      filesAllPass: allPass,
      subtests,
      passed,
    });
  }
  return out;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const tables = parseSummary(readFileSync(process.argv[2], 'utf8'));
  const engines = Object.fromEntries(
    Object.entries(ENGINES).map(([name, meta]) => [
      name,
      meta.measured ? { ...meta, areas: tables[name] } : { ...meta, areas: null, note: 'not measured' },
    ]),
  );
  const data = { license: 'CC BY 4.0', source: SOURCE, engines };
  writeFileSync(new URL('../data/wpt.json', import.meta.url), JSON.stringify(data, null, 2) + '\n');
  console.log('wrote data/wpt.json');
}
