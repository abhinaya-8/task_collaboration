import { Notification } from '../models/Notification.js';
import { sendProjectMemberAddedEmail, sendTaskAssignedEmail, sendTaskCompletedEmail } from './emailService.js';

/**
 * Create notification in DB and optionally send email
 */
async function createNotification({ userId, type, message, meta = {}, sendEmail = false, emailData = null }) {
  try {
    // Save to database
    const notification = await Notification.create({
      user: userId,
      type,
      message,
      meta,
      read: false,
    });

    console.log('✅ Notification created:', notification._id);

    // Send email if requested
    if (sendEmail && emailData) {
      if (type === 'project_member_added') {
        await sendProjectMemberAddedEmail(emailData);
      } else if (type === 'task_assigned') {
        await sendTaskAssignedEmail(emailData);
      } else if (type === 'task_completed') {
        await sendTaskCompletedEmail(emailData);
      }
    }

    return {
      success: true,
      notification: {
        id: String(notification._id),
        message: notification.message,
        type: notification.type,
        meta: notification.meta,
        read: notification.read,
        createdAt: notification.createdAt,
      },
    };
  } catch (error) {
    console.error('❌ Failed to create notification:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Notify when a member is added to a project
 */
export async function notifyProjectMemberAdded({ userId, userEmail, userName, projectId, projectTitle, addedByName, io }) {
  const message = `You've been added to project "${projectTitle}" by ${addedByName}`;
  
  const result = await createNotification({
    userId,
    type: 'project_member_added',
    message,
    meta: { projectId, projectTitle },
    sendEmail: true,
    emailData: {
      memberEmail: userEmail,
      memberName: userName,
      projectTitle,
      addedByName,
    },
  });

  // Emit real-time notification via Socket.io
  if (result.success && io) {
    io.to(userId).emit('notification', result.notification);
    console.log('🔔 Real-time notification sent to user:', userId);
  }

  return result;
}

/**
 * Notify when a task is assigned to a member
 */
export async function notifyTaskAssigned({ userId, userEmail, userName, taskId, taskTitle, taskDescription, taskDeadline, projectId, projectTitle, assignedByName, io }) {
  const message = `You've been assigned to task "${taskTitle}" in project "${projectTitle}" by ${assignedByName}`;
  
  const result = await createNotification({
    userId,
    type: 'task_assigned',
    message,
    meta: { taskId, projectId, projectTitle, taskTitle },
    sendEmail: true,
    emailData: {
      memberEmail: userEmail,
      memberName: userName,
      taskTitle,
      taskDescription,
      taskDeadline,
      projectTitle,
      assignedByName,
    },
  });

  // Emit real-time notification via Socket.io
  if (result.success && io) {
    io.to(userId).emit('notification', result.notification);
    console.log('🔔 Real-time notification sent to user:', userId);
  }

  return result;
}

/**
 * Notify admin when a task is completed by a member
 */
export async function notifyTaskCompleted({ 
  adminId, 
  adminEmail, 
  adminName, 
  taskId, 
  taskTitle, 
  taskDescription,
  projectId, 
  projectTitle, 
  completedByName,
  completedByEmail,
  io 
}) {
  const message = `✅ Task "${taskTitle}" has been completed by ${completedByName}`;
  
  const result = await createNotification({
    userId: adminId,
    type: 'task_completed',
    message,
    meta: { taskId, projectId, projectTitle, taskTitle, completedByName },
    sendEmail: true,
    emailData: {
      adminEmail,
      adminName,
      taskTitle,
      taskDescription,
      projectTitle,
      completedByName,
      completedByEmail,
      taskId,
      projectId,
    },
  });

  // Emit real-time notification via Socket.io
  if (result.success && io) {
    io.to(adminId).emit('notification', result.notification);
    console.log('🔔 Real-time task completion notification sent to admin:', adminId);
  }

  return result;
}
