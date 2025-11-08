import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { User } from '../models/User.js';
import { signToken, authRequired } from '../middleware/auth.js';

const router = Router();

const credentialsSchema = z.object({
  name: z.string().min(1).optional(),
  email: z.string().email(),
  password: z.string().min(6),
});

router.post('/signup', async (req, res) => {
  try {
    const { name, email, password } = credentialsSchema.parse(req.body);
    const normalizedEmail = email.toLowerCase();

    console.log('🔍 Checking for existing email:', normalizedEmail);
    const exists = await User.findOne({ email: normalizedEmail });
    console.log('🔍 Found existing user:', exists);

    if (exists) return res.status(400).json({ error: 'Email already in use' });

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({
      name: name || normalizedEmail.split('@')[0],
      email: normalizedEmail,
      passwordHash,
    });

    const token = signToken(user);
    res.json({ token, user: { id: String(user._id), name: user.name, email: user.email } });
  } catch (e) {
    console.error('❌ Signup error:', e);
    if (e instanceof z.ZodError) {
      const msg = e.errors?.[0]?.message || 'Invalid signup data';
      return res.status(400).json({ error: msg });
    }
    return res.status(400).json({ error: 'Invalid signup data' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = credentialsSchema.pick({ email: true, password: true }).parse(req.body);
    const normEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: normEmail });
    if (!user) return res.status(401).json({ error: 'Invalid credentials' });
    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) return res.status(401).json({ error: 'Invalid credentials' });
    
    // Update last login time
    user.lastLogin = new Date();
    await user.save();
    
    const token = signToken(user);
    res.json({ 
      token, 
      user: { 
        id: String(user._id), 
        name: user.name, 
        email: user.email,
        avatar: user.avatar,
        preferences: user.preferences || {}
      } 
    });
  } catch (e) {
    if (e instanceof z.ZodError) {
      const msg = e.errors?.[0]?.message || 'Invalid login data';
      return res.status(400).json({ error: msg });
    }
    return res.status(400).json({ error: 'Invalid login data' });
  }
});

router.get('/me', authRequired, async (req, res) => {
  res.json({ user: req.user });
});

export default router;
