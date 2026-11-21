import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js';
import { getAuth, GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js';
import { doc, getDocFromServer, getFirestore, runTransaction } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js';
import { applyChange, readWorkspace } from './firebase-workspace.js';
import { addAccessInbox, showAccessRequest } from './firebase-access.js';

const main = document.querySelector('#main');
const topbar = document.querySelector('.topbar');
const connection = document.querySelector('#connection');

function showSignIn(message, buttonText, activate) {
  main.setAttribute('aria-busy', 'false');
  connection.textContent = '팀원 로그인';
  document.querySelector('#breadcrumb').textContent = 'NoBrake';
  main.innerHTML = '<section class="panel access-panel"><div class="panel-head"><div><h2>NoBrake 전장 통합</h2><p role="status"></p></div></div><div class="access-actions"></div></section>';
  const panel=main.firstElementChild;
  panel.querySelector('p').textContent = message;
  if (!activate) return panel;
  const button = document.createElement('button');
  button.className = 'button primary';
  button.textContent = buttonText;
  button.addEventListener('click', async () => {
    button.disabled = true;
    try {
      await activate();
    } catch (error) {
      button.disabled = false;
      panel.querySelector('p').textContent = error.code === 'auth/popup-blocked'
        ? '브라우저에서 팝업을 허용한 뒤 다시 로그인하세요.'
        : '로그인을 완료하지 못했습니다. 다시 시도하세요.';
    }
  });
  panel.querySelector('.access-actions').append(button);
  return panel;
}

async function start() {
  const response = await fetch('/__/firebase/init.json');
  if (!response.ok) throw new Error('Firebase Hosting configuration missing');
  const config = await response.json();
  const firebase = initializeApp(config);
  const auth = getAuth(firebase);
  const database = getFirestore(firebase);
  const team = new URL(location.href).searchParams.get('team') === 'mechanical' ? 'mechanical' : 'electronics';
  const workspace = doc(database, 'nobrake', team === 'mechanical' ? 'mechanical' : 'workspace');
  let started = false;

  onAuthStateChanged(auth, async user => {
    if (started) {
      if (!user) location.reload();
      return;
    }
    if (!user) {
      showSignIn('접근 권한이 있는 Google 계정으로 로그인하세요.', 'Google로 로그인',
        () => signInWithPopup(auth, new GoogleAuthProvider()));
      return;
    }
    try {
      await getDocFromServer(workspace);
    } catch (error) {
      if (auth.currentUser?.uid !== user.uid) return;
      if (error.code === 'permission-denied') {
        await showAccessRequest(database,user,() => signOut(auth),showSignIn);
      } else {
        showSignIn('팀 저장소에 연결하지 못했습니다.','다시 확인',() => location.reload());
      }
      return;
    }
    if (auth.currentUser?.uid !== user.uid) return;
    started = true;
    globalThis.noBrakeTeam = team;
    globalThis.noBrakeWorkspaceRequest = async change => {
      if (!change) return Response.json(readWorkspace(await getDocFromServer(workspace), team));
      return runTransaction(database, async transaction => {
        const snapshot = await transaction.get(workspace);
        const result = applyChange(readWorkspace(snapshot, team), change);
        if (result.status !== 200) return Response.json({}, { status: result.status });
        transaction.set(workspace, result.document);
        return Response.json(result.workspace);
      });
    };
    const logout = document.createElement('button');
    logout.className = 'button';
    logout.textContent = '로그아웃';
    logout.title = user.email ?? '';
    logout.addEventListener('click', () => signOut(auth).catch(() => {
      logout.textContent = '로그아웃 다시 시도';
    }));
    topbar.append(logout);
    try {
      await import('./app.js');
    } catch {
      showSignIn('앱을 불러오지 못했습니다.', '새로고침', () => location.reload());
    }
    addAccessInbox(database,user,logout).catch(()=>{});
  });
}

start().catch(() => showSignIn('Firebase 사이트 설정을 불러오지 못했습니다.'));
