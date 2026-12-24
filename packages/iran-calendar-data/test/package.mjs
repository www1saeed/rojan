// Installs the packed package in an empty folder and uses it like a stranger would: without the
// workspace, from JavaScript and from TypeScript.
import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const tsc = createRequire(import.meta.url).resolve('typescript/bin/tsc');
const folder = mkdtempSync(join(tmpdir(), 'iran-calendar-data-'));
const run = (command, cwd = folder) =>
  execSync(command, { cwd, stdio: ['ignore', 'pipe', 'inherit'] });

try {
  run(`pnpm pack --pack-destination "${folder}"`, root);
  const archive = readdirSync(folder).find((name) => name.endsWith('.tgz'));
  writeFileSync(join(folder, 'package.json'), '{ "private": true, "type": "module" }');
  run(`npm install --offline --no-audit --no-fund "./${archive}"`);

  const installed = join(folder, 'node_modules', 'iran-calendar-data');
  const files = readdirSync(installed, { recursive: true }).map((name) =>
    name.replaceAll('\\', '/'),
  );
  for (const name of ['LICENSE', 'README.md', 'THIRD_PARTY_NOTICES.txt', 'dist/index.d.ts']) {
    assert(files.includes(name), `${name} is missing`);
  }
  assert(!files.some((name) => /^(src|test)\b/.test(name)), 'sources must not be published');
  assert.deepEqual(
    readdirSync(join(folder, 'node_modules')).filter((n) => !n.startsWith('.')),
    ['iran-calendar-data'],
  );
  for (const name of files.filter((file) => /^dist\/.*\.(js|ts)$/.test(file))) {
    assert(!/from\s*["']@rojan\//.test(readFileSync(join(installed, name), 'utf8')), name);
  }

  // The example of the README, so that it cannot go stale.
  const example = /```ts\n([\s\S]*?)```/.exec(
    readFileSync(join(installed, 'README.md'), 'utf8'),
  )[1];
  const checks = `
const same = (actual: unknown, expected: unknown): void => {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) throw new Error(JSON.stringify(actual));
};
same(engine.convert(nowruz, 'gregorian'), { calendar: 'gregorian', year: 2027, month: 3, day: 21 });
same(events.on(day)[0]?.event.isHoliday, true);
same(holidays.length > 20, true);
`;
  writeFileSync(join(folder, 'example.ts'), example + checks);
  run(`node "${tsc}" --strict --target es2022 --module nodenext --lib es2022,dom example.ts`);
  run('node example.js');
  console.log(`The package works (${files.length} files)`);
} finally {
  rmSync(folder, { recursive: true, force: true });
}
