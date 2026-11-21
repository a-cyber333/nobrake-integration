import { readFile, mkdir, writeFile, copyFile } from 'node:fs/promises';

const root = new URL('./', import.meta.url);
const read = (file) => readFile(new URL(file, root), 'utf8');
const files = await Promise.all(['index.html', 'style.css', 'app.js', 'worker.js', 'workspace-data.js'].map(read));
const assets = { '/': files[0], '/style.css': files[1], '/app.js': files[2] };
for (const path of ['dist/server/', 'dist/.openai/']) {
  await mkdir(new URL(path, root), { recursive: true });
}
const workspace = files[4].replace(/^export \{[^\n]+\};$/m, '');
await writeFile(new URL('dist/server/index.js', root), `const assets = ${JSON.stringify(assets)};\n${workspace}\n${files[3]}`);
try {
  await copyFile(new URL('.openai/hosting.json', root), new URL('dist/.openai/hosting.json', root));
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
}
