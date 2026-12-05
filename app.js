// ===== FIREBASE AUTH CONFIG =====
const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyBz0_GJOlFCq-wbIUShNodzkoDLVv2v4cM',
  authDomain: 'lostfy.firebaseapp.com',
  projectId: 'lostfy',
  storageBucket: 'lostfy.firebasestorage.app',
  messagingSenderId: '178706784590',
  appId: '1:178706784590:web:332c85eb73a91f2443be1f',
  measurementId: 'G-ZSE0X3HWT8'
};

// ===== SUPABASE DATABASE CONFIG =====
const SUPABASE_URL = 'https://lswkgqrdablmqvqwlrgo.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imxzd2tncXJkYWJsbXF2cXdscmdvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYzMTM0MjUsImV4cCI6MjExMTg4OTQyNX0.VvFlI0wAPYkcBQE-0LsV5tmTWuTFjTpZz-zGY_-ikjk';

const USER_KEY = 'lostfy_user';
const FLASH_KEY = 'lostfy_flash';
const ID_COL = { categories: 'category_id', locations: 'location_id', students: 'student_id', items: 'item_id', claims: 'claim_id', messages: 'msg_id' };

function getAuth() {
  if (typeof firebase === 'undefined') return null;
  if (!firebase.apps.length) firebase.initializeApp(FIREBASE_CONFIG);
  return firebase.auth();
}

async function sbFetch(path, options = {}) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    ...options,
    headers: {
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
      ...(options.headers || {})
    }
  });
  if (!res.ok) throw new Error((await res.text()) || `HTTP ${res.status}`);
  const text = await res.text();
  return text ? JSON.parse(text) : [];
}

let _dbPromise = null;

async function loadDB(force = false) {
  if (!force && _dbPromise) return _dbPromise;
  _dbPromise = Promise.all([
    sbFetch('categories?order=category_id.asc'),
    sbFetch('locations?order=location_id.asc'),
    sbFetch('students?order=student_id.asc'),
    sbFetch('items?order=item_id.asc'),
    sbFetch('claims?order=claim_id.asc'),
    sbFetch('messages?order=msg_id.asc')
  ]).then(([categories, locations, students, items, claims, messages]) => ({
    categories, locations, students, items, claims, messages
  })).catch(err => {
    _dbPromise = null;
    throw err;
  });
  return _dbPromise;
}

async function insertRow(table, row) {
  _dbPromise = null;
  return (await sbFetch(table, { method: 'POST', body: JSON.stringify(row) }))[0];
}

async function updateRows(table, sbQuery, patch) {
  _dbPromise = null;
  return sbFetch(`${table}?${sbQuery}`, { method: 'PATCH', body: JSON.stringify(patch) });
}

async function deleteById(table, id) {
  _dbPromise = null;
  return sbFetch(`${table}?${ID_COL[table]}=eq.${id}`, { method: 'DELETE' });
}

async function syncStudentProfile(fbUser, extra = {}) {
  const email = fbUser.email.toLowerCase();
  const existing = await sbFetch(`students?email=eq.${encodeURIComponent(email)}`);
  if (existing.length) return existing[0];
  return insertRow('students', {
    name: extra.name || fbUser.displayName || email.split('@')[0],
    roll_no: extra.roll_no || `STU-${Date.now().toString().slice(-5)}`,
    email,
    phone: extra.phone || null,
    password: 'firebase_auth',
    role: 'student'
  });
}

async function loginWithGoogle() {
  const auth = getAuth();
  if (!auth) return;
  try {
    const res = await auth.signInWithPopup(new firebase.auth.GoogleAuthProvider());
    const s = await syncStudentProfile(res.user);
    localStorage.setItem(USER_KEY, JSON.stringify({ id: s.student_id, name: s.name, role: s.role, email: s.email, uid: res.user.uid }));
    go('index.html', `Welcome, ${s.name.split(' ')[0]}!`);
  } catch (err) {
    const errEl = document.getElementById('err');
    if (errEl) errEl.textContent = err.message;
    else alert(err.message);
  }
}

