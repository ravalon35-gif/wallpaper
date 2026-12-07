const fs = require('fs');
const path = require('path');
const esbuild = require('esbuild');

const root = path.join(__dirname, '..');
const output = path.join(root, 'dist');

fs.rmSync(output, { recursive: true, force: true });

for (const directory of ['templates', 'styles', 'scripts', 'assets']) {
  const source = path.join(root, directory);
  if (fs.existsSync(source)) {
    fs.cpSync(source, path.join(output, directory), { recursive: true });
  }
}

fs.rmSync(path.join(output, 'scripts', 'build.js'), { force: true });

esbuild.buildSync({
  entryPoints: [path.join(root, 'scripts', 'upload.js')],
  outfile: path.join(output, 'scripts', 'upload.js'),
  bundle: true,
  format: 'esm',
  platform: 'browser',
  target: ['es2020']
});
