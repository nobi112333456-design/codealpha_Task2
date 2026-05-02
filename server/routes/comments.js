const express = require('express');
const router = express.Router();
const db = require('../db');
const auth = require('../middleware/auth');

// GET /api/comments/:postId
router.get('/:postId', auth, (req, res) => {
  const post = db.prepare('SELECT id FROM posts WHERE id = ?').get([req.params.postId]);
  if (!post) return res.status(404).json({ error: 'Post not found' });

  const comments = db.prepare(`
    SELECT c.*, u.username, u.display_name, u.avatar_color
    FROM comments c
    JOIN users u ON u.id = c.user_id
    WHERE c.post_id = ?
    ORDER BY c.created_at ASC
  `).all([req.params.postId]);

  res.json(comments);
});

// POST /api/comments/:postId
router.post('/:postId', auth, (req, res) => {
  const post = db.prepare('SELECT id FROM posts WHERE id = ?').get([req.params.postId]);
  if (!post) return res.status(404).json({ error: 'Post not found' });

  const { content } = req.body;
  if (!content || content.trim().length === 0) {
    return res.status(400).json({ error: 'Comment content is required' });
  }
  if (content.length > 300) {
    return res.status(400).json({ error: 'Comment too long (max 300 chars)' });
  }

  const result = db.prepare(
    'INSERT INTO comments (post_id, user_id, content) VALUES (?, ?, ?)'
  ).run([req.params.postId, req.user.id, content.trim()]);

  const comment = db.prepare(`
    SELECT c.*, u.username, u.display_name, u.avatar_color
    FROM comments c
    JOIN users u ON u.id = c.user_id
    WHERE c.id = ?
  `).get([result.lastInsertRowid]);

  res.status(201).json(comment);
});

// DELETE /api/comments/:postId/:commentId
router.delete('/:postId/:commentId', auth, (req, res) => {
  const comment = db.prepare('SELECT * FROM comments WHERE id = ? AND post_id = ?').get([req.params.commentId, req.params.postId]);
  if (!comment) return res.status(404).json({ error: 'Comment not found' });

  const post = db.prepare('SELECT user_id FROM posts WHERE id = ?').get([req.params.postId]);
  if (comment.user_id !== req.user.id && post.user_id !== req.user.id) {
    return res.status(403).json({ error: 'Forbidden' });
  }

  db.prepare('DELETE FROM comments WHERE id = ?').run([req.params.commentId]);
  res.json({ success: true });
});

module.exports = router;
