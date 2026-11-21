const $ = (selector) => document.querySelector(selector);
const main = $('#main');
const dialog = $('#editor');
const unknown = '미확인';
const icons = {
  bolt:'M13 2 4 14h7l-1 8 10-12h-7l1-8Z',
  home:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  parts:'m12 3 9 5-9 5-9-5 9-5ZM3 12l9 5 9-5M3 16l9 5 9-5',
  issue:'M10 4 2 18a1 1 0 0 0 1 2h18a1 1 0 0 0 1-2L14 4a2 2 0 0 0-4 0Zm2 5v4m0 3h.01',
  users:'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m20 0v-2a4 4 0 0 0-3-4M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0Zm4-4a4 4 0 0 1 0 8',
  check:'M9 5H5v16h14V5h-4m-6-2h6v4H9zM8 14l3 3 5-6',
  flask:'M9 3h6m-5 0v7L4 19a1 1 0 0 0 1 2h14a1 1 0 0 0 1-2l-6-9V3M7 15h10',
  log:'M5 3h10l4 4v14H5zm10 0v5h4M8 12h8m-8 4h8',
  cpu:'M6 6h12v12H6zm3 3h6v6H9zM9 3v3m6-3v3M9 18v3m6-3v3M3 9h3m-3 6h3m12-6h3m-3 6h3',
  battery:'M2 7h17v10H2zm19 3v4M6 12h5m-2.5-2.5v5m5.5-2.5h2',
  shield:'M12 22s7-3 7-10V5l-7-3-7 3v7c0 7 7 10 7 10Zm-3-10 2 2 4-4',
  screen:'M3 4h18v13H3zm5 17h8m-4-4v4',
  speaker:'M3 9v6h4l5 4V5L7 9H3Zm12 0a4 4 0 0 1 0 6m3-9a8 8 0 0 1 0 12',
  car:'m3 13 2-6h14l2 6v6h-3v-2H6v2H3v-6Zm0 0h18M7 15h1m8 0h1',
  plus:'M12 5v14M5 12h14', chevron:'m9 18 6-6-6-6', edit:'m4 16-1 5 5-1L20 8l-4-4L4 16Zm10-10 4 4', close:'m6 6 12 12M6 18 18 6'
};
const icon = (name) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${icons[name]}"/></svg>`;
const parts = {
  vcu:{name:'VCU',icon:'cpu',tone:'#6244cf',bg:'#efebff',check:'차량 제어 입력·출력과 안전 상태 전이 확인'},
  bmic:{name:'BMIC',icon:'battery',tone:'#168264',bg:'#e4f7ef',check:'셀 전압·온도 측정값과 이상 신호 확인'},
  bspd:{name:'BSPD',icon:'shield',tone:'#bb6922',bg:'#fff1e3',check:'브레이크·구동 입력 및 차단 동작 확인'},
  display:{name:'디스플레이',icon:'screen',tone:'#3468ca',bg:'#eaf1ff',check:'차량 계기값과 경고 표시 확인'},
  speaker:{name:'가상스피커',icon:'speaker',tone:'#b44082',bg:'#fceaf5',check:'활성 조건 및 음향 출력 확인'}
};
const mechanical = globalThis.noBrakeTeam === 'mechanical';
const teamLabel = mechanical ? '기계팀' : '전자팀';
const partKeys = [];
const pages = [
  ['dashboard','전체 현황','home'],['parts','파트 관리','parts'],['issues','연동 이슈','issue'],
  ['tasks','담당자별 작업','users'],['checks','차량 적용 전 점검','check'],['tests','테스트 결과','flask'],['log','회의 변경 기록','log']
];
const issueStates = [unknown,'등록','진행 중','검증 대기','해결','보류'];
const priorities = [unknown,'긴급','높음','보통','낮음'];
const checkStates = [unknown,'통과','미통과','해당 없음'];
const testStates = [unknown,'통과','실패','보류'];
const select = (key,label,options) => ({key,label,options});
const field = (key,label,type='text',required=false) => ({key,label,type,required});
const partField = {key:'part',label:'파트',options:partKeys,required:true};
const categories = mechanical ? [unknown,'설계','가공','조립','간섭','기타'] : [unknown,'배선','통신','제어','기타'];
const fields = {
  addPart:[field('title','파트 이름','text',true)],
  part:[select('status','진행 상태',[unknown,'대기','진행 중','검증 중','완료','보류']),field('owner','담당자'),
    select('vehicle','차량 적용',[unknown,'미적용','적용 예정','적용 완료','보류']),field('due','다음 조치 기한','date'),
    field('decision','결정 필요 사항','textarea'),field('next','다음 조치','textarea'),field('notes','통합 메모','textarea')],
  issues:[field('title','이슈 제목','text',true),partField,select('category','연동 유형',categories),
    select('priority','우선순위',priorities),select('status','해결 상태',issueStates),field('owner','담당자'),
    field('due','기한','date'),field('description','현상 및 영향','textarea'),field('decision','결정 필요 사항','textarea'),
    field('next','다음 조치','textarea'),field('resolution','해결 내용 / 검증 근거','textarea')],
  checks:[field('title','점검 항목','text',true),partField,select('category','점검 유형',categories),
    select('status','점검 결과',checkStates),field('owner','점검자'),field('date','점검일','date'),
    field('notes','점검 근거 / 관찰 내용','textarea'),field('next','다음 조치','textarea')],
  tests:[field('title','테스트명','text',true),partField,field('date','시험일','date'),
    select('status','테스트 결과',testStates),field('owner','시험자'),field('setup','시험 조건 / 차량·펌웨어 버전','textarea'),
    field('criteria','판정 기준','textarea'),field('notes','측정값 / 관찰 결과','textarea'),field('next','다음 조치','textarea')],
  log:[field('title','회의 / 변경 제목','text',true),{...partField,get options(){ return ['all',...partKeys]; }},
    field('date','회의일','date'),field('owner','후속 담당자'),field('before','변경 전','textarea'),
    field('after','변경 후 / 합의 내용','textarea'),field('decision','추가 결정 필요 사항','textarea'),field('next','다음 조치','textarea')]
};
const recordLabels = {issues:'이슈',checks:'점검 항목',tests:'테스트 결과',log:'회의 변경사항'};
const colors = {
  '완료':'green','적용 완료':'green','해결':'green','통과':'green','미통과':'red','실패':'red','긴급':'red','보류':'amber',
  '높음':'amber','검증 대기':'amber','검증 중':'violet','적용 예정':'violet','진행 중':'blue','등록':'blue'
};
const tones = {
  purple:['#6146ce','#efebff'],green:['#138060','#e6f7ef'],amber:['#a36420','#fff2e2'],blue:['#3768c4','#ebf1ff']
};
let data;
let revision;
let saving = false;
let toastTimer;
let filterState = {};
let lastPath = '';
const escape = (value) => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char]);
const known = (value) => Boolean(value && value !== unknown);
const display = (value) => known(value) ? escape(value) : `<span class="muted">${unknown}</span>`;
const partName = (key) => data?.parts[key]?.name ?? parts[key]?.name ?? (key === 'all' ? teamLabel + ' 전체' : unknown);
const partLabel = (key) => escape(partName(key));
const partLink = (key,tab='') => `#/part/${encodeURIComponent(key)}${tab ? '/' + tab : ''}`;
const route = () => location.hash.slice(2).split('/').filter(Boolean);
const badge = (value) => `<span class="badge ${colors[value] ?? ''}"><i></i>${escape(value || unknown)}</span>`;
const tile = (symbol,tone='purple') => `<span class="stat-icon" style="--tone:${tones[tone][0]};--tone-bg:${tones[tone][1]}">${icon(symbol)}</span>`;
const partIcon = (key) => {
  const style = parts[key] || {tone:'#6244cf',bg:'#efebff',icon:'parts'};
  return `<span class="part-icon" style="--tone:${style.tone};--tone-bg:${style.bg}">${icon(style.icon)}</span>`;
};
const action = (kind,id,label,symbol='plus',style='primary',part='') =>
  `<button class="button ${style}" data-edit="${kind}" data-id="${escape(id)}" data-part="${escape(part)}">${icon(symbol)}${label}</button>`;
