#!/usr/bin/env node
/**
 * Weekly freshness check for the curated scheme dataset.
 * Reads official portal URLs directly from src/data/schemes.ts, probes them,
 * and prints a Markdown report. It never mutates the source data.
 */
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = await readFile(path.join(root, 'src', 'data', 'schemes.ts'), 'utf8');

const urls = [...new Set([...source.matchAll(/https:\/\/[\w.-]+\.gov\.in\/?[\w./-]*/g)].map((m) => m[0]))];

const timeoutMs = 12_000;
const results = [];

for (const url of urls) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      method: 'GET',
      redirect: 'follow',
      signal: controller.signal,
      headers: { 'user-agent': 'RightScholar-FreshnessBot/1.0 (+academic prototype)' },
    });
    results.push({ url, status: response.status, ok: response.ok });
  } catch (error) {
    results.push({
      url,
      status: 0,
      ok: false,
      reason: error instanceof Error ? error.name === 'AbortError' ? 'timeout' : error.message : 'unknown',
    });
  } finally {
    clearTimeout(timer);
  }
}

console.log(`# RightScholar freshness report — ${new Date().toISOString().slice(0, 10)}`);
console.log('');
console.log('| Official portal | Status |');
console.log('| --- | --- |');
for (const result of results) {
  const label = result.ok ? `${result.status} OK` : `${result.status || '—'} CHECK (${result.reason ?? 'unreachable'})`;
  console.log(`| ${result.url} | ${label} |`);
}
console.log('');
console.log(`${results.filter((r) => r.ok).length}/${results.length} endpoints reachable.`);
console.log('Deadline statuses are derived deterministically in src/engine/matcher.ts from the curated dates.');
