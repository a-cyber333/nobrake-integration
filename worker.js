const types = { '/':'text/html', '/style.css':'text/css', '/app.js':'text/javascript' };
const headers = {
  'Cache-Control':'no-store',
  'X-Content-Type-Options':'nosniff',
  'Referrer-Policy':'same-origin',
  'Content-Security-Policy':"default-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; object-src 'none'; base-uri 'none'; form-action 'none'"
};
const json = (value, status=200) => Response.json(value, {status,headers});

async function getWorkspace(db) {
  const row=await db.prepare('SELECT revision, payload FROM workspace WHERE id = 1').first();
  return row ? {revision:row.revision,data:JSON.parse(row.payload)} : {revision:0,data:initialWorkspace()};
}

async function handleSave(request,db,url) {
  if (request.headers.get('Origin') !== url.origin || !request.headers.get('Content-Type')?.startsWith('application/json')) {
    return json({error:'Origin or content type rejected'},403);
  }
  let message;
  try {
    message=await request.json();
    if (!Number.isSafeInteger(message?.revision) || message.revision<0) throw new Error('Invalid request');
  } catch {
    return json({error:'Invalid request'},400);
  }
  const {revision}=message;
  const current=await getWorkspace(db);
  if (current.revision!==revision) return json({error:'Revision conflict'},409);
  const status=applyWorkspaceChange(current.data,message);
  if (status!==200) return json({error:'Workspace change rejected'},status);
  const payload=JSON.stringify(current.data);
  if (new TextEncoder().encode(payload).length>1_800_000) return json({error:'Workspace exceeds storage limit'},413);
  const query=revision===0
    ? db.prepare('INSERT INTO workspace (id, revision, payload) VALUES (1, 1, ?) ON CONFLICT(id) DO NOTHING').bind(payload)
    : db.prepare('UPDATE workspace SET revision = revision + 1, payload = ? WHERE id = 1 AND revision = ?').bind(payload,revision);
  const result=await query.run();
  if (result.meta.changes!==1) return json({error:'Revision conflict'},409);
  return json({revision:revision+1,data:current.data});
}

export default {
  async fetch(request,env) {
    const url=new URL(request.url);
    if (url.pathname==='/api/workspace') {
      try {
        if (request.method==='GET') return json(await getWorkspace(env.DB));
        if (request.method==='POST') return await handleSave(request,env.DB,url);
        return json({error:'Method not allowed'},405);
      } catch (error) {
        console.error('Workspace storage failed:',error.message);
        return json({error:'Storage unavailable'},503);
      }
    }
    if ((request.method==='GET' || request.method==='HEAD') && Object.hasOwn(types,url.pathname)) {
      return new Response(request.method==='HEAD' ? null : assets[url.pathname],{headers:{...headers,'Content-Type':types[url.pathname]+'; charset=utf-8'}});
    }
    return new Response('Not found',{status:404,headers});
  }
};
