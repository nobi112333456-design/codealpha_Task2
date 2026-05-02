// ===== POST DETAIL PAGE =====

async function loadPostDetail(postId) {
  const el = document.getElementById('post-detail-content');
  el.innerHTML = '<div class="spinner"></div>';
  try {
    const [post, comments] = await Promise.all([
      api.getPost(postId),
      api.getComments(postId),
    ]);
    el.innerHTML = `
      <div class="post-detail-card">${buildPostCard(post)}</div>
      <div class="comments-section">
        <h3>Comments (${comments.length})</h3>
        <div class="comment-form">
          <div class="avatar avatar-md" id="comment-avatar"></div>
          <textarea id="comment-input" placeholder="Write a comment..." rows="2" maxlength="300"
            onkeydown="if(event.key==='Enter'&&!event.shiftKey){event.preventDefault();submitComment(${postId})}"></textarea>
          <button class="btn btn-primary btn-sm" onclick="submitComment(${postId})">Post</button>
        </div>
        <div id="comments-list">${comments.map(c => buildCommentCard(c, postId)).join('') || '<div class="empty-state"><p>No comments yet. Be the first!</p></div>'}</div>
      </div>
    `;
    if (currentUser) {
      const av = document.getElementById('comment-avatar');
      if (av) setAvatar(av, currentUser);
    }
  } catch {
    el.innerHTML = `<div class="empty-state"><h3>Post not found</h3></div>`;
  }
}

function buildCommentCard(c, postId) {
  const avatarStyle = `background:linear-gradient(135deg,${c.avatar_color},${c.avatar_color}aa)`;
  const initials = (c.display_name || c.username || '?')[0].toUpperCase();
  const isOwn = currentUser && c.user_id === currentUser.id;
  return `<div class="comment-card" id="comment-${c.id}">
    <div class="avatar avatar-sm" style="${avatarStyle}">${initials}</div>
    <div class="comment-body">
      <div class="comment-meta">
        <span class="comment-author" onclick="navigate('/profile/${c.username}')">${escHtml(c.display_name)}</span>
        <span class="comment-time">${timeAgo(c.created_at)}</span>
        ${isOwn ? `<button class="btn-icon" style="margin-left:auto;width:28px;height:28px" onclick="deleteComment(${postId},${c.id})">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/></svg>
        </button>` : ''}
      </div>
      <div class="comment-content">${escHtml(c.content)}</div>
    </div>
  </div>`;
}

async function submitComment(postId) {
  const input = document.getElementById('comment-input');
  const content = input.value.trim();
  if (!content) return;
  input.disabled = true;
  try {
    const comment = await api.addComment(postId, content);
    input.value = '';
    const list = document.getElementById('comments-list');
    const empty = list.querySelector('.empty-state');
    if (empty) empty.remove();
    list.insertAdjacentHTML('afterbegin', buildCommentCard(comment, postId));
    showToast('Comment added!');
  } catch (err) { showToast(err.message, 'error'); }
  finally { input.disabled = false; input.focus(); }
}

async function deleteComment(postId, commentId) {
  try {
    await api.deleteComment(postId, commentId);
    document.getElementById(`comment-${commentId}`)?.remove();
    showToast('Comment deleted');
  } catch (err) { showToast(err.message, 'error'); }
}
