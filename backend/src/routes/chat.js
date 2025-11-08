import { Router } from 'express';
import { z } from 'zod';
import { authRequired } from '../middleware/auth.js';
import { ChatMessage } from '../models/ChatMessage.js';
import { requireProjectMember } from '../utils/permissions.js';

const router = Router();

router.use(authRequired);

router.get('/projects/:id/chat', async (req, res) => {
  const { error } = await requireProjectMember(req.params.id, req.user.id);
  if (error) return res.status(403).json({ error });
  const messages = await ChatMessage.find({ project: req.params.id })
    .sort({ createdAt: 1 })
    .populate('sender', 'name')
    .lean();
  res.json(
    messages.map((m) => ({
      id: String(m._id),
      senderId: String(m.sender?._id || m.sender),
      senderName: m.sender?.name || 'User',
      text: m.text,
      createdAt: m.createdAt,
    }))
  );
});

router.post('/projects/:id/chat', async (req, res) => {
  const { error } = await requireProjectMember(req.params.id, req.user.id);
  if (error) return res.status(403).json({ error });
  const schema = z.object({ text: z.string().min(1) });
  try {
    const { text } = schema.parse(req.body);
    const msg = await ChatMessage.create({ project: req.params.id, sender: req.user.id, text });
    const populated = await msg.populate('sender', 'name');
    res.status(201).json({
      id: String(populated._id),
      senderId: String(populated.sender?._id || req.user.id),
      senderName: populated.sender?.name || 'User',
      text: populated.text,
      createdAt: populated.createdAt,
    });
  } catch (e) {
    res.status(400).json({ error: 'Invalid chat message' });
  }
});

export default router;
