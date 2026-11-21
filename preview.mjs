import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { DatabaseSync } from 'node:sqlite';
import worker from './dist/server/index.js';

const db = new DatabaseSync(':memory:');
db.exec(await readFile(new URL('drizzle/0000_workspace.sql',import.meta.url),'utf8'));
const env = { DB: { prepare(sql) {
  const statement=db.prepare(sql);
  const bind=(...params)=>({
    first:()=>statement.get(...params),
    run:()=>({meta:statement.run(...params)})
  });
  return {...bind(),bind};
} } };
const port=Number(process.argv[2] || 4178);
createServer(async (request,response)=>{
  const method=request.method;
  const body=[];
  for await (const chunk of request) body.push(chunk);
  const result=await worker.fetch(new Request(`http://127.0.0.1:${port}${request.url}`,{
    method,headers:request.headers,body:['GET','HEAD'].includes(method)?undefined:Buffer.concat(body)
  }),env);
  response.writeHead(result.status,Object.fromEntries(result.headers));
  response.end(Buffer.from(await result.arrayBuffer()));
}).listen(port,'127.0.0.1',()=>console.log(`Local http://127.0.0.1:${port}`));
