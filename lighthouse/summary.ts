import { existsSync, readFileSync } from 'node:fs';
import { paths } from './config.js';
import { median } from './median.js';

// Prints the scores as a Markdown table, for the summary of the CI job.

interface Run {
  url: string;
  summary: Record<string, number>;
}

const categories = ['performance', 'accessibility', 'best-practices', 'seo'];

function printRow(cells: (string | number)[]) {
  console.log(`| ${cells.join(' | ')} |`);
}

printRow(['profile', 'view', ...categories]);
printRow(['---', '---', ...categories.map(() => '---')]);

for (const profile of ['desktop', 'mobile']) {
  const manifest = `lighthouse-report/${profile}/manifest.json`;
  // If desktop does not reach its scores, mobile is not measured.
  if (!existsSync(manifest)) continue;
  const runs = JSON.parse(readFileSync(manifest, 'utf8')) as Run[];

  for (const path of paths) {
    const runsOfView = runs.filter(({ url }) => new URL(url).pathname === path);
    const scores = categories.map((category) =>
      median(runsOfView.map(({ summary }) => summary[category] ?? 0)),
    );
    printRow([
      profile,
      path,
      ...scores.map((score) => Math.round(score * 100)),
    ]);
  }
}
