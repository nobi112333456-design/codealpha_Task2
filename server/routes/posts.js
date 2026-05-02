const express = require('express');
const router = express.Router();
const db = require('../db');
const auth = require('../middleware/auth');

// GET /api/posts/feed
router.get('/feed', auth, (req, res) => {
  const posts = db.prepare(`
    SELECT p.*, u.username, u.display_name, u.avatar_color,
      (SELECT COUNT(*) FROM likes WHERE post_id = p.id) as likes_count,
      (SELECT COUNT(*) FROM comments WHERE post_id = p.id) as comments_count,
      EXISTS(SELECT 1 FROM likes WHERE user_id = ? AND post_id = p.id) as liked_by_me
    FROM posts p
    JOIN users u ON u.id = p.user_id
    WHERE p.user_id = ?
       OR p.user_id IN (SELECT following_id FROM followers WHERE follower_id = ?)
    ORDER BY p.created_at DESC
    LIMIT 50
  `).all([req.user.id, req.user.id, req.user.id]);

  res.json(posts);
});

// GET /api/posts/explore
router.get('/explore', auth, (req, res) => {
  const posts = db.prepare(`
    SELECT p.*, u.username, u.display_name, u.avatar_color,
      (SELECT COUNT(*) FROM likes WHERE post_id = p.id) as likes_count,
      (SELECT COUNT(*) FROM comments WHERE post_id = p.id) as comments_count,
      EXISTS(SELECT 1 FROM likes WHERE user_id = ? AND post_id = p.id) as liked_by_me
    FROM posts p
    JOIN users u ON u.id = p.user_id
    ORDER BY p.created_at DESC
    LIMIT 50
  `).all([req.user.id]);

  res.json(posts);
});

// GET /api/posts/:id
router.get('/:id', auth, (req, res) => {
  const post = db.prepare(`
    SELECT p.*, u.username, u.display_name, u.avatar_color,
      (SELECT COUNT(*) FROM likes WHERE post_id = p.id) as likes_count,
      (SELECT COUNT(*) FROM comments WHERE post_id = p.id) as comments_count,
      EXISTS(SELECT 1 FROM likes WHERE user_id = ? AND post_id = p.id) as liked_by_me
    FROM posts p
    JOIN users u ON u.id = p.user_id
    WHERE p.id = ?
  `).get([req.user.id, req.params.id]);

  if (!post) return res.status(404).json({ error: 'Post not found' });
  res.json(post);
});

// POST /api/posts
router.post('/', auth, (req, res) => {
  const { content, image_url } = req.body;
  if (!content || content.trim().length === 0) {
    return res.status(400).json({ error: 'Content is required' });
  }
  if (content.length > 500) {
    return res.status(400).json({ error: 'Post too long (max 500 chars)' });
  }

  const result = db.prepare(
    'INSERT INTO posts (user_id, content, image_url) VALUES (?, ?, ?)'
  ).run([req.user.id, content.trim(), image_url || null]);

  const post = db.prepare(`
    SELECT p.*, u.username, u.display_name, u.avatar_color,
      0 as likes_count, 0 as comments_count, 0 as liked_by_me
    FROM posts p
    JOIN users u ON u.id = p.user_id
    WHERE p.id = ?
  `).get([result.lastInsertRowid]);

  res.status(201).json(post);
});

// DELETE /api/posts/:id
router.delete('/:id', auth, (req, res) => {
  const post = db.prepare('SELECT * FROM posts WHERE id = ?').get([req.params.id]);
  if (!post) return res.status(404).json({ error: 'Post not found' });
  if (post.user_id !== req.user.id) return res.status(403).json({ error: 'Forbidden' });

  db.prepare('DELETE FROM posts WHERE id = ?').run([req.params.id]);
  res.json({ success: true });
});

// POST /api/posts/:id/like
router.post('/:id/like', auth, (req, res) => {
  const post = db.prepare('SELECT id FROM posts WHERE id = ?').get([req.params.id]);
  if (!post) return res.status(404).json({ error: 'Post not found' });

  const existing = db.prepare('SELECT 1 FROM likes WHERE user_id = ? AND post_id = ?').get([req.user.id, req.params.id]);
  if (existing) {
    db.prepare('DELETE FROM likes WHERE user_id = ? AND post_id = ?').run([req.user.id, req.params.id]);
    const count = db.prepare('SELECT COUNT(*) as c FROM likes WHERE post_id = ?').get([req.params.id]).c;
    return res.json({ liked: false, likes_count: count });
  }

  db.prepare('INSERT INTO likes (user_id, post_id) VALUES (?, ?)').run([req.user.id, req.params.id]);
  const count = db.prepare('SELECT COUNT(*) as c FROM likes WHERE post_id = ?').get([req.params.id]).c;
  res.json({ liked: true, likes_count: count });
});

module.exports = router;
