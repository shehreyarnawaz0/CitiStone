const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const rootDir = path.resolve(__dirname, '..');
const asarPath = path.join(rootDir, 'release', 'win-unpacked', 'resources', 'app.asar');
const stagingDir = path.join(rootDir, 'build-staging');

console.log('--- Updating app.asar directly ---');

// 1. Clean previous staging
if (fs.existsSync(stagingDir)) {
  fs.rmSync(stagingDir, { recursive: true, force: true });
}

// 2. Extract current app.asar
console.log('Extracting current asar to staging...');
execSync(`npx asar extract "${asarPath}" "${stagingDir}"`, { stdio: 'inherit', cwd: rootDir });

// 3. Copy new dist into staging
console.log('Copying newly built dist into staging...');
const distSrc = path.join(rootDir, 'dist');
const distDest = path.join(stagingDir, 'dist');
fs.cpSync(distSrc, distDest, { recursive: true, force: true });

// 4. Copy electron folder into staging
console.log('Copying electron into staging...');
const electronSrc = path.join(rootDir, 'electron');
const electronDest = path.join(stagingDir, 'electron');
fs.cpSync(electronSrc, electronDest, { recursive: true, force: true });

// 5. Copy assets folder if changed
if (fs.existsSync(path.join(rootDir, 'assets'))) {
  fs.cpSync(path.join(rootDir, 'assets'), path.join(stagingDir, 'assets'), { recursive: true, force: true });
}

// 6. Copy package.json
fs.copyFileSync(path.join(rootDir, 'package.json'), path.join(stagingDir, 'package.json'));

// 6b. Copy electron-updater and dependencies into staging node_modules
const updaterDeps = [
  'electron-updater',
  'fs-extra',
  'graceful-fs',
  'jsonfile',
  'universalify',
  'js-yaml',
  'argparse',
  'lazy-val',
  'lodash.escaperegexp',
  'lodash.isequal',
  'semver',
  'tiny-typed-emitter',
  'builder-util-runtime',
  'debug',
  'ms',
  'sax'
];

const stagingNodeModules = path.join(stagingDir, 'node_modules');
if (!fs.existsSync(stagingNodeModules)) {
  fs.mkdirSync(stagingNodeModules, { recursive: true });
}

for (const dep of updaterDeps) {
  const src = path.join(rootDir, 'node_modules', dep);
  const dest = path.join(stagingNodeModules, dep);
  if (fs.existsSync(src)) {
    fs.cpSync(src, dest, { recursive: true, force: true });
  }
}
console.log('Copied electron-updater and all dependencies into staging node_modules.');

// 7. Repack asar
console.log('Packing staging back into app.asar...');
execSync(`npx asar pack "${stagingDir}" "${asarPath}"`, { stdio: 'inherit', cwd: rootDir });

// 8. Clean staging
fs.rmSync(stagingDir, { recursive: true, force: true });

console.log('✅ app.asar successfully updated with latest build!');

