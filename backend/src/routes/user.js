import { Router } from 'express';
import { z } from 'zod';
import { authRequired } from '../middleware/auth.js';
import { User } from '../models/User.js';

const router = Router();

router.use(authRequired);

// Get user profile with preferences
router.get('/profile', async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-passwordHash');
    if (!user) return res.status(404).json({ error: 'User not found' });
    
    res.json({
      id: String(user._id),
      name: user.name,
      email: user.email,
      avatar: user.avatar,
      preferences: user.preferences || {},
      lastLogin: user.lastLogin,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    });
  } catch (e) {
    res.status(500).json({ error: 'Failed to fetch profile' });
  }
});

// Update user profile
router.patch('/profile', async (req, res) => {
  const schema = z.object({
    name: z.string().min(1).optional(),
    avatar: z.string().optional(),
  });
  
  try {
    const updates = schema.parse(req.body);
    const user = await User.findByIdAndUpdate(
      req.user.id,
      { $set: updates },
      { new: true, runValidators: true }
    ).select('-passwordHash');
    
    if (!user) return res.status(404).json({ error: 'User not found' });
    
    res.json({
      id: String(user._id),
      name: user.name,
      email: user.email,
      avatar: user.avatar,
      preferences: user.preferences || {},
    });
  } catch (e) {
    if (e instanceof z.ZodError) {
      return res.status(400).json({ error: 'Invalid profile data' });
    }
    res.status(500).json({ error: 'Failed to update profile' });
  }
});

// Get user preferences
router.get('/preferences', async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('preferences');
    if (!user) return res.status(404).json({ error: 'User not found' });
    
    res.json(user.preferences || {});
  } catch (e) {
    res.status(500).json({ error: 'Failed to fetch preferences' });
  }
});

// Update user preferences
router.patch('/preferences', async (req, res) => {
  const schema = z.object({
    theme: z.enum(['light', 'dark', 'system']).optional(),
    notifications: z.boolean().optional(),
    emailNotifications: z.boolean().optional(),
    language: z.string().optional(),
  });
  
  try {
    const updates = schema.parse(req.body);
    const user = await User.findByIdAndUpdate(
      req.user.id,
      { $set: { preferences: updates } },
      { new: true, runValidators: true }
    ).select('preferences');
    
    if (!user) return res.status(404).json({ error: 'User not found' });
    
    res.json(user.preferences || {});
  } catch (e) {
    if (e instanceof z.ZodError) {
      return res.status(400).json({ error: 'Invalid preferences data' });
    }
    res.status(500).json({ error: 'Failed to update preferences' });
  }
});

// Update last activity (called periodically by frontend)
router.post('/activity', async (req, res) => {
  try {
    await User.findByIdAndUpdate(req.user.id, {
      $set: { lastActivity: new Date() }
    });
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ error: 'Failed to update activity' });
  }
});

export default router;
