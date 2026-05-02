// ===== APP STATE & ROUTER =====
let currentUser = null;

function timeAgo(dateStr) {
  const now = new Date(), d = new Date(dateStr + (dateStr.endsWith('Z') ? '' : 'Z'));
  const s = Math.floor((now - d) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s/60)}m`;
  if (s < 86400) return `${Math.floor(s/3600)}h`;
  return `${Math.floor(s/86400)}d`;
}

function setAvatar(el, user) {
  el.style.background = `linear-gradient(135deg, ${user.avatar_color}, ${user.avatar_color}aa)`;
  el.textContent = (user.display_name || user.username || '?')[0].toUpperCase();
}

function showToast(msg, type = 'success') {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.className = `toast ${type === 'error' ? 'error' : ''}`;
  t.classList.remove('hidden');
  setTimeout(() => t.classList.add('hidden'), 2800);
}

function showPage(name) {
  document.querySelectorAll('.content-page').forEach(p => p.classList.add('hidden'));
  document.getElementById(`page-${name}`)?.classList.remove('hidden');
  // Nav highlight
  ['feed','explore','profile'].forEach(n => {
    document.getElementById(`nav-${n}`)?.classList.toggle('active', n === name);
    document.getElementById(`mob-${n}`)?.classList.toggle('active', n === name);
  });
}

function navigate(path, push = true) {
  if (push) history.pushState({}, '', '#' + path);
  const parts = path.split('/').filter(Boolean);
  const page = parts[0];
  if (page === 'feed') { showPage('feed'); loadFeed(); }
  else if (page === 'explore') { showPage('explore'); loadExplore(); }
  else if (page === 'profile') { showPage('profile'); loadProfile(parts[1] || null); }
  else if (page === 'post') { showPage('post'); loadPostDetail(parts[1]); }
  else navigate('/feed');
}

window.addEventListener('popstate', () => {
  const hash = location.hash.replace('#','') || '/feed';
  navigate(hash, false);
});

async function init() {
  const token = localStorage.getItem('token');
  if (!token) { showAuth(); return; }
  try {
    currentUser = await api.getMe();
    showApp();
    updateSidebarUser();
    const hash = location.hash.replace('#','') || '/feed';
    navigate(hash, false);
  } catch {
    localStorage.removeItem('token');
    showAuth();
  }
}

function showAuth() {
  document.getElementById('page-auth').classList.remove('hidden');
  document.getElementById('page-app').classList.add('hidden');
}

function showApp() {
  document.getElementById('page-auth').classList.add('hidden');
  document.getElementById('page-app').classList.remove('hidden');
}

function updateSidebarUser() {
  if (!currentUser) return;
  const av = document.getElementById('sidebar-avatar');
  setAvatar(av, currentUser);
  document.getElementById('sidebar-name').textContent = currentUser.display_name;
  document.getElementById('sidebar-handle').textContent = '@' + currentUser.username;
  const pav = document.getElementById('post-modal-avatar');
  if (pav) setAvatar(pav, currentUser);
}

function handleLogout() {
  localStorage.removeItem('token');
  currentUser = null;
  showAuth();
  showToast('Logged out');
}

// ===== POST MODAL =====
function openPostModal() {
  document.getElementById('modal-post').classList.remove('hidden');
  document.getElementById('post-content').focus();
  updateSidebarUser();
}
function closePostModal() { document.getElementById('modal-post').classList.add('hidden'); }
function closePostModalOutside(e) { if (e.target.id === 'modal-post') closePostModal(); }
function updateCharCount(ta) {
  const left = 500 - ta.value.length;
  const el = document.getElementById('char-count');
  el.textContent = left;
  el.className = 'char-count' + (left < 50 ? ' danger' : left < 100 ? ' warn' : '');
}

async function handleCreatePost(e) {
  e.preventDefault();
  const btn = document.getElementById('post-submit-btn');
  const content = document.getElementById('post-content').value;
  const image_url = document.getElementById('post-image-url').value;
  btn.disabled = true; btn.textContent = 'Posting...';
  try {
    await api.createPost({ content, image_url: image_url || undefined });
    closePostModal();
    document.getElementById('post-content').value = '';
    document.getElementById('post-image-url').value = '';
    showToast('Post published! ✨');
    const hash = location.hash.replace('#','') || '/feed';
    navigate(hash, false);
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    btn.disabled = false; btn.textContent = 'Post';
  }
}

// ===== SHARED: Build Post Card HTML =====
function buildPostCard(p, options = {}) {
  const isOwn = currentUser && p.user_id === currentUser.id;
  const avatarStyle = `background:linear-gradient(135deg,${p.avatar_color},${p.avatar_color}aa)`;
  const initials = (p.display_name || p.username || '?')[0].toUpperCase();
  return `
    <div class="post-card" id="post-card-${p.id}">
      <div class="post-header">
        <div class="avatar avatar-md" style="${avatarStyle}">${initials}</div>
        <div class="post-user-info">
          <div class="post-display-name" onclick="navigate('/profile/${p.username}')">${escHtml(p.display_name)}</div>
          <div class="post-username">@${escHtml(p.username)}</div>
        </div>
        <div class="post-time">${timeAgo(p.created_at)}</div>
      </div>
      <div class="post-content">${escHtml(p.content)}</div>
      ${p.image_url ? `<img class="post-image" src="${escHtml(p.image_url)}" alt="Post image" onerror="this.style.display='none'" loading="lazy"/>` : ''}
      <div class="post-actions">
        <button class="action-btn ${p.liked_by_me ? 'liked' : ''}" onclick="toggleLike(${p.id}, this)" id="like-btn-${p.id}">
          <svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" fill="${p.liked_by_me ? 'currentColor' : 'none'}"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>
          <span id="like-count-${p.id}">${p.likes_count}</span>
        </button>
        <button class="action-btn" onclick="navigate('/post/${p.id}')">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
          <span>${p.comments_count}</span>
        </button>
        ${isOwn ? `<button class="action-btn action-btn-delete" onclick="deletePost(${p.id})">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/></svg>
        </button>` : ''}
      </div>
    </div>`;
}

function escHtml(str) {
  return String(str || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

async function toggleLike(postId, btn) {
  btn.disabled = true;
  try {
    const res = await api.likePost(postId);
    const likeBtn = document.getElementById(`like-btn-${postId}`);
    const svg = likeBtn.querySelector('svg');
    if (res.liked) {
      likeBtn.classList.add('liked');
      svg.setAttribute('fill', 'currentColor');
    } else {
      likeBtn.classList.remove('liked');
      svg.setAttribute('fill', 'none');
    }
    document.getElementById(`like-count-${postId}`).textContent = res.likes_count;
  } catch (err) { showToast(err.message, 'error'); }
  finally { btn.disabled = false; }
}

async function deletePost(postId) {
  if (!confirm('Delete this post?')) return;
  try {
    await api.deletePost(postId);
    document.getElementById(`post-card-${postId}`)?.remove();
    showToast('Post deleted');
  } catch (err) { showToast(err.message, 'error'); }
}

// ===== SEARCH =====
let searchTimeout = null;
async function handleSearch(q) {
  clearTimeout(searchTimeout);
  const resultsEl = document.getElementById('search-results');
  if (!q.trim()) { resultsEl.classList.add('hidden'); return; }
  searchTimeout = setTimeout(async () => {
    try {
      const users = await api.search(q);
      resultsEl.classList.remove('hidden');
      if (!users.length) { resultsEl.innerHTML = '<div class="empty-state"><p>No users found</p></div>'; return; }
      resultsEl.innerHTML = users.map(u => buildUserCard(u)).join('');
    } catch {}
  }, 300);
}

function buildUserCard(u) {
  const avatarStyle = `background:linear-gradient(135deg,${u.avatar_color},${u.avatar_color}aa)`;
  const initials = (u.display_name || u.username || '?')[0].toUpperCase();
  return `<div class="user-card">
    <div class="avatar avatar-md" style="${avatarStyle}">${initials}</div>
    <div class="user-card-info">
      <div class="user-card-name" onclick="navigate('/profile/${u.username}')">${escHtml(u.display_name)}</div>
      <div class="user-card-handle">@${escHtml(u.username)}</div>
      ${u.bio ? `<div class="user-card-bio">${escHtml(u.bio)}</div>` : ''}
    </div>
    <button class="btn ${u.is_following ? 'btn-ghost' : 'btn-primary'} btn-sm"
      onclick="toggleFollow('${u.username}', this, ${u.is_following})">
      ${u.is_following ? 'Following' : 'Follow'}
    </button>
  </div>`;
}

async function toggleFollow(username, btn, isFollowing) {
  btn.disabled = true;
  try {
    if (isFollowing) {
      await api.unfollow(username);
      btn.className = 'btn btn-primary btn-sm';
      btn.textContent = 'Follow';
      btn.onclick = () => toggleFollow(username, btn, false);
    } else {
      await api.follow(username);
      btn.className = 'btn btn-ghost btn-sm';
      btn.textContent = 'Following';
      btn.onclick = () => toggleFollow(username, btn, true);
    }
  } catch (err) { showToast(err.message, 'error'); }
  finally { btn.disabled = false; }
}

init();
