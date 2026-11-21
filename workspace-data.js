const partChecks = {
  vcu: '차량 제어 입력·출력과 안전 상태 전이 확인',
  bmic: '셀 전압·온도 측정값과 이상 신호 확인',
  bspd: '브레이크·구동 입력 및 차단 동작 확인',
  display: '차량 계기값과 경고 표시 확인',
  speaker: '활성 조건 및 음향 출력 확인'
};
const partKeys = Object.keys(partChecks);
const unknown = '미확인';
const statuses = {
  part: [unknown,'대기','진행 중','검증 중','완료','보류'],
  issues: [unknown,'등록','진행 중','검증 대기','해결','보류'],
  checks: [unknown,'통과','미통과','해당 없음'],
  tests: [unknown,'통과','실패','보류']
};
const choices = {
  vehicle: [unknown,'미적용','적용 예정','적용 완료','보류'],
  category: [unknown,'배선','통신','제어','설계','가공','조립','간섭','기타'],
  priority: [unknown,'긴급','높음','보통','낮음']
};
const fields = {
  addPart: ['title'],
  part: ['status','owner','vehicle','due','decision','next','notes'],
  issues: ['title','part','category','priority','status','owner','due','description','decision','next','resolution'],
  checks: ['title','part','category','status','owner','date','notes','next'],
  tests: ['title','part','date','status','owner','setup','criteria','notes','next'],
  log: ['title','part','date','owner','before','after','decision','next']
};
function initialWorkspace(team='electronics') {
  const checks = [];
  const parts = {};
  for (const key of team==='mechanical' ? [] : partKeys) {
    parts[key] = {status:unknown,vehicle:unknown};
    const templates = [
      ['배선','전원·접지·커넥터 및 핀맵 확인'],
      ['통신','차량 통신 인터페이스와 데이터 확인'],
      ['제어',partChecks[key]]
    ];
    templates.forEach(([category,title],index)=>{
      checks.push({id:`${key}-template-${index}`,part:key,category,title,status:unknown});
    });
  }
  return {parts,issues:[],checks,tests:[],log:[]};
}

function validate(kind,raw) {
  if (!raw || typeof raw!=='object' || Array.isArray(raw)) throw new Error('Invalid record');
  const record={};
  for (const name of fields[kind]) {
    const value=raw[name] ?? '';
    if (typeof value!=='string' || value.length>2000) throw new Error('Invalid field');
    record[name]=value.trim();
    const accepted = name==='status' ? statuses[kind] : choices[name];
    if (accepted && !accepted.includes(record[name])) throw new Error('Invalid option');
    if (['date','due'].includes(name) && record[name] && !/^\d{4}-\d{2}-\d{2}$/.test(record[name])) throw new Error('Invalid date');
  }
  if (kind!=='part' && (!record.title || record.title.length>150)) throw new Error('Invalid title');
  if (record.owner?.length>150) throw new Error('Invalid owner');
  return record;
}

function applyWorkspaceChange(data,change) {
  const {kind,id}=change;
  if (!Object.hasOwn(fields,kind) || typeof id!=='string') return 400;
  if (change.operation==='delete') {
    if (!id) return 400;
    if (kind==='part') {
      if (!Object.hasOwn(data.parts,id)) return 404;
      for (const relatedKind of ['issues','checks','tests','log']) {
        data[relatedKind]=data[relatedKind].filter(record=>record.part!==id);
      }
      delete data.parts[id];
      return 200;
    }
    if (!Array.isArray(data[kind])) return 400;
    const index=data[kind].findIndex(item=>item.id===id);
    if (index<0) return 404;
    data[kind].splice(index,1);
    return 200;
  }
  if (change.operation!==undefined) return 400;
  let record;
  try {
    record=validate(kind,change.values);
  } catch {
    return 400;
  }
  return updateWorkspace(data,kind,id,record);
}

function updateWorkspace(data,kind,id,record) {
  if (kind==='addPart') {
    const name=record.title.toLocaleLowerCase('ko');
    if (Object.entries(data.parts).some(([key,part])=>(part.name || defaultPartNames[key])?.toLocaleLowerCase('ko')===name)) return 422;
    data.parts[crypto.randomUUID()]={name:record.title,status:unknown,vehicle:unknown};
    return 200;
  }
  if (kind==='part') {
    if (!Object.hasOwn(data.parts,id)) return 404;
    data.parts[id]={...data.parts[id],...record};
    return 200;
  }
  if (!Object.hasOwn(data.parts,record.part) && !(kind==='log' && record.part==='all')) return 400;
  if (!id) {
    data[kind].push({...record,id:crypto.randomUUID(),created:new Date().toISOString()});
    return 200;
  }
  const index=data[kind].findIndex(item=>item.id===id);
  if (index<0) return 404;
  const old=data[kind][index];
  const {history=[],...previous}=old;
  const next={...previous,...record};
  if (['checks','tests'].includes(kind)) {
    const changed=fields[kind].some(key=>(previous[key] || '')!==(next[key] || ''));
    next.history=changed ? [...history,{at:new Date().toISOString(),previous}] : history;
  }
  data[kind][index]=next;
  return 200;
}

const defaultPartNames={vcu:'VCU',bmic:'BMIC',bspd:'BSPD',display:'디스플레이',speaker:'가상스피커'};
export { initialWorkspace, applyWorkspaceChange };
