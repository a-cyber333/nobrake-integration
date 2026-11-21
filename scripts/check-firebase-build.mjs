import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const output=new URL('../dist/firebase/',import.meta.url);
const html=await readFile(new URL('index.html',output),'utf8');
assert.match(html,/<script type="module" src="\/firebase-app\.js"/);
assert.ok((await readFile(new URL('style.css',output),'utf8')).length);
const modules=(await readdir(output)).filter(file=>file.endsWith('.js'));
for (const module of modules) {
  const result=spawnSync(process.execPath,['--check',fileURLToPath(new URL(module,output))],{stdio:'inherit',cwd:output});
  if (result.status!==0) process.exit(result.status || 1);
}

const { readWorkspace,applyChange }=await import(new URL('firebase-workspace.js',output));
const missing={exists:()=>false};
const electronics=readWorkspace(missing,'electronics');
const mechanical=readWorkspace(missing,'mechanical');
assert.equal(Object.keys(electronics.data.parts).length,5);
assert.deepEqual(Object.keys(mechanical.data.parts),[]);
const added=applyChange(mechanical,{kind:'addPart',id:'',revision:0,values:{title:'현가장치'}});
assert.equal(added.status,200);
const snapshot={exists:()=>true,data:()=>added.document};
const reloaded=readWorkspace(snapshot,'mechanical');
assert.equal(Object.values(reloaded.data.parts)[0].name,'현가장치');
assert.equal(applyChange(reloaded,{kind:'addPart',id:'',revision:0,values:{title:'중복 제출'}}).status,409);

electronics.data.log.push({id:'team-meeting',part:'all'},{id:'vcu-meeting',part:'vcu'});
const removed=applyChange(electronics,{kind:'part',id:'vcu',operation:'delete',revision:0});
assert.equal(removed.status,200);
const afterDelete=readWorkspace({exists:()=>true,data:()=>removed.document},'electronics');
assert.equal(Object.hasOwn(afterDelete.data.parts,'vcu'),false);
assert.equal(Object.keys(afterDelete.data.parts).length,4);
assert.equal(afterDelete.data.checks.length,12);
assert.deepEqual(afterDelete.data.log.map(item=>item.id),['team-meeting']);
assert.equal(applyChange(afterDelete,{kind:'part',id:'bmic',operation:'delete',revision:0}).status,409);
console.log('Firebase build and workspace smoke check passed.');
