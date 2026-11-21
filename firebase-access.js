import {
  collection, doc, getDocFromServer, onSnapshot, query, runTransaction, serverTimestamp, setDoc, where
} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js';

function button(label, action, primary=false) {
  const node=document.createElement('button');
  node.type='button';
  node.className=primary ? 'button primary' : 'button';
  node.textContent=label;
  node.addEventListener('click',action);
  return node;
}

export async function showAccessRequest(database,user,logout,showPanel) {
  const email=user.email?.toLowerCase();
  if (!email || !user.emailVerified) {
    showPanel('이메일이 확인된 Google 계정으로 로그인하세요.','다른 계정 사용',logout);
    return;
  }
  const request=doc(database,'nobrakeAccessRequests',email);
  const panel=showPanel('접근 요청 상태를 확인하고 있습니다.','다른 계정 사용',logout);
  const message=panel.querySelector('p');
  let status;
  try {
    status=(await getDocFromServer(request)).data()?.status;
  } catch {
    message.textContent='접근 요청 상태를 불러오지 못했습니다.';
    panel.querySelector('.access-actions').prepend(button('다시 확인',()=>location.reload(),true));
    return;
  }
  const actions=panel.querySelector('.access-actions');
  if (status==='pending' || status==='approved') {
    message.textContent=status==='pending'
      ? '접근 요청을 보냈습니다. 운영자가 승인하면 접속할 수 있습니다.'
      : '승인 기록이 있습니다. 접근 상태를 다시 확인하세요.';
    actions.prepend(button('다시 확인',()=>location.reload(),true));
    return;
  }
  message.textContent=status==='rejected'
    ? '이전 접근 요청이 거절되었습니다. 필요하면 다시 요청할 수 있습니다.'
    : `${email} 계정으로 운영자에게 접근을 요청할 수 있습니다.`;
  const requestButton=button('접근 요청',async () => {
    requestButton.disabled=true;
    try {
      await setDoc(request,{status:'pending',requestedAt:serverTimestamp()});
      message.textContent='접근 요청을 보냈습니다. 운영자가 승인하면 접속할 수 있습니다.';
      requestButton.replaceWith(button('다시 확인',()=>location.reload(),true));
    } catch (error) {
      if (error.code==='permission-denied') {
        message.textContent='요청 상태가 바뀌었습니다. 다시 확인하세요.';
        requestButton.replaceWith(button('다시 확인',()=>location.reload(),true));
      } else {
        message.textContent='접근 요청을 보내지 못했습니다. 다시 시도하세요.';
        requestButton.disabled=false;
      }
    }
  },true);
  actions.prepend(requestButton);
}

async function decide(database,request,approved) {
  const member=doc(database,'nobrakeMembers',request.id);
  return runTransaction(database,async transaction=>{
    const data=(await transaction.get(request)).data();
    if (data?.status!=='pending') return false;
    transaction.set(request,{
      status:approved?'approved':'rejected',
      requestedAt:data.requestedAt,
      decidedAt:serverTimestamp()
    });
    if (approved) transaction.set(member,{active:true});
    return true;
  });
}

export async function addAccessInbox(database,user,logoutButton) {
  const email=user.email?.toLowerCase();
  if (!email) return;
  const profile=await getDocFromServer(doc(database,'nobrakeAdmins',email));
  if (profile.data()?.active!==true) return;

  const dialog=document.createElement('dialog');
  dialog.setAttribute('aria-labelledby','access-inbox-title');
  dialog.innerHTML='<div class="dialog-head"><h2 id="access-inbox-title">접근 요청</h2></div><div class="access-inbox"><p role="status"></p><div class="access-requests"></div></div>';
  const status=dialog.querySelector('[role="status"]');
  const list=dialog.querySelector('.access-requests');
  dialog.querySelector('.dialog-head').append(button('닫기',()=>dialog.close()));
  document.body.append(dialog);
  const inbox=button('접근 요청',()=>dialog.showModal());
  logoutButton.before(inbox);

  const pending=query(collection(database,'nobrakeAccessRequests'),where('status','==','pending'));
  const format=new Intl.DateTimeFormat('ko-KR',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Seoul'});
  const unsubscribe=onSnapshot(pending,snapshot=>{
    inbox.textContent=snapshot.empty?'접근 요청':`접근 요청 (${snapshot.size})`;
    list.replaceChildren();
    if (snapshot.empty) {
      const empty=document.createElement('p');
      empty.className='access-empty';
      empty.textContent='대기 중인 요청이 없습니다.';
      list.append(empty);
    }
    const requests=[...snapshot.docs].sort((a,b)=>(a.data().requestedAt?.seconds || 0)-(b.data().requestedAt?.seconds || 0));
    for (const request of requests) {
      const row=document.createElement('div');
      row.className='list-entry access-request';
      const details=document.createElement('div');
      const name=document.createElement('b');
      name.textContent=request.id;
      const date=document.createElement('p');
      const time=request.data().requestedAt?.toDate();
      date.textContent=time?format.format(time):'시간 미확인';
      details.append(name,date);
      const actions=document.createElement('div');
      actions.className='access-actions';
      const handle=async approved=>{
        for (const node of actions.querySelectorAll('button')) node.disabled=true;
        try {
          const changed=await decide(database,request.ref,approved);
          status.textContent=changed?(approved?'접근을 승인했습니다.':'요청을 거절했습니다.'):'이미 처리된 요청입니다.';
        } catch {
          status.textContent='요청을 처리하지 못했습니다. 다시 시도하세요.';
        } finally {
          for (const node of actions.querySelectorAll('button')) node.disabled=false;
        }
      };
      actions.append(button('거절',()=>handle(false)),button('승인',()=>handle(true),true));
      row.append(details,actions);
      list.append(row);
    }
  },()=>{
    status.textContent='접근 요청 목록을 불러오지 못했습니다. 페이지를 새로고침하세요.';
  });
  window.addEventListener('pagehide',event=>{ if(!event.persisted) unsubscribe(); },{once:true});
}
