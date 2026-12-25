// Puts each build into a file for the stores. The same source gives the same file.
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { zipSync } from 'fflate';

const dist = fileURLToPath(new URL('../dist/', import.meta.url));
const { version } = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));

for (const browser of ['chrome', 'firefox']) {
  const root = join(dist, browser);
  const entries = await readdir(root, { recursive: true, withFileTypes: true });
  const paths = entries
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name))
    .sort();
  const files = {};
  for (const path of paths) {
    files[relative(root, path).split(sep).join('/')] = await readFile(path);
  }
  const name = `rojan-${version}-${browser}.zip`;
  const content = zipSync(files, { level: 9, mtime: new Date(2020, 0, 1) });
  await writeFile(join(dist, name), content);
  console.log(`${name}: ${paths.length} files, ${Math.round(content.length / 1024)} kB`);
}
