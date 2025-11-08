import { Router } from 'express';
import { authRequired } from '../middleware/auth.js';
import { runDeadlineChecks } from '../services/deadlineReminderService.js';

const router = Router();

router.use(authRequired);

// Manually trigger deadline checks (useful for testing)
router.post('/check', async (req, res) => {
  try {
    const io = req.app.get('io');
    const result = await runDeadlineChecks(io);
    res.json({
      success: true,
      message: 'Deadline checks completed',
      result
    });
  } catch (error) {
    console.error('Error running deadline checks:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to run deadline checks'
    });
  }
});

export default router;
