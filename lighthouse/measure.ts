import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { paths } from './config.js';
import { median } from './median.js';

// Measures a deployed site as a mobile and prints the medians as a Markdown table, to compare two
// versions of the app: npm run measure -- https://example.com

interface Report {
  requestedUrl: string;
  categories: { performance: { score: number } };
  audits: Record<string, { numericValue: number }> & {
    'network-requests': {
      details: { items: { resourceType?: string; transferSize: number }[] };
    };
  };
}

const [origin] = process.argv.slice(2);
if (!origin) throw new Error('Usage: npm run measure -- https://example.com');

const reportsFolder = '.lighthouseci';

/** What each column shows of a report, and its unit. */
const columns: [name: string, unit: string, (report: Report) => number][] = [
  ['score', '', ({ categories }) => categories.performance.score * 100],
  ['FCP', ' ms', audit('first-contentful-paint')],
  ['LCP', ' ms', audit('largest-contentful-paint')],
  ['TBT', ' ms', audit('total-blocking-time')],
  ['JavaScript', ' kB', kilobytes((type) => type === 'Script')],
  ['total', ' kB', kilobytes(() => true)],
];

function audit(id: string) {
  return ({ audits }: Report) => audits[id]?.numericValue ?? NaN;
}

function kilobytes(counts: (type: string | undefined) => boolean) {
  return ({ audits }: Report) =>
    audits['network-requests'].details.items
      .filter(({ resourceType }) => counts(resourceType))
      .reduce((total, { transferSize }) => total + transferSize / 1000, 0);
}

function printRow(cells: string[]) {
  console.log(`| ${cells.join(' | ')} |`);
}

// It deletes the reports of the previous time before it starts.
execFileSync(
  process.execPath,
  [
    'node_modules/@lhci/cli/src/cli.js',
    'collect',
    '--config=lighthouse/deployed.js',
  ],
  {
    env: { ...process.env, MEASURED_ORIGIN: origin },
    // Its progress goes to stderr, so that only the table goes to stdout.
    stdio: ['ignore', process.stderr, process.stderr],
  },
);

const reports = readdirSync(reportsFolder)
  .filter((file) => /^lhr-.*\.json$/.test(file))
  .map((file) => readFileSync(`${reportsFolder}/${file}`, 'utf8'))
  .map((json) => JSON.parse(json) as Report);

printRow(['view', ...columns.map(([name]) => name)]);
printRow(['---', ...columns.map(() => '---')]);

for (const path of paths) {
  const runs = reports.filter(
    ({ requestedUrl }) => new URL(requestedUrl).pathname === path,
  );
  printRow([
    path,
    ...columns.map(
      ([, unit, read]) =>
        `${String(Math.round(median(runs.map((run) => read(run)))))}${unit}`,
    ),
  ]);
}
