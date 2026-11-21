import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';

const files=['firebase-app.js','firebase-access.js','firestore.rules','firestore.indexes.json','firebase.json'];
const hash=createHash('sha256');
for (const file of files) {
  const source=await readFile(new URL('../'+file,import.meta.url),'utf8');
  hash.update(file+'\0'+source.replaceAll('\r\n','\n')+'\0');
}
const actual=hash.digest('hex');
if (process.argv.includes('--verify')) {
  if (actual!==process.env.NOBRAKE_ACCESS_SHA256) {
    console.error('::error::Access configuration has changed or has not been approved. Review it before updating NOBRAKE_ACCESS_SHA256.');
    process.exitCode=1;
  }
} else {
  console.log(actual);
}