const panelHead = (title,extra='',subtitle='') =>
  `<div class="panel-head"><div><h2>${title}</h2>${subtitle ? `<p>${subtitle}</p>` : ''}</div>${extra}</div>`;
const pageHead = (title,subtitle,extra='') =>
  `<div class="page-head"><div><h1>${title}</h1><p>${subtitle}</p></div>${extra}</div>`;
const empty = (title,detail,symbol='log',extra='') =>
  `<div class="empty">${tile(symbol)}<strong>${title}</strong><p>${detail}</p>${extra}</div>`;
const table = (head,body) =>
  `<div class="table-wrap"><table><thead><tr>${head.map(item=>`<th scope="col">${item}</th>`).join('')}</tr></thead><tbody>${body}</tbody></table></div>`;
const isOpen = (item) => item.status !== '해결';
const urgent = (item) => isOpen(item) && ['긴급','높음'].includes(item.priority);
const rank = (item) => ({'긴급':0,'높음':1,'보통':2,'낮음':3})[item.priority] ?? 4;
const byDate = (a,b) => (b.date || '').localeCompare(a.date || '') || (b.created || '').localeCompare(a.created || '');
const issueOrder = (a,b) => Number(isOpen(b)) - Number(isOpen(a)) || rank(a)-rank(b) || byDate(a,b);
const today = () => new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());

