// Runs the Gradle wrapper on every system, and finds the Android SDK in its usual place.
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const windows = process.platform === 'win32';
const sdk = [
  process.env.ANDROID_HOME,
  process.env.LOCALAPPDATA && join(process.env.LOCALAPPDATA, 'Android', 'Sdk'),
  join(homedir(), 'Library', 'Android', 'sdk'),
  join(homedir(), 'Android', 'Sdk'),
].find((folder) => folder && existsSync(folder));
if (!sdk) throw new Error('Android SDK not found; set ANDROID_HOME');

const { status } = spawnSync(windows ? '.\\gradlew.bat' : './gradlew', process.argv.slice(2), {
  cwd: fileURLToPath(new URL('../android', import.meta.url)),
  env: { ...process.env, ANDROID_HOME: sdk },
  shell: windows,
  stdio: 'inherit',
});
process.exit(status ?? 1);
