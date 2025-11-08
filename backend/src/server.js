import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cron from 'node-cron';
import { connectDB } from './config/db.js';
import authRoutes from './routes/auth.js';
import userRoutes from './routes/user.js';
import projectRoutes from './routes/projects.js';
import taskRoutes from './routes/tasks.js';
import commentRoutes from './routes/comments.js';
import chatRoutes from './routes/chat.js';
import notificationRoutes from './routes/notifications.js';
import deadlineRoutes from './routes/deadlines.js';
import { runDeadlineChecks } from './services/deadlineReminderService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config();
console.log("Loaded MONGO_URI:", process.env.MONGO_URI);

const app = express();

// Middleware
app.use(cors({
  origin: [
    'https://task-collaboration-frontend.onrender.com',  // ✅ your deployed frontend
    'http://localhost:3000',                             // keep for local testing
    'http://localhost:3001'
  ],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  exposedHeaders: ['Content-Disposition']
}));

app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" },
  contentSecurityPolicy: false
}));
app.use(express.json());
app.use(morgan('dev'));

// Serve uploaded files
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Health check
app.get('/health', (_req, res) => {
  res.json({ ok: true });
});

// Routes
app.use('/auth', authRoutes);
app.use('/user', userRoutes);
app.use('/projects', projectRoutes);
app.use('/', taskRoutes); // /projects/:id/tasks, /tasks/:taskId
app.use('/', commentRoutes); // /tasks/:taskId/comments
app.use('/', chatRoutes); // /projects/:id/chat
app.use('/notifications', notificationRoutes);
app.use('/deadlines', deadlineRoutes);

const PORT = process.env.PORT || 4000;

// Create HTTP server and Socket.io instance
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: [
      'https://task-collaboration-frontend.onrender.com',
      'http://localhost:3000',
      'http://localhost:3001'
    ],
    credentials: true,
  },
});


// Make io accessible in routes
app.set('io', io);

// Socket.io connection handling
io.on('connection', (socket) => {
  console.log('🔌 Client connected:', socket.id);

  // Join user to their own room for targeted notifications
  socket.on('join', (userId) => {
    if (userId) {
      socket.join(userId);
      console.log(`👤 User ${userId} joined their notification room`);
    }
  });

  socket.on('disconnect', () => {
    console.log('🔌 Client disconnected:', socket.id);
  });
});

connectDB()
  .then(() => {
    httpServer.listen(PORT, () => {
      console.log(`🚀 API listening on http://localhost:${PORT}`);
      console.log(`🔔 Socket.io ready for real-time notifications`);
      
      // Schedule deadline reminder checks
      // Run every day at 9:00 AM
      cron.schedule('0 9 * * *', () => {
        console.log('⏰ Running scheduled deadline checks (9:00 AM)...');
        runDeadlineChecks(io);
      });
      
      // Also run at 6:00 PM for urgent reminders
      cron.schedule('0 18 * * *', () => {
        console.log('⏰ Running scheduled deadline checks (6:00 PM)...');
        runDeadlineChecks(io);
      });
      
      // Run once on startup for testing
      console.log('⏰ Running initial deadline check...');
      runDeadlineChecks(io);
      
      console.log('📅 Deadline reminder scheduler active (9:00 AM & 6:00 PM daily)');
    });
  })
  .catch((err) => {
    console.error('Failed to connect DB', err);
    process.exit(1);
  });