function navigation(page,key) {
  const navLink = (href,label,mark,active) => `<a class="nav-link ${active?'active':''}" href="${href}" ${active?'aria-current="page"':''}>${mark}${label}</a>`;
  $('#sidebar').innerHTML = `
    <a class="brand" href="#/dashboard"><span class="brand-mark">${icon('bolt')}</span><span><strong>NoBrake</strong><small>${teamLabel} 워크스페이스</small></span></a>
    ${globalThis.noBrakeTeam ? `<nav aria-label="팀 선택" class="team-switch"><a href="/#/dashboard" ${!mechanical?'aria-current="page"':''}>전자팀</a><a href="/?team=mechanical#/dashboard" ${mechanical?'aria-current="page"':''}>기계팀</a></nav>` : ''}
    <nav aria-label="업무 메뉴"><p class="nav-heading">워크스페이스</p>${pages.map(([id,label,symbol])=>navLink('#/'+id,label,icon(symbol),id===page)).join('')}</nav>
    <nav aria-label="파트 목록"><p class="nav-heading">파트 목록</p>${partKeys.map(id=>navLink(partLink(id),partLabel(id),`<span class="nav-dot" style="background:${parts[id]?.tone || '#aa96ff'}"></span>`,page==='part'&&id===key)).join('')}</nav>
    <div class="side-footer"><div class="side-user"><span class="avatar">NB</span><div><strong>NoBrake ${teamLabel}</strong><small>${mechanical?'기계':'전장'} 통합 관리</small></div></div></div>`;
  const label = page==='part' ? partLabel(key) : pages.find(([id])=>id===page)?.[1] ?? '전체 현황';
  $('#breadcrumb').innerHTML = `<span>${teamLabel}</span>${icon('chevron')}<strong>${label}</strong>`;
}

function dashboard() {
  const applied = partKeys.filter(key=>data.parts[key].vehicle==='적용 완료').length;
  const open = data.issues.filter(isOpen).length;
  const high = data.issues.filter(urgent).sort(issueOrder);
  const decisions = [
    ...partKeys.filter(key=>known(data.parts[key].decision)).map(key=>({key,detail:data.parts[key].decision,owner:data.parts[key].owner})),
    ...data.issues.filter(item=>isOpen(item)&&known(item.decision)).map(item=>({key:item.part,id:item.id,detail:item.decision,owner:item.owner}))
  ];
  const stats = [
    ['parts','purple','관리 파트',partKeys.length,'등록된 파트 수','#/parts'],
    ['car','green','차량 적용',`${applied} / ${partKeys.length}`,'적용 완료 파트 수','#/parts'],
    ['issue','amber','미해결 이슈',open,`긴급·높음 ${high.length}건`,'#/issues/open'],
    ['check','blue','결정 필요',decisions.length,'파트 및 미해결 이슈','#/dashboard/decisions']
  ];
  const rows = partKeys.map(key=>{
    const part = data.parts[key];
    const issues = data.issues.filter(item=>item.part===key && isOpen(item)).length;
    return `<tr><td><a class="part-name" href="${partLink(key)}">${partIcon(key)}${partLabel(key)}</a></td><td>${badge(part.status)}</td>
      <td>${display(part.owner)}</td><td>${badge(part.vehicle)}</td><td><a href="${partLink(key,'issues')}">${issues}건</a></td>
      <td><a class="icon-button" aria-label="${partLabel(key)} 상세" href="${partLink(key)}">${icon('chevron')}</a></td></tr>`;
  }).join('');
  const checksFor = (key) => data.checks.filter(item=>!key || item.part===key).filter(item=>item.status !== '해당 없음');
  const countPass = (items) => items.filter(item=>item.status==='통과').length;
  const total = checksFor();
  return `
    <section class="hero"><div class="hero-art" aria-hidden="true"></div><div><p class="eyebrow">NOBRAKE ${mechanical?'MECHANICAL':'ELECTRONICS'}</p>
    <h1>${mechanical?'기계팀':'전장 통합'} 대시보드</h1><p>파트별 진행 상황과 차량 적용 준비도를 한곳에서 관리하세요.</p></div>
    ${partKeys.length?action('issues','','이슈 등록','plus','hero-button'):action('addPart','','파트 추가','plus','hero-button')}</section>
    <div class="stats">${stats.map(([symbol,tone,label,num,detail,href])=>`<a class="stat" href="${href}"><div class="stat-top">${tile(symbol,tone)}${label}</div><strong>${num}</strong><p>${detail}</p></a>`).join('')}</div>
    <div class="dashboard-grid">
      <div class="stack">
        <section class="panel">${panelHead('파트별 통합 현황','<a class="button text" href="#/parts">파트 관리 →</a>')}
        ${rows?table(['파트','진행 상태','담당자','차량 적용','미해결','상세'],rows):empty('등록된 파트가 없습니다','파트를 추가하면 진행 상태와 담당자를 관리할 수 있습니다.','parts')}</section>
        <section class="panel" id="decisions">${panelHead('결정이 필요한 사항')}
        ${decisions.length ? decisions.map(item=>`<div class="list-entry"><div><b>${escape(item.detail)}</b><p>${partLabel(item.key)} · ${display(item.owner)}</p></div>${item.id ? action('issues',item.id,'열기','edit','') : `<a class="button" href="${partLink(item.key)}">열기</a>`}</div>`).join('') : empty('등록된 결정 사항이 없습니다','파트 상세나 이슈에 결정이 필요한 내용을 입력하세요.','log')}</section>
      </div>
      <div class="stack">
        <section class="panel">${panelHead('차량 적용 전 점검','<a class="button text" href="#/checks">전체 →</a>')}
          <div class="progress-block"><div class="progress-caption"><span>점검 통과</span><strong>${countPass(total)} / ${total.length}</strong></div>
          <div class="progress-bar" role="progressbar" aria-label="차량 적용 전 점검 통과" aria-valuenow="${countPass(total)}" aria-valuemax="${total.length || 1}"><span style="width:${total.length ? countPass(total)/total.length*100 : 0}%"></span></div>
          <div class="readiness-list">${partKeys.map(key=>{const list=checksFor(key);return `<a href="${partLink(key,'checks')}"><span>${partLabel(key)}</span><strong>${countPass(list)} / ${list.length}</strong></a>`;}).join('')}</div></div>
        </section>
        <section class="panel">${panelHead('우선 대응 이슈','<a class="button text" href="#/issues/open">전체 →</a>')}
        ${high.length ? high.slice(0,5).map(item=>`<div class="list-entry"><div><button class="record-title" data-edit="issues" data-id="${escape(item.id)}">${escape(item.title)}</button><p>${partLabel(item.part)} · ${display(item.owner)}</p></div>${badge(item.priority)}</div>`).join('') : empty('긴급·높음 이슈가 없습니다','등록된 미해결 이슈 기준','issue')}</section>
      </div>
    </div>`;
}

