// API wrapper
const BASE = '/api';

function getToken() { return localStorage.getItem('token'); }

async function apiFetch(path, options = {}) {
  const token = getToken();
  const res = await fetch(BASE + path, {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
    ...options,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}

const api = {
  // Auth
  register: (body) => apiFetch('/auth/register', { method: 'POST', body }),
  login: (body) => apiFetch('/auth/login', { method: 'POST', body }),

  // Users
  getMe: () => apiFetch('/users/me'),
  updateMe: (body) => apiFetch('/users/me', { method: 'PUT', body }),
  getUser: (username) => apiFetch(`/users/${username}`),
  getUserPosts: (username) => apiFetch(`/users/${username}/posts`),
  getUserFollowers: (username) => apiFetch(`/users/${username}/followers`),
  getUserFollowing: (username) => apiFetch(`/users/${username}/following`),
  follow: (username) => apiFetch(`/users/${username}/follow`, { method: 'POST' }),
  unfollow: (username) => apiFetch(`/users/${username}/follow`, { method: 'DELETE' }),
  search: (q) => apiFetch(`/users/search?q=${encodeURIComponent(q)}`),

  // Posts
  getFeed: () => apiFetch('/posts/feed'),
  getExplore: () => apiFetch('/posts/explore'),
  getPost: (id) => apiFetch(`/posts/${id}`),
  createPost: (body) => apiFetch('/posts', { method: 'POST', body }),
  deletePost: (id) => apiFetch(`/posts/${id}`, { method: 'DELETE' }),
  likePost: (id) => apiFetch(`/posts/${id}/like`, { method: 'POST' }),

  // Comments
  getComments: (postId) => apiFetch(`/comments/${postId}`),
  addComment: (postId, content) => apiFetch(`/comments/${postId}`, { method: 'POST', body: { content } }),
  deleteComment: (postId, commentId) => apiFetch(`/comments/${postId}/${commentId}`, { method: 'DELETE' }),
};
