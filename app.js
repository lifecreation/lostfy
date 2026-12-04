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

const DB_KEY = 'lostfy_db_v1';
const USER_KEY = 'lostfy_user';
const FLASH_KEY = 'lostfy_flash';

const SEED_DATA = {
  categories: [
    { category_id: 1, name: 'Phone' },
    { category_id: 2, name: 'ID Card' },
    { category_id: 3, name: 'Bottle' },
    { category_id: 4, name: 'Books' },
    { category_id: 5, name: 'Bag' },
    { category_id: 6, name: 'Wallet' },
    { category_id: 7, name: 'Keys' },
    { category_id: 8, name: 'Other' }
  ],
  locations: [
    { location_id: 1, name: 'Library' },
    { location_id: 2, name: 'Canteen' },
    { location_id: 3, name: 'Block A' },
    { location_id: 4, name: 'Block B' },
    { location_id: 5, name: 'Ground' },
    { location_id: 6, name: 'Hostel' },
    { location_id: 7, name: 'Parking' }
  ],
  students: [],
  items: [],
  claims: [],
  messages: []
};

const ID_COL = {
  categories: 'category_id',
  locations: 'location_id',
  students: 'student_id',
  items: 'item_id',
  claims: 'claim_id',
  messages: 'msg_id'
};

function isFirebaseReady() {
  return typeof firebase !== 'undefined' &&
    FIREBASE_CONFIG.apiKey &&
    !FIREBASE_CONFIG.apiKey.includes('YOUR_API_KEY');
}

function isSupabaseReady() {
  return SUPABASE_URL && !SUPABASE_URL.includes('YOUR_SUPABASE_URL') &&
         SUPABASE_ANON_KEY && !SUPABASE_ANON_KEY.includes('YOUR_SUPABASE_ANON_KEY');
}

function getAuth() {
  if (!isFirebaseReady()) return null;
  if (!firebase.apps.length) firebase.initializeApp(FIREBASE_CONFIG);
  return firebase.auth();
}

function getLocalDB() {
  const raw = localStorage.getItem(DB_KEY);
  if (!raw) {
    localStorage.setItem(DB_KEY, JSON.stringify(SEED_DATA));
    return structuredClone(SEED_DATA);
  }
  return JSON.parse(raw);
}

function saveLocalDB(db) {
  localStorage.setItem(DB_KEY, JSON.stringify(db));
}

function nextId(arr, key) {
  return arr.length ? Math.max(...arr.map(x => Number(x[key]) || 0)) + 1 : 1;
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
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(errText || `HTTP ${res.status}`);
  }
  const text = await res.text();
  return text ? JSON.parse(text) : [];
}

async function loadDB() {
  if (!isSupabaseReady()) return getLocalDB();
  const [categories, locations, students, items, claims, messages] = await Promise.all([
    sbFetch('categories?order=category_id.asc'),
    sbFetch('locations?order=location_id.asc'),
    sbFetch('students?order=student_id.asc'),
    sbFetch('items?order=item_id.asc'),
    sbFetch('claims?order=claim_id.asc'),
    sbFetch('messages?order=msg_id.asc')
  ]);
  return { categories, locations, students, items, claims, messages };
}

async function insertRow(table, row) {
  if (isSupabaseReady()) {
    const rows = await sbFetch(table, { method: 'POST', body: JSON.stringify(row) });
    return rows[0];
  }
  const db = getLocalDB();
  const col = ID_COL[table];
  const created = { [col]: nextId(db[table], col), ...row };
  db[table].push(created);
  saveLocalDB(db);
  return created;
}

async function updateRows(table, sbQuery, patch, localFilter) {
  if (isSupabaseReady()) {
    return sbFetch(`${table}?${sbQuery}`, { method: 'PATCH', body: JSON.stringify(patch) });
  }
  const db = getLocalDB();
  const updated = [];
  db[table].forEach(r => {
    if (localFilter(r)) {
      Object.assign(r, patch);
      updated.push(r);
    }
  });
  saveLocalDB(db);
  return updated;
}

async function deleteById(table, id) {
  const col = ID_COL[table];
  if (isSupabaseReady()) {
    return sbFetch(`${table}?${col}=eq.${id}`, { method: 'DELETE' });
  }
  const db = getLocalDB();
  db[table] = db[table].filter(r => r[col] !== id);
  if (table === 'items') db.claims = db.claims.filter(c => c.item_id !== id);
  saveLocalDB(db);
}

async function syncStudentProfile(fbUser, extra = {}) {
  const email = fbUser.email.toLowerCase();
  if (isSupabaseReady()) {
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
  const db = getLocalDB();
  const existing = db.students.find(s => s.email.toLowerCase() === email);
  if (existing) return existing;
  return insertRow('students', {
    name: extra.name || fbUser.displayName || email.split('@')[0],
    roll_no: extra.roll_no || `STU-${Date.now().toString().slice(-5)}`,
    email,
    phone: extra.phone || null,
    role: 'student'
  });
}

async function loginWithGoogle() {
  const auth = getAuth();
  if (!auth) {
    alert('Please configure FIREBASE_CONFIG in app.js first.');
    return;
  }
  try {
    const provider = new firebase.auth.GoogleAuthProvider();
    const res = await auth.signInWithPopup(provider);
    const s = await syncStudentProfile(res.user);
    localStorage.setItem(USER_KEY, JSON.stringify({
      id: s.student_id,
      name: s.name,
      role: s.role,
      email: s.email,
      uid: res.user.uid
    }));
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
  if (!u) {
    location.href = 'login.html';
    return null;
  }
  return u;
}

function flash(msg) {
  sessionStorage.setItem(FLASH_KEY, msg);
}

function go(url, msg) {
  if (msg) flash(msg);
  location.href = url;
}

function param(name) {
  return new URLSearchParams(location.search).get(name) || '';
}

function catName(db, id) {
  return db.categories.find(c => c.category_id === Number(id))?.name || '';
}

function locName(db, id) {
  return db.locations.find(l => l.location_id === Number(id))?.name || '';
}

function studentById(db, id) {
  return db.students.find(s => s.student_id === Number(id));
}

function itemRowHtml(db, i) {
  return `<a class="row" href="item.html?id=${i.item_id}"><b class="chip ${i.type.toLowerCase()}">${e(i.type)}</b><span class="t">${e(i.title)}</span><span>${e(catName(db, i.category_id))} / ${e(locName(db, i.location_id))}</span><span>${e(i.item_date)}</span></a>`;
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

  const oldNav = frame.querySelector('nav');
  if (oldNav) oldNav.remove();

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
    logoutBtn.addEventListener('click', async ev => {
      ev.preventDefault();
      const auth = getAuth();
      if (auth) await auth.signOut().catch(() => {});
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
