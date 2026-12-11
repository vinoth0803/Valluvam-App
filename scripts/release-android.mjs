/**
 * npm run android:release -> signed Android App Bundle for the Play Console.
 * Needs the Android SDK, a JDK and android/keystore.properties (see README).
 */
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

function fail(message) {
  console.error(`android:release: ${message}`);
  process.exit(1);
}

function run(command, cwd = '.') {
  console.log(`\n> ${command}`);
  const { status } = spawnSync(command, { cwd, stdio: 'inherit', shell: true });
  if (status !== 0) fail(`"${command}" failed`);
}

const config = 'android/keystore.properties';
if (!existsSync(config)) fail(`${config} is missing. Copy ${config}.example and fill it in.`);

const values = Object.fromEntries(
  readFileSync(config, 'utf8')
    .split(/\r?\n/)
    .filter((line) => line.includes('=') && !line.startsWith('#'))
    .map((line) => [line.slice(0, line.indexOf('=')).trim(), line.slice(line.indexOf('=') + 1).trim()]),
);
for (const key of ['storeFile', 'storePassword', 'keyAlias', 'keyPassword']) {
  if (!values[key]) fail(`"${key}" is empty in ${config}`);
}
if (!existsSync(resolve('android', values.storeFile))) fail(`keystore not found: android/${values.storeFile}`);

run('npm run build');
run('npx cap sync android');
run(process.platform === 'win32' ? 'gradlew.bat bundleRelease' : './gradlew bundleRelease', 'android');
console.log('\nSigned bundle: android/app/build/outputs/bundle/release/app-release.aab');
