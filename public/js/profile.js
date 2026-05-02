// ===== PROFILE PAGE =====

async function loadProfile(username) {
  const el = document.getElementById('profile-content');
  el.innerHTML = '<div class="spinner"></div>';
  const targetUsername = username || currentUser?.username;
  if (!targetUsername) { navigate('/feed'); return; }
  try {
    const [user, posts] = await Promise.all([
      api.getUser(targetUsername),
      api.getUserPosts(targetUsername),
    ]);
    const isOwnProfile = currentUser && user.id === currentUser.id;
    const avatarStyle = `background:linear-gradient(135deg,${user.avatar_color},${user.avatar_color}aa)`;
    const initials = (user.display_name || user.username || '?')[0].toUpperCase();

    el.innerHTML = `
      <div class="profile-header">
        <div class="profile-top">
          <div style="display:flex;align-items:center;gap:18px;">
            <div class="avatar avatar-xl" style="${avatarStyle}">${initials}</div>
            <div>
              <div class="profile-display-name">${escHtml(user.display_name)}</div>
              <div class="profile-username">@${escHtml(user.username)}</div>
              ${user.bio ? `<div class="profile-bio">${escHtml(user.bio)}</div>` : ''}
            </div>
          </div>
          <div>
            ${isOwnProfile
              ? `<button class="btn btn-ghost btn-sm" onclick="openEditProfile()">Edit Profile</button>`
              : `<button class="btn ${user.is_following ? 'btn-ghost' : 'btn-primary'} btn-sm" id="profile-follow-btn"
                  onclick="profileToggleFollow('${user.username}', ${user.is_following})">
                  ${user.is_following ? 'Following' : 'Follow'}
                </button>`
            }
          </div>
        </div>
        <div class="profile-stats">
          <div class="stat"><div class="stat-value">${user.posts_count}</div><div class="stat-label">Posts</div></div>
          <div class="stat"><div class="stat-value">${user.followers_count}</div><div class="stat-label">Followers</div></div>
          <div class="stat"><div class="stat-value">${user.following_count}</div><div class="stat-label">Following</div></div>
        </div>
      </div>
      <div class="profile-posts-grid" id="profile-posts">
        ${posts.length
          ? posts.map(p => buildPostCard(p)).join('')
          : `<div class="empty-state"><h3>No posts yet</h3><p>${isOwnProfile ? 'Create your first post!' : `${escHtml(user.display_name)} hasn't posted yet.`}</p></div>`
        }
      </div>
      ${isOwnProfile ? buildEditModal(user) : ''}
    `;
  } catch (err) {
    el.innerHTML = `<div class="empty-state"><h3>User not found</h3></div>`;
  }
}

async function profileToggleFollow(username, isFollowing) {
  const btn = document.getElementById('profile-follow-btn');
  if (!btn) return;
  btn.disabled = true;
  try {
    if (isFollowing) {
      await api.unfollow(username);
      btn.className = 'btn btn-primary btn-sm';
      btn.textContent = 'Follow';
      btn.onclick = () => profileToggleFollow(username, false);
    } else {
      await api.follow(username);
      btn.className = 'btn btn-ghost btn-sm';
      btn.textContent = 'Following';
      btn.onclick = () => profileToggleFollow(username, true);
    }
    loadProfile(username);
  } catch (err) { showToast(err.message, 'error'); }
  finally { btn.disabled = false; }
}

function buildEditModal(user) {
  return `
    <div id="modal-edit" class="modal-overlay hidden" onclick="if(event.target.id==='modal-edit')closeEditProfile()">
      <div class="modal glass">
        <div class="modal-header">
          <h3>Edit Profile</h3>
          <button class="btn-icon" onclick="closeEditProfile()">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </div>
        <form onsubmit="handleUpdateProfile(event)">
          <div class="form-group">
            <label>Display Name</label>
            <input type="text" id="edit-display" value="${escHtml(user.display_name)}" required />
          </div>
          <div class="form-group">
            <label>Bio</label>
            <textarea id="edit-bio" rows="3">${escHtml(user.bio || '')}</textarea>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-ghost btn-sm" onclick="closeEditProfile()">Cancel</button>
            <button type="submit" class="btn btn-primary btn-sm" id="edit-save-btn">Save</button>
          </div>
        </form>
      </div>
    </div>`;
}

function openEditProfile() { document.getElementById('modal-edit')?.classList.remove('hidden'); }
function closeEditProfile() { document.getElementById('modal-edit')?.classList.add('hidden'); }

async function handleUpdateProfile(e) {
  e.preventDefault();
  const btn = document.getElementById('edit-save-btn');
  btn.disabled = true; btn.textContent = 'Saving...';
  try {
    const display_name = document.getElementById('edit-display').value.trim();
    const bio = document.getElementById('edit-bio').value.trim();
    currentUser = await api.updateMe({ display_name, bio });
    updateSidebarUser();
    closeEditProfile();
    loadProfile(null);
    showToast('Profile updated!');
  } catch (err) { showToast(err.message, 'error'); }
  finally { btn.disabled = false; btn.textContent = 'Save'; }
}
