import { Task } from '../models/Task.js';
import { User } from '../models/User.js';
import { Project } from '../models/Project.js';
import { Notification } from '../models/Notification.js';
import { sendDeadlineReminderEmail } from './emailService.js';

/**
 * Check for upcoming task deadlines and send reminders
 */
export async function checkTaskDeadlines(io) {
  try {
    const now = new Date();
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(23, 59, 59, 999);

    // Find tasks with deadlines in the next 24 hours (1 day before deadline)
    // Support both old (assignee) and new (assignees) schema
    const upcomingTasks = await Task.find({
      dueDate: {
        $gte: now,
        $lte: tomorrow
      },
      $or: [
        { assignee: { $exists: true, $ne: null } },
        { assignees: { $exists: true, $ne: [] } }
      ]
    })
      .populate('assignee', 'name email')
      .populate('assignees', 'name email')
      .populate('project', 'title')
      .lean();

    console.log(`📅 Found ${upcomingTasks.length} tasks due within 1 day`);

    for (const task of upcomingTasks) {
      // Get all assignees (support both old and new schema)
      const assignees = [];
      if (task.assignees && task.assignees.length > 0) {
        assignees.push(...task.assignees);
      } else if (task.assignee) {
        assignees.push(task.assignee);
      }

      if (assignees.length === 0) continue;

      const daysUntilDue = Math.ceil((new Date(task.dueDate) - now) / (1000 * 60 * 60 * 24));
      
      // Send reminder to each assignee
      for (const assignee of assignees) {
        if (!assignee || !assignee._id) continue;

        // Check if we already sent a reminder for this task to this user today
        const existingReminder = await Notification.findOne({
          user: assignee._id,
          type: 'deadline_reminder',
          'meta.taskId': String(task._id),
          createdAt: { $gte: new Date(now - 24 * 60 * 60 * 1000) } // Last 24 hours
        });

        if (existingReminder) {
          console.log(`⏭️  Skipping duplicate reminder for task ${task._id} to user ${assignee._id}`);
          continue;
        }

        // Only urgent reminders (due today or tomorrow)
        const urgency = 'urgent';
        const message = `⚠️ URGENT: Task "${task.title}" is due ${daysUntilDue === 0 ? 'today' : 'tomorrow'}!`;

        // Create notification in database
        const notification = await Notification.create({
          user: assignee._id,
          type: 'deadline_reminder',
          message,
          meta: {
            taskId: String(task._id),
            projectId: String(task.project._id),
            projectTitle: task.project.title,
            taskTitle: task.title,
            dueDate: task.dueDate,
            daysUntilDue,
            urgency
          },
          read: false
        });

        console.log(`✅ Created deadline reminder notification: ${notification._id}`);

        // Send email reminder
        try {
          await sendDeadlineReminderEmail({
            userEmail: assignee.email,
            userName: assignee.name,
            taskTitle: task.title,
            taskDescription: task.description || 'No description',
            dueDate: task.dueDate,
            daysUntilDue,
            projectTitle: task.project.title,
            urgency
          });
        } catch (emailError) {
          console.error('❌ Failed to send deadline reminder email:', emailError);
        }

        // Send real-time notification via Socket.io
        if (io) {
          const notificationPayload = {
            id: String(notification._id),
            message: notification.message,
            type: notification.type,
            meta: notification.meta,
            read: notification.read,
            createdAt: notification.createdAt
          };
          
          io.to(String(assignee._id)).emit('notification', notificationPayload);
          console.log(`🔔 Real-time deadline reminder sent to user: ${assignee._id}`);
        }
      }
    }

    return { success: true, remindersCreated: upcomingTasks.length };
  } catch (error) {
    console.error('❌ Error checking task deadlines:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Check for upcoming project deadlines (if you add project deadlines in the future)
 */
export async function checkProjectDeadlines(io) {
  try {
    // This is a placeholder for future project deadline functionality
    // You can add a 'deadline' field to Project model and implement similar logic
    console.log('📋 Project deadline checking not yet implemented');
    return { success: true, remindersCreated: 0 };
  } catch (error) {
    console.error('❌ Error checking project deadlines:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Run all deadline checks
 */
export async function runDeadlineChecks(io) {
  console.log('🕐 Running deadline checks...');
  
  const taskResults = await checkTaskDeadlines(io);
  const projectResults = await checkProjectDeadlines(io);
  
  console.log('✅ Deadline checks completed');
  
  return {
    success: true,
    tasks: taskResults,
    projects: projectResults
  };
}
