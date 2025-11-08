import { Router } from 'express';
import { z } from 'zod';
import { authRequired } from '../middleware/auth.js';
import { Comment } from '../models/Comment.js';
import { Task } from '../models/Task.js';
import { requireProjectMember, requireProjectAdmin, getUserRole } from '../utils/permissions.js';

const router = Router();

router.use(authRequired);

// List comments for task with visibility filtering
router.get('/tasks/:taskId/comments', async (req, res) => {
  const task = await Task.findById(req.params.taskId).lean();
  if (!task) return res.status(404).json({ error: 'Task not found' });
  const { error } = await requireProjectMember(task.project, req.user.id);
  if (error) return res.status(403).json({ error });

  const comments = await Comment.find({ task: task._id }).lean();
  const filtered = comments.filter((c) => {
    if (c.visibility === 'public') return true;
    const recipients = (c.recipients || []).map(String);
    return recipients.includes(String(req.user.id));
  });
  res.json(filtered.map((c) => ({ ...c, id: String(c._id) })));
});

// Create comment; if private, recipients = author + assignee (if any)
router.post('/tasks/:taskId/comments', async (req, res) => {
  const task = await Task.findById(req.params.taskId).lean();
  if (!task) return res.status(404).json({ error: 'Task not found' });
  const { error } = await requireProjectMember(task.project, req.user.id);
  if (error) return res.status(403).json({ error });
  const schema = z.object({ text: z.string().min(1), visibility: z.enum(['public', 'private']).default('public') });
  try {
    const { text, visibility } = schema.parse(req.body);
    const recipients = visibility === 'private' ? [req.user.id, task.assignee || null].filter(Boolean) : [];
    const comment = await Comment.create({ task: task._id, author: req.user.id, text, visibility, recipients });
    res.status(201).json({ id: String(comment._id) });
  } catch (e) {
    res.status(400).json({ error: 'Invalid comment' });
  }
});

// Delete comment (Owner/Admin can delete any comment, members can delete their own)
router.delete('/tasks/:taskId/comments/:commentId', async (req, res) => {
  try {
    const task = await Task.findById(req.params.taskId).lean();
    if (!task) return res.status(404).json({ error: 'Task not found' });
    
    const comment = await Comment.findById(req.params.commentId).lean();
    if (!comment) return res.status(404).json({ error: 'Comment not found' });
    
    // Check if user is a project member
    const userRole = await getUserRole(task.project, req.user.id);
    if (!userRole) return res.status(403).json({ error: 'Not a project member' });
    
    // Owner and Admin can delete any comment
    if (userRole === 'owner' || userRole === 'admin') {
      await Comment.findByIdAndDelete(req.params.commentId);
      return res.status(204).end();
    }
    
    // Members can only delete their own comments
    if (String(comment.author) !== req.user.id) {
      return res.status(403).json({ error: 'Members can only delete their own comments' });
    }
    
    await Comment.findByIdAndDelete(req.params.commentId);
    res.status(204).end();
  } catch (e) {
    console.error('Delete comment error:', e);
    res.status(500).json({ error: 'Failed to delete comment' });
  }
});

export default router;