function partList() {
  const heading=pageHead('파트 관리','파트별 진행 상태, 담당자, 차량 적용 여부를 관리합니다.',action('addPart','','파트 추가'));
  if (!partKeys.length) return heading+`<section class="panel">${empty('등록된 파트가 없습니다','파트 추가를 눌러 첫 파트를 등록하세요.','parts')}</section>`;
  return heading+`<div class="part-grid">
    ${partKeys.map(key=>{const part=data.parts[key];return `<a class="panel part-card" href="${partLink(key)}">
      ${partIcon(key)}<h2>${partLabel(key)}</h2>${badge(part.status)} ${badge(part.vehicle)}<p>담당자 · ${display(part.owner)}</p>
      <p>다음 조치 · ${display(part.next)}</p></a>`;}).join('')}</div>`;
}

function partDetail(key,requestedTab) {
  const item=data.parts[key];
  const tabs=[['overview','개요'],['issues','연동 이슈'],['checks','차량 적용 전 점검'],['tests','테스트 결과'],['log','회의 변경 기록']];
  const tab=tabs.some(([id])=>id===requestedTab) ? requestedTab : 'overview';
  const describe = (title,value,full=false) => `<div class="${full?'full':''}"><dt>${title}</dt><dd>${value}</dd></div>`;
  const overview = `<div class="detail-grid">
    <section class="panel">${panelHead('진행 및 차량 적용')}<dl>${describe('진행 상태',badge(item.status))}${describe('차량 적용',badge(item.vehicle))}
    ${describe('담당자',display(item.owner))}${describe('다음 조치 기한',display(item.due))}${describe('통합 메모',display(item.notes),true)}</dl></section>
    <section class="panel">${panelHead('결정 및 다음 조치')}<dl>${describe('결정 필요 사항',display(item.decision),true)}${describe('다음 조치',display(item.next),true)}</dl></section>
    </div>`;
  return `<div class="page-head"><div class="part-head-title">${partIcon(key)}<div><h1>${partLabel(key)}</h1><p>파트 상세</p></div></div>
    ${action('part',key,'파트 편집','edit')}</div>
    <nav class="tabs" aria-label="파트 상세 메뉴">${tabs.map(([id,label])=>`<a href="${partLink(key,id==='overview'?'':id)}" ${id===tab?'aria-current="page"':''}>${label}</a>`).join('')}</nav>
    ${tab==='overview' ? overview : recordsPanel(tab,key)}`;
}

