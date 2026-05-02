// ===== FEED PAGE =====

async function loadFeed() {
  const el = document.getElementById('feed-posts');
  el.innerHTML = '<div class="spinner"></div>';
  try {
    const posts = await api.getFeed();
    if (!posts.length) {
      el.innerHTML = `<div class="empty-state">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
        <h3>Your feed is empty</h3>
        <p>Follow some people in Explore to see their posts here!</p>
      </div>`;
      return;
    }
    el.innerHTML = posts.map(p => buildPostCard(p)).join('');
  } catch (err) {
    el.innerHTML = `<div class="empty-state"><p>Failed to load feed</p></div>`;
  }
}

async function loadExplore() {
  const el = document.getElementById('explore-posts');
  el.innerHTML = '<div class="spinner"></div>';
  try {
    const posts = await api.getExplore();
    if (!posts.length) {
      el.innerHTML = `<div class="empty-state"><h3>No posts yet</h3><p>Be the first to post!</p></div>`;
      return;
    }
    el.innerHTML = posts.map(p => buildPostCard(p)).join('');
  } catch {
    el.innerHTML = `<div class="empty-state"><p>Failed to load posts</p></div>`;
  }
}
