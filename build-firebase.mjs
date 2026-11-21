import { mkdir, readFile, writeFile, copyFile } from 'node:fs/promises';

const output = new URL('./dist/firebase/', import.meta.url);
await mkdir(output, { recursive: true });
const html = await readFile(new URL('./index.html', import.meta.url), 'utf8');
await writeFile(new URL('index.html', output), html.replace('src="/app.js"', 'src="/firebase-app.js"'));
const assets = ['app.js', 'style.css', 'firebase-app.js', 'firebase-access.js', 'firebase-workspace.js', 'workspace-data.js'];
await Promise.all(assets.map(file => copyFile(new URL(file, import.meta.url), new URL(file, output))));