const tableInfo = {
  issues:{heading:'연동 이슈',description:mechanical?'설계·가공·조립·간섭 이슈의 우선순위와 해결 상태를 추적합니다.':'배선·통신·제어 이슈의 우선순위와 해결 상태를 추적합니다.',symbol:'issue',
    columns:['이슈','파트','유형','우선순위','해결 상태','담당자','기한'],add:'이슈 등록'},
  checks:{heading:'차량 적용 전 점검',description:'점검 결과와 근거를 기록하고 항목별 이전 기록을 확인합니다.',symbol:'check',
    columns:['점검 항목','파트','유형','점검 결과','점검자','점검일'],add:'점검 항목 추가'},
  tests:{heading:'테스트 결과',description:'테스트를 실행할 때마다 결과를 추가해 시험 조건과 판정 근거를 누적합니다.',symbol:'flask',
    columns:['테스트명','파트','결과','시험자','시험일'],add:'테스트 결과 추가'},
  log:{heading:'회의 변경 기록',description:'회의 후 바뀐 내용과 합의 사항, 후속 조치를 날짜별로 남깁니다.',symbol:'log',
    columns:['회의 / 변경 제목','파트','회의일','후속 담당자','다음 조치'],add:'변경사항 기록'}
};
const option = (key,label,selected) => `<option value="${escape(key)}" ${key===selected?'selected':''}>${escape(label)}</option>`;
const filter = (key,label,options) =>
  `<label>${label}<select data-filter="${key}">${option('','전체',filterState[key] || '')}${options.map(value=>option(value,key==='part'?partName(value):value,filterState[key])).join('')}</select></label>`;
function recordsPanel(kind,key) {
  const info=tableInfo[kind];
  const controls = `<div class="filters">
    <label class="filter-search">검색<input type="search" aria-label="검색" data-filter="query" value="${escape(filterState.query)}" placeholder="제목·내용·담당자 검색"></label>
    ${!key ? filter('part','파트',kind==='log'?['all',...partKeys]:partKeys) : ''}
    ${kind==='issues'? filter('priority','우선순위',priorities)+filter('status','해결 상태',['미해결 전체',...issueStates])+filter('category','연동 유형',categories) : ''}
    ${kind==='checks'? filter('status','점검 결과',checkStates) : ''}
    ${kind==='tests'? filter('status','테스트 결과',testStates) : ''}
  </div>`;
  const add = partKeys.length || kind==='log' ? action(kind,'',info.add,'plus','primary',key) : action('addPart','','파트 추가');
  return `<section class="panel">${panelHead(key ? info.heading : '목록',add,kind==='checks'&&!mechanical?'기본 항목은 점검 템플릿입니다. 결과와 점검 근거를 직접 입력하세요.':'')}
    ${controls}<div id="records">${recordRows(kind,key)}</div></section>`;
}

function recordRows(kind,key) {
  const info=tableInfo[kind];
  const query=(filterState.query || '').trim().toLowerCase();
  const results=data[kind].filter(item=>
    (!key || item.part===key || (kind==='log' && item.part==='all')) &&
    ['part','priority','status','category'].every(fieldKey=>{
      const expected=filterState[fieldKey];
      return !expected || (expected==='미해결 전체' ? isOpen(item) : (item[fieldKey] || unknown)===expected);
    }) && (!query || [partName(item.part),...Object.values(item).filter(value=>typeof value==='string')].some(value=>value.toLowerCase().includes(query)))
  ).sort(kind==='issues' ? issueOrder : byDate);
  if (!results.length) {
    return Object.values(filterState).some(Boolean)
      ? empty('조건에 맞는 기록이 없습니다','검색어나 필터 조건을 바꿔보세요.',info.symbol)
      : empty('등록된 기록이 없습니다','새 기록을 추가하세요.',info.symbol);
  }
  const rows=results.map(item=>{
    const sub={issues:item.next || item.description,checks:item.notes,tests:item.notes,log:item.after}[kind];
    const title = `<td class="width-text"><button class="record-title" data-edit="${kind}" data-id="${escape(item.id)}">${escape(item.title)}</button>
      ${known(sub)?`<p class="record-sub">${escape(sub)}</p>`:''}</td>`;
    const p=`<td class="nowrap">${partLabel(item.part)}</td>`;
    const status=`<td>${badge(item.status)}</td>`;
    const cells = {
      issues:[display(item.category),badge(item.priority),badge(item.status),display(item.owner),display(item.due)],
      checks:[display(item.category),badge(item.status),display(item.owner),display(item.date)],
      tests:[badge(item.status),display(item.owner),display(item.date)],
      log:[display(item.date),display(item.owner),display(item.next)]
    }[kind];
    return `<tr>${title}${p}${cells.map((value,i)=>`<td class="${kind==='log'&&i===2?'width-text':'nowrap'}">${value}</td>`).join('')}</tr>`;
  }).join('');
  return table(info.columns,rows);
}

