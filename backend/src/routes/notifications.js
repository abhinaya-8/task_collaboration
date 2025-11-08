import { Router } from 'express';
import { authRequired } from '../middleware/auth.js';
import { Notification } from '../models/Notification.js';

const router = Router();

router.use(authRequired);

router.get('/', async (req, res) => {
  const items = await Notification.find({ user: req.user.id }).sort({ createdAt: -1 }).lean();
  res.json(items.map((n) => ({ ...n, id: String(n._id) })));
});

router.post('/', async (req, res) => {
  const { message, type, meta } = req.body || {};
  if (!message) return res.status(400).json({ error: 'message is required' });
  const doc = await Notification.create({ user: req.user.id, message, type: type || 'info', meta: meta || {} });
  res.status(201).json({ id: String(doc._id), message: doc.message, type: doc.type, meta: doc.meta, read: doc.read, createdAt: doc.createdAt });
});

router.patch('/:id/read', async (req, res) => {
  await Notification.findOneAndUpdate({ _id: req.params.id, user: req.user.id }, { $set: { read: true } });
  res.status(204).end();
});

export default router;
