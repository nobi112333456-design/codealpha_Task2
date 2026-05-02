const express = require('express');
const router = express.Router();
const db = require('../db');
const auth = require('../middleware/auth');

// GET /api/users/search?q=query
router.get('/search', auth, (req, res) => {
  const { q } = req.query;
  if (!q || q.trim().length < 1) return res.json([]);

  const users = db.prepare(`
    SELECT u.id, u.username, u.display_name, u.bio, u.avatar_color,
      (SELECT COUNT(*) FROM followers WHERE following_id = u.id) as followers_count,
      (SELECT COUNT(*) FROM followers WHERE follower_id = u.id) as following_count,
      EXISTS(SELECT 1 FROM followers WHERE follower_id = ? AND following_id = u.id) as is_following
    FROM users u
    WHERE (u.username LIKE ? OR u.display_name LIKE ?)
      AND u.id != ?
    LIMIT 20
  `).all([req.user.id, `%${q}%`, `%${q}%`, req.user.id]);

  res.json(users);
});

// GET /api/users/me
router.get('/me', auth, (req, res) => {
  const user = db.prepare(`
    SELECT u.id, u.username, u.display_name, u.bio, u.avatar_color, u.created_at,
      (SELECT COUNT(*) FROM posts WHERE user_id = u.id) as posts_count,
      (SELECT COUNT(*) FROM followers WHERE following_id = u.id) as followers_count,
      (SELECT COUNT(*) FROM followers WHERE follower_id = u.id) as following_count
    FROM users u WHERE u.id = ?
  `).get([req.user.id]);

  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json(user);
});

// GET /api/users/:username
router.get('/:username', auth, (req, res) => {
  const user = db.prepare(`
    SELECT u.id, u.username, u.display_name, u.bio, u.avatar_color, u.created_at,
      (SELECT COUNT(*) FROM posts WHERE user_id = u.id) as posts_count,
      (SELECT COUNT(*) FROM followers WHERE following_id = u.id) as followers_count,
      (SELECT COUNT(*) FROM followers WHERE follower_id = u.id) as following_count,
      EXISTS(SELECT 1 FROM followers WHERE follower_id = ? AND following_id = u.id) as is_following
    FROM users u WHERE u.username = ?
  `).get([req.user.id, req.params.username]);

  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json(user);
});

// GET /api/users/:username/posts
router.get('/:username/posts', auth, (req, res) => {
  const user = db.prepare('SELECT id FROM users WHERE username = ?').get([req.params.username]);
  if (!user) return res.status(404).json({ error: 'User not found' });

  const posts = db.prepare(`
    SELECT p.*, u.username, u.display_name, u.avatar_color,
      (SELECT COUNT(*) FROM likes WHERE post_id = p.id) as likes_count,
      (SELECT COUNT(*) FROM comments WHERE post_id = p.id) as comments_count,
      EXISTS(SELECT 1 FROM likes WHERE user_id = ? AND post_id = p.id) as liked_by_me
    FROM posts p
    JOIN users u ON u.id = p.user_id
    WHERE p.user_id = ?
    ORDER BY p.created_at DESC
  `).all([req.user.id, user.id]);

  res.json(posts);
});

// GET /api/users/:username/followers
router.get('/:username/followers', auth, (req, res) => {
  const user = db.prepare('SELECT id FROM users WHERE username = ?').get([req.params.username]);
  if (!user) return res.status(404).json({ error: 'User not found' });

  const followers = db.prepare(`
    SELECT u.id, u.username, u.display_name, u.avatar_color,
      EXISTS(SELECT 1 FROM followers WHERE follower_id = ? AND following_id = u.id) as is_following
    FROM followers f
    JOIN users u ON u.id = f.follower_id
    WHERE f.following_id = ?
    ORDER BY f.created_at DESC
  `).all([req.user.id, user.id]);

  res.json(followers);
});

// GET /api/users/:username/following
router.get('/:username/following', auth, (req, res) => {
  const user = db.prepare('SELECT id FROM users WHERE username = ?').get([req.params.username]);
  if (!user) return res.status(404).json({ error: 'User not found' });

  const following = db.prepare(`
    SELECT u.id, u.username, u.display_name, u.avatar_color,
      EXISTS(SELECT 1 FROM followers WHERE follower_id = ? AND following_id = u.id) as is_following
    FROM followers f
    JOIN users u ON u.id = f.following_id
    WHERE f.follower_id = ?
    ORDER BY f.created_at DESC
  `).all([req.user.id, user.id]);

  res.json(following);
});

// POST /api/users/:username/follow
router.post('/:username/follow', auth, (req, res) => {
  const target = db.prepare('SELECT id FROM users WHERE username = ?').get([req.params.username]);
  if (!target) return res.status(404).json({ error: 'User not found' });
  if (target.id === req.user.id) return res.status(400).json({ error: 'Cannot follow yourself' });

  const existing = db.prepare('SELECT 1 FROM followers WHERE follower_id = ? AND following_id = ?').get([req.user.id, target.id]);
  if (existing) return res.status(400).json({ error: 'Already following' });

  db.prepare('INSERT INTO followers (follower_id, following_id) VALUES (?, ?)').run([req.user.id, target.id]);
  res.json({ success: true, following: true });
});

// DELETE /api/users/:username/follow
router.delete('/:username/follow', auth, (req, res) => {
  const target = db.prepare('SELECT id FROM users WHERE username = ?').get([req.params.username]);
  if (!target) return res.status(404).json({ error: 'User not found' });

  db.prepare('DELETE FROM followers WHERE follower_id = ? AND following_id = ?').run([req.user.id, target.id]);
  res.json({ success: true, following: false });
});

// PUT /api/users/me
router.put('/me', auth, (req, res) => {
  const { display_name, bio } = req.body;
  if (!display_name) return res.status(400).json({ error: 'Display name required' });

  db.prepare('UPDATE users SET display_name = ?, bio = ? WHERE id = ?').run([display_name, bio || '', req.user.id]);

  const user = db.prepare(`
    SELECT u.id, u.username, u.display_name, u.bio, u.avatar_color, u.created_at,
      (SELECT COUNT(*) FROM posts WHERE user_id = u.id) as posts_count,
      (SELECT COUNT(*) FROM followers WHERE following_id = u.id) as followers_count,
      (SELECT COUNT(*) FROM followers WHERE follower_id = u.id) as following_count
    FROM users u WHERE u.id = ?
  `).get([req.user.id]);

  res.json(user);
});

module.exports = router;