function taskItems() {
  const nextItem=(item,kind,key,label,date) => ({part:key,kind,id:kind==='part'?key:item.id,owner:item.owner || unknown,title:label,
    next:item.next,due:date,status:item.status,priority:item.priority});
  return [
    ...partKeys.filter(key=>known(data.parts[key].next) || (known(data.parts[key].owner) && data.parts[key].status!=='완료'))
      .map(key=>nextItem(data.parts[key],'part',key,'파트 후속 작업',data.parts[key].due)),
    ...data.issues.filter(isOpen).map(item=>nextItem(item,'issues',item.part,item.title,item.due)),
    ...['checks','tests','log'].flatMap(kind=>data[kind].filter(item=>known(item.next) || (kind==='checks' && known(item.owner) && !['통과','해당 없음'].includes(item.status)))
      .map(item=>nextItem(item,kind,item.part,item.title,'')))
  ].sort((a,b)=>Number(!a.due)-Number(!b.due) || (a.due || '').localeCompare(b.due || '') || rank(a)-rank(b));
}

function taskRows() {
  const items=taskItems().filter(item=>!filterState.owner || item.owner===filterState.owner);
  if (!items.length) return empty('표시할 작업이 없습니다','파트·이슈에 작업을 등록하거나 점검·테스트·회의 기록에 후속 조치를 입력하세요.','users');
  const groups=Map.groupBy(items,item=>item.owner);
  return [...groups.entries()].sort(([a],[b])=>Number(a===unknown)-Number(b===unknown)||a.localeCompare(b,'ko')).map(([owner,list])=>
    `<section aria-label="${escape(owner)} 작업">${panelHead(`${escape(owner)} <span class="badge">${list.length}건</span>`)}
    ${table(['작업','파트','출처','상태','기한'],list.map(item=>`<tr><td class="width-text">
      <button class="record-title" data-edit="${item.kind}" data-id="${escape(item.id)}">${escape(item.title)}</button>
      <p class="record-sub">다음 조치 · ${display(item.next)}</p></td><td class="nowrap">${partLabel(item.part)}</td>
      <td class="nowrap">${recordLabels[item.kind] || '파트'}</td><td>${badge(item.status)}</td>
      <td class="nowrap">${item.due && item.due<today()?badge('기한 경과')+' ':''}${display(item.due)}</td></tr>`).join(''))}</section>`).join('');
}

function taskPage() {
  const owners=[...new Set(taskItems().map(item=>item.owner))].sort((a,b)=>a.localeCompare(b,'ko'));
  return pageHead('담당자별 작업','미해결 이슈와 파트·점검·테스트·회의의 후속 조치를 담당자별로 확인합니다.')+
    `<div class="panel"><div class="filters">${filter('owner','담당자',owners)}</div><div id="tasks">${taskRows()}</div></div>`;
}

function render() {
  partKeys.splice(0,partKeys.length,...Object.keys(data?.parts || {}));
  let [page='dashboard',key,tab]=route();
  if (!(pages.some(([id])=>id===page) || (page==='part' && partKeys.includes(key)))) page='dashboard';
  navigation(page,key);
  if (!data) return;
  main.setAttribute('aria-busy','false');
  const path=location.hash;
  if(path!==lastPath){
    filterState=page==='issues' && key==='open' ? {status:'미해결 전체'} : {};
    lastPath=path;
  }
  if (page==='dashboard') main.innerHTML=dashboard();
  else if (page==='parts') main.innerHTML=partList();
  else if (page==='part') main.innerHTML=partDetail(key,tab);
  else if (page==='tasks') main.innerHTML=taskPage();
  else {
    const info=tableInfo[page];
    main.innerHTML=pageHead(info.heading,info.description)+recordsPanel(page);
  }
  if(page==='dashboard' && key==='decisions') $('#decisions').scrollIntoView({block:'start'});
}