function e(v) {
  return String(v ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
}

function me() {
  const raw = localStorage.getItem(USER_KEY);
  return raw ? JSON.parse(raw) : null;
}

function need() {
  const u = me();
  if (!u) { location.href = 'login.html'; return null; }
  return u;
}

function flash(msg) { sessionStorage.setItem(FLASH_KEY, msg); }
function go(url, msg) { if (msg) flash(msg); location.href = url; }
function param(name) { return new URLSearchParams(location.search).get(name) || ''; }
function catName(db, id) { return db.categories.find(c => c.category_id === Number(id))?.name || ''; }
function locName(db, id) { return db.locations.find(l => l.location_id === Number(id))?.name || ''; }
function studentById(db, id) { return db.students.find(s => s.student_id === Number(id)); }

function maskName(name) {
  const n = String(name || 'User').trim();
  return n.length <= 2 ? `${n[0]}*` : `${n[0]}${'*'.repeat(Math.min(4, n.length - 1))}`;
}

function findSmartMatches(db, item) {
  const opposite = item.type === 'Lost' ? 'Found' : 'Lost';
  const words = `${item.title} ${item.description || ''}`.toLowerCase().split(/[^a-z0-9]+/).filter(w => w.length > 2);
  return db.items
    .filter(x => x.type === opposite && x.status === 'Open' && x.item_id !== item.item_id)
    .map(x => {
      let score = 0;
      if (x.category_id === item.category_id) score += 45;
      if (x.location_id === item.location_id) score += 25;
      const text = `${x.title} ${x.description || ''}`.toLowerCase();
      score += Math.min(25, words.filter(w => text.includes(w)).length * 10);
      const diffDays = Math.abs((new Date(x.item_date) - new Date(item.item_date)) / 86400000);
      if (!isNaN(diffDays) && diffDays <= 7) score += 5;
      return { item: x, score: Math.min(99, score) };
    })
    .filter(m => m.score >= 35)
    .sort((a, b) => b.score - a.score);
}

function compressImage(file, maxW = 520) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = ev => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxW / img.width);
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.72));
      };
      img.onerror = reject;
      img.src = ev.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function itemRowHtml(db, i) {
  const thumb = i.image_url ? `<img src="${e(i.image_url)}" alt="" style="width:42px;height:42px;object-fit:cover;border-radius:10px;grid-row:1/3">` : '';
  return `<a class="row" href="item.html?id=${i.item_id}">${thumb}<b class="chip ${i.type.toLowerCase()}">${e(i.type)}</b><span class="t">${e(i.title)}</span><span>${e(catName(db, i.category_id))} / ${e(locName(db, i.location_id))}</span><span>${e(i.item_date)}</span></a>`;
}

async function renderShell() {
  const u = me();
  const frame = document.querySelector('.frame');
  if (!frame || frame.dataset.shellReady) return;
  frame.dataset.shellReady = '1';

  const page = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
  let pending = 0;
  if (u) {
    try {
      const db = await loadDB();
      pending = db.claims.filter(c => c.status === 'Pending' && db.items.find(i => i.item_id === c.item_id)?.reported_by === u.id).length;
    } catch (_) {}
  }

  const today = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
  const header = document.createElement('header');
  header.className = 'app-head';
  header.innerHTML = `
    <a class="head-avatar" href="${u ? 'claims.html' : 'login.html'}" title="${u ? e(u.name) : 'Login'}">
      ${u ? e(u.name[0].toUpperCase()) : 'L'}
    </a>
    <div class="head-mid">
      <b>${u ? `Hello, ${e(u.name.split(' ')[0])}` : 'Lostfy'}</b>
      <small>Today, ${e(today)}</small>
    </div>
    ${u
      ? `<div style="display:flex;gap:6px;align-items:center">
           <a class="head-btn" href="items.html" title="Search"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg></a>
           <a class="btn sm w" href="#" id="logout-btn">Logout</a>
         </div>`
      : `<div style="display:flex;gap:6px;align-items:center">
           <a class="btn sm w" href="login.html">Login</a>
           <a class="btn sm b" href="register.html">Sign Up</a>
         </div>`
    }
  `;
  frame.prepend(header);

  const logoutBtn = document.getElementById('logout-btn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', ev => {
      ev.preventDefault();
      localStorage.removeItem(USER_KEY);
      go('index.html');
    });
  }

  const f = sessionStorage.getItem(FLASH_KEY);
  const flashBox = document.getElementById('flash');
  if (f && flashBox) {
    flashBox.innerHTML = `<p class="note">${e(f)}</p>`;
    sessionStorage.removeItem(FLASH_KEY);
  }

  const fifthHref = u ? (u.role === 'admin' ? 'admin.html' : 'claims.html') : 'login.html';
  const fifthActive = (u && u.role === 'admin' && page === 'admin.html') || page === 'claims.html' || (!u && (page === 'login.html' || page === 'register.html'));

  const pnav = document.createElement('nav');
  pnav.className = 'pill-nav';
  pnav.innerHTML = `
    <a href="index.html" class="${page === 'index.html' || page === '' ? 'active' : ''}" title="Home">
      <svg viewBox="0 0 24 24"><path d="M3 10.5 12 3l9 7.5V21h-6v-6H9v6H3z"/></svg>
    </a>
    <a href="items.html" class="${page === 'items.html' || page === 'item.html' ? 'active' : ''}" title="Items">
      <svg viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>
    </a>
    <a href="report.html" class="${page === 'report.html' ? 'active' : ''}" title="Report">
      <svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="5"/><path d="M12 8v8M8 12h8"/></svg>
    </a>
    <a href="chats.html" class="${page === 'chats.html' || page === 'chat.html' ? 'active' : ''}" title="Chats">
      <svg viewBox="0 0 24 24"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
    </a>
    <a href="${fifthHref}" class="${fifthActive ? 'active' : ''}" title="${u ? 'Claims / Account' : 'Login'}">
      <svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>
      ${pending ? `<i class="nav-dot"></i>` : ''}
    </a>
  `;
  frame.appendChild(pnav);
}

document.addEventListener('DOMContentLoaded', renderShell);