function inputField(schema,value) {
  const {key,label,type,required,options}=schema;
  const values=options || [];
  const current=type==='date' && !known(value) ? '' : value;
  let control;
  if (options) {
    control=`<select name="${key}" ${required?'required':''}>
      ${key==='part' && !options.includes('all') ? option('','파트 선택',current || '') : ''}
      ${values.map(choice=>option(choice,key==='part'?partName(choice):choice,current ?? (key==='part'?'':unknown))).join('')}
    </select>`;
  } else if (type==='textarea') {
    control=`<textarea name="${key}" placeholder="${unknown}" maxlength="2000">${escape(current)}</textarea>`;
  } else {
    control=`<input name="${key}" type="${type}" value="${escape(current)}" ${type==='text'?'placeholder="'+unknown+'" maxlength="150"':''} ${required?'required':''}>`;
  }
  return `<label class="field ${key==='title'||type==='textarea'?'full':''}">${label}${required?' *':''}${control}</label>`;
}

function formatTimestamp(value) {
  return new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul',dateStyle:'medium',timeStyle:'short'}).format(new Date(value));
}

function recordHistory(kind,item) {
  if (!['checks','tests'].includes(kind) || !item?.history?.length) return '';
  const schema=fields[kind];
  return `<div class="history"><details><summary>이전 기록 ${item.history.length}건</summary>
    ${[...item.history].reverse().map(entry=>`<details><summary>${formatTimestamp(entry.at)} · ${escape(entry.previous.status || unknown)}</summary>
      <dl>${schema.map(field=>`<div><dt>${field.label}</dt><dd>${field.key==='part'?partLabel(entry.previous.part):display(entry.previous[field.key])}</dd></div>`).join('')}</dl></details>`).join('')}
  </details></div>`;
}

function edit(kind,id,part) {
  if (!data || dialog.open || !Object.hasOwn(fields,kind)) return;
  const item=kind==='part' ? data.parts[id] : data[kind]?.find(record=>record.id===id);
  if (id && !item) return;
  const initial=item || {part:part || (kind==='log'?'all':''),date:today()};
  const title=kind==='addPart' ? '파트 추가' : kind==='part' ? partLabel(id)+' 편집' : (id ? recordLabels[kind]+' 상세 및 편집' : tableInfo[kind].add);
  const deletingPart=kind==='part';
  const canDelete=Boolean(item && (deletingPart || recordLabels[kind]));
  const deleteName=deletingPart ? partLabel(id) : escape(item?.title);
  const related=deletingPart ? Object.entries(recordLabels).map(([key,label])=>({
    label,count:data[key].filter(record=>record.part===id).length
  })).filter(({count})=>count>0) : [];
  const deletePrompt=deletingPart
    ? related.length
      ? `함께 삭제되는 기록은 ${related.map(({label,count})=>`${label} ${count}건`).join(' · ')}입니다.`
      : '이 파트의 진행 상태와 담당자 정보가 삭제됩니다.'
    : '이 기록과 이전 기록이 삭제됩니다.';
  const openedRevision=revision;
  dialog.innerHTML=`<form id="edit-form">
    <div class="dialog-head"><h2 id="editor-title">${title}</h2><button type="button" class="icon-button" data-close aria-label="닫기">${icon('close')}</button></div>
    <div class="form-grid">${fields[kind].map(schema=>inputField(schema,initial[schema.key])).join('')}</div>
    ${recordHistory(kind,item)}
    <p class="form-error" role="alert" id="form-error" hidden></p>
    <div class="dialog-foot" id="edit-actions">${canDelete?'<button type="button" class="button delete-trigger" id="ask-delete">삭제</button>':''}<button type="button" class="button" data-close>취소</button><button class="button primary" type="submit">저장</button></div>
    ${canDelete?`<div class="delete-confirm" id="delete-confirm" hidden>
      <p><strong>‘${deleteName}’ ${deletingPart?'파트를':'기록을'} 삭제할까요?</strong></p>
      <p>${deletePrompt} 삭제한 내용은 복구할 수 없습니다.</p>
      <div class="delete-actions"><button type="button" class="button" id="keep-record">돌아가기</button><button type="button" class="button danger" id="delete-record">삭제 확인</button></div>
    </div>`:''}
    </form>`;
  const form=$('#edit-form');
  form.addEventListener('submit',event=>save(event,kind,id));
  if (canDelete) {
    const confirm=$('#delete-confirm');
    const actions=$('#edit-actions');
    const trigger=$('#ask-delete');
    const keep=$('#keep-record');
    trigger.addEventListener('click',()=>{
      actions.hidden=true;
      confirm.hidden=false;
      keep.focus();
    });
    keep.addEventListener('click',()=>{
      confirm.hidden=true;
      actions.hidden=false;
      trigger.focus();
    });
    $('#delete-record').addEventListener('click',()=>{
      commitChange(form,{kind,id,operation:'delete',revision:openedRevision});
    });
  }
  dialog.showModal();
}

function notify(message) {
  const node=$('#toast');
  node.textContent=message;
  node.hidden=false;
  clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>{ node.hidden=true; },3200);
}

function setConnection(ok,text) {
  const node=$('#connection');
  node.classList.toggle('ok',ok);
  node.innerHTML='<i></i> '+text;
}

function workspaceRequest(change) {
  if (globalThis.noBrakeWorkspaceRequest) return globalThis.noBrakeWorkspaceRequest(change);
  if (!change) return fetch('/api/workspace');
  return fetch('/api/workspace',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(change)});
}

async function refresh() {
  const response=await workspaceRequest();
  if(!response.ok) throw new Error('저장소에 연결할 수 없습니다.');
  ({data,revision}=await response.json());
  setConnection(true,'저장소 연결됨');
  render();
}

async function save(event,kind,id) {
  event.preventDefault();
  if(saving || $('#delete-confirm')?.hidden===false) return;
  const form=event.currentTarget;
  const values=Object.fromEntries([...new FormData(form)].map(([key,value])=>[key,value.trim()]));
  if (!values.title && kind!=='part') {
    form.elements.title.setCustomValidity(kind==='addPart'?'파트 이름을 입력하세요.':'제목을 입력하세요.');
    form.elements.title.reportValidity();
    form.elements.title.addEventListener('input',()=>form.elements.title.setCustomValidity(''),{once:true});
    return;
  }
  await commitChange(form,{kind,id,values,revision});
}

async function commitChange(form,change) {
  if(saving) return;
  const deleting=change.operation==='delete';
  const error=$('#form-error');
  error.hidden=true;
  saving=true;
  for (const button of form.querySelectorAll('button')) button.disabled=true;
  try {
    const response=await workspaceRequest(change);
    if (response.status===409) {
      await refresh();
      throw new Error(deleting
        ? '다른 창에서 먼저 변경했습니다. 창을 닫고 최신 기록을 확인한 뒤 삭제해 주세요.'
        : '다른 창에서 먼저 저장한 변경이 있습니다. 입력값은 유지했습니다. 최신 기록을 확인한 뒤 저장을 다시 시도하세요.');
    }
    if(response.status===413) throw new Error('저장 공간 한도에 도달했습니다. 입력값은 유지했습니다.');
    if(response.status===422) throw new Error('같은 이름의 파트가 이미 있습니다.');
    if(!response.ok) throw new Error(deleting?'삭제하지 못했습니다. 잠시 후 다시 시도하세요.':'저장하지 못했습니다. 입력값은 유지했습니다. 잠시 후 다시 시도하세요.');
    ({data,revision}=await response.json());
    setConnection(true,'저장소 연결됨');
    dialog.close();
    if (deleting && change.kind==='part') location.hash='#/parts';
    render();
    notify(deleting?(change.kind==='part'?'파트를 삭제했습니다.':'기록을 삭제했습니다.'):change.kind==='addPart'?'파트를 추가했습니다.':'변경사항을 저장했습니다.');
  } catch (problem) {
    error.textContent=problem.message;
    error.hidden=false;
  } finally {
    saving=false;
    for (const button of form.querySelectorAll('button')) button.disabled=false;
  }
}

$('#menu').addEventListener('click',()=>{
  const open=$('#sidebar').classList.toggle('shown');
  $('#menu').setAttribute('aria-expanded',String(open));
});
document.addEventListener('click',event=>{
  const editor=event.target.closest('[data-edit]');
  if(editor) edit(editor.dataset.edit,editor.dataset.id || '',editor.dataset.part || '');
  if(event.target.closest('[data-close]') && !saving) dialog.close();
  if(event.target.closest('[data-retry]')) load();
});
dialog.addEventListener('cancel',event=>{ if(saving) event.preventDefault(); });
main.addEventListener('input',event=>{
  const key=event.target.dataset.filter;
  if(!key) return;
  filterState[key]=event.target.value;
  const [page,part,tab]=route();
  if(page==='tasks') $('#tasks').innerHTML=taskRows();
  else if($('#records')) $('#records').innerHTML=recordRows(page==='part'?tab:page,page==='part'?part:undefined);
});
window.addEventListener('hashchange',()=>{
  $('#sidebar').classList.remove('shown');
  $('#menu').setAttribute('aria-expanded','false');
  window.scrollTo(0,0);
  render();
});
async function load() {
  try { await refresh(); }
  catch {
    setConnection(false,'연결 필요');
    main.setAttribute('aria-busy','false');
    main.innerHTML=`<section class="panel">${empty('전장 통합 현황을 불러오지 못했습니다','다시 연결해 주세요.','issue','<button class="button primary" data-retry>다시 시도</button>')}</section>`;
  }
}
navigation('dashboard');
load();
