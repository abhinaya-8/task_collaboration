import nodemailer from 'nodemailer';

// Create reusable transporter
const createTransporter = () => {
  // Use environment variables for email configuration
  const config = {
    host: process.env.EMAIL_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.EMAIL_PORT || '587'),
    secure: process.env.EMAIL_SECURE === 'true', // true for 465, false for other ports
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASSWORD,
    },
  };

  // If no email credentials, use ethereal for testing
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASSWORD) {
    console.warn('⚠️  Email credentials not configured. Emails will be logged only.');
    return null;
  }

  return nodemailer.createTransport(config);
};

const transporter = createTransporter();

/**
 * Send email notification when member is added to project
 */
export async function sendProjectMemberAddedEmail({ memberEmail, memberName, projectTitle, addedByName }) {
  if (!transporter) {
    console.log('📧 [EMAIL MOCK] Project member added:', { memberEmail, projectTitle, addedByName });
    return { success: true, mock: true };
  }

  const subject = `You've been added to project: ${projectTitle}`;
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f9f9f9;">
      <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; border-radius: 10px 10px 0 0; text-align: center;">
        <h1 style="color: white; margin: 0; font-size: 28px;">🎉 Welcome to the Team!</h1>
      </div>
      <div style="background-color: white; padding: 30px; border-radius: 0 0 10px 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
        <p style="font-size: 16px; color: #333; line-height: 1.6;">Hi <strong>${memberName}</strong>,</p>
        <p style="font-size: 16px; color: #333; line-height: 1.6;">
          Great news! <strong>${addedByName}</strong> has added you as a member to the project:
        </p>
        <div style="background-color: #f0f4ff; padding: 20px; border-left: 4px solid #667eea; margin: 20px 0; border-radius: 5px;">
          <h2 style="margin: 0 0 10px 0; color: #667eea; font-size: 20px;">📋 ${projectTitle}</h2>
        </div>
        <p style="font-size: 16px; color: #333; line-height: 1.6;">
          You can now collaborate on tasks, share updates, and contribute to this project.
        </p>
        <div style="text-align: center; margin: 30px 0;">
          <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}" 
             style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 12px 30px; text-decoration: none; border-radius: 25px; font-weight: bold; display: inline-block;">
            View Project
          </a>
        </div>
        <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;">
        <p style="font-size: 14px; color: #999; text-align: center;">
          This is an automated notification from your Task Management System.
        </p>
      </div>
    </div>
  `;

  try {
    const info = await transporter.sendMail({
      from: `"Task Management System" <${process.env.EMAIL_USER}>`,
      to: memberEmail,
      subject,
      html,
    });
    console.log('✅ Project member email sent:', info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('❌ Failed to send project member email:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Send email notification when member is assigned to a task
 */
export async function sendTaskAssignedEmail({ memberEmail, memberName, taskTitle, taskDescription, taskDeadline, projectTitle, assignedByName }) {
  if (!transporter) {
    console.log('📧 [EMAIL MOCK] Task assigned:', { memberEmail, taskTitle, assignedByName });
    return { success: true, mock: true };
  }

  const subject = `New Task Assigned: ${taskTitle}`;
  const deadlineText = taskDeadline ? new Date(taskDeadline).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : 'No deadline set';
  
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f9f9f9;">
      <div style="background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%); padding: 30px; border-radius: 10px 10px 0 0; text-align: center;">
        <h1 style="color: white; margin: 0; font-size: 28px;">📌 New Task Assigned</h1>
      </div>
      <div style="background-color: white; padding: 30px; border-radius: 0 0 10px 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
        <p style="font-size: 16px; color: #333; line-height: 1.6;">Hi <strong>${memberName}</strong>,</p>
        <p style="font-size: 16px; color: #333; line-height: 1.6;">
          <strong>${assignedByName}</strong> has assigned you a new task in project <strong>${projectTitle}</strong>:
        </p>
        <div style="background-color: #fff5f7; padding: 20px; border-left: 4px solid #f5576c; margin: 20px 0; border-radius: 5px;">
          <h2 style="margin: 0 0 15px 0; color: #f5576c; font-size: 22px;">✅ ${taskTitle}</h2>
          ${taskDescription ? `<p style="color: #666; font-size: 15px; line-height: 1.6; margin: 10px 0;"><strong>Description:</strong><br>${taskDescription}</p>` : ''}
          <p style="color: #666; font-size: 15px; margin: 10px 0;">
            <strong>📅 Deadline:</strong> ${deadlineText}
          </p>
        </div>
        <p style="font-size: 16px; color: #333; line-height: 1.6;">
          Please review the task details and start working on it at your earliest convenience.
        </p>
        <div style="text-align: center; margin: 30px 0;">
          <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}" 
             style="background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%); color: white; padding: 12px 30px; text-decoration: none; border-radius: 25px; font-weight: bold; display: inline-block;">
            View Task
          </a>
        </div>
        <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;">
        <p style="font-size: 14px; color: #999; text-align: center;">
          This is an automated notification from your Task Management System.
        </p>
      </div>
    </div>
  `;

  try {
    const info = await transporter.sendMail({
      from: `"Task Management System" <${process.env.EMAIL_USER}>`,
      to: memberEmail,
      subject,
      html,
    });
    console.log('✅ Task assigned email sent:', info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('❌ Failed to send task assigned email:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Send deadline reminder email
 */
export async function sendDeadlineReminderEmail({ userEmail, userName, taskTitle, taskDescription, dueDate, daysUntilDue, projectTitle, urgency }) {
  if (!transporter) {
    console.log('📧 [EMAIL MOCK] Deadline reminder:', { userEmail, taskTitle, daysUntilDue, urgency });
    return { success: true, mock: true };
  }

  const dueDateFormatted = new Date(dueDate).toLocaleDateString('en-US', { 
    weekday: 'long', 
    year: 'numeric', 
    month: 'long', 
    day: 'numeric' 
  });

  let urgencyColor = '#667eea';
  let urgencyIcon = '⏰';
  let urgencyText = 'Reminder';
  
  if (urgency === 'urgent') {
    urgencyColor = '#ef4444';
    urgencyIcon = '⚠️';
    urgencyText = 'URGENT';
  } else if (urgency === 'warning') {
    urgencyColor = '#f59e0b';
    urgencyIcon = '⚡';
    urgencyText = 'Warning';
  }

  const subject = `${urgencyIcon} ${urgencyText}: Task "${taskTitle}" deadline approaching`;
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f9f9f9;">
      <div style="background: linear-gradient(135deg, ${urgencyColor} 0%, ${urgencyColor}dd 100%); padding: 30px; border-radius: 10px 10px 0 0; text-align: center;">
        <h1 style="color: white; margin: 0; font-size: 28px;">${urgencyIcon} Deadline Reminder</h1>
      </div>
      <div style="background-color: white; padding: 30px; border-radius: 0 0 10px 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
        <p style="font-size: 16px; color: #333; line-height: 1.6;">Hi <strong>${userName}</strong>,</p>
        <p style="font-size: 16px; color: #333; line-height: 1.6;">
          This is a ${urgencyText.toLowerCase()} reminder that your task deadline is approaching:
        </p>
        
        <div style="background-color: #fff5f5; padding: 20px; border-left: 4px solid ${urgencyColor}; margin: 20px 0; border-radius: 5px;">
          <h2 style="margin: 0 0 10px 0; color: ${urgencyColor}; font-size: 20px;">📋 ${taskTitle}</h2>
          <p style="margin: 5px 0; color: #666; font-size: 14px;"><strong>Project:</strong> ${projectTitle}</p>
          <p style="margin: 5px 0; color: #666; font-size: 14px;"><strong>Description:</strong> ${taskDescription}</p>
        </div>

        <div style="background-color: #f0f4ff; padding: 20px; border-radius: 5px; margin: 20px 0; text-align: center;">
          <p style="margin: 0; font-size: 14px; color: #666;">Due Date</p>
          <p style="margin: 10px 0 0 0; font-size: 24px; font-weight: bold; color: ${urgencyColor};">
            ${dueDateFormatted}
          </p>
          <p style="margin: 10px 0 0 0; font-size: 18px; font-weight: bold; color: ${urgencyColor};">
            ${daysUntilDue === 0 ? 'Due TODAY!' : daysUntilDue === 1 ? 'Due TOMORROW!' : `${daysUntilDue} days remaining`}
          </p>
        </div>

        <p style="font-size: 16px; color: #333; line-height: 1.6;">
          ${urgency === 'urgent' 
            ? '⚠️ <strong>This task is due very soon!</strong> Please prioritize completing it as soon as possible.' 
            : 'Please make sure to complete this task before the deadline.'}
        </p>

        <div style="text-align: center; margin: 30px 0;">
          <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}" 
             style="display: inline-block; padding: 15px 40px; background: linear-gradient(135deg, ${urgencyColor} 0%, ${urgencyColor}dd 100%); color: white; text-decoration: none; border-radius: 25px; font-weight: bold; font-size: 16px; box-shadow: 0 4px 15px rgba(0,0,0,0.2);">
            View Task
          </a>
        </div>

        <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;">
        <p style="font-size: 12px; color: #999; text-align: center; line-height: 1.5;">
          This is an automated reminder from your Task Management System.<br>
          You're receiving this because you're assigned to this task.
        </p>
      </div>
    </div>
  `;

  try {
    const info = await transporter.sendMail({
      from: `"Task Management" <${process.env.EMAIL_USER}>`,
      to: userEmail,
      subject,
      html,
    });

    console.log('✅ Deadline reminder email sent:', info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('❌ Failed to send deadline reminder email:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Send email notification to admin when task is completed
 */
export async function sendTaskCompletedEmail({ 
  adminEmail, 
  adminName, 
  taskTitle, 
  taskDescription,
  projectTitle, 
  completedByName,
  completedByEmail,
  taskId,
  projectId
}) {
  if (!transporter) {
    console.log('📧 [EMAIL MOCK] Task completed notification:', { adminEmail, taskTitle, completedByName });
    return { success: true, mock: true };
  }

  const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
  const taskUrl = `${frontendUrl}/projects/${projectId}?task=${taskId}`;
  
  const subject = `✅ Task Completed: "${taskTitle}" by ${completedByName}`;
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f9f9f9;">
      <div style="background: linear-gradient(135deg, #10b981 0%, #059669 100%); padding: 30px; border-radius: 10px 10px 0 0; text-align: center;">
        <h1 style="color: white; margin: 0; font-size: 28px;">✅ Task Completed!</h1>
      </div>
      <div style="background-color: white; padding: 30px; border-radius: 0 0 10px 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
        <p style="font-size: 16px; color: #333; line-height: 1.6;">Hi <strong>${adminName}</strong>,</p>
        <p style="font-size: 16px; color: #333; line-height: 1.6;">
          Great news! <strong>${completedByName}</strong> has marked a task as completed:
        </p>
        
        <div style="background-color: #f0fdf4; padding: 20px; border-left: 4px solid #10b981; margin: 20px 0; border-radius: 5px;">
          <h2 style="margin: 0 0 10px 0; color: #059669; font-size: 20px;">📋 ${taskTitle}</h2>
          <p style="margin: 5px 0; color: #666; font-size: 14px;"><strong>Project:</strong> ${projectTitle}</p>
          ${taskDescription ? `<p style="margin: 10px 0 0 0; color: #666; font-size: 14px;">${taskDescription}</p>` : ''}
        </div>

        <div style="background-color: #f9fafb; padding: 15px; border-radius: 5px; margin: 20px 0;">
          <p style="margin: 0; color: #666; font-size: 14px;">
            <strong>Completed by:</strong> ${completedByName} (${completedByEmail})
          </p>
        </div>

        <div style="text-align: center; margin: 30px 0;">
          <a href="${taskUrl}" style="display: inline-block; background: linear-gradient(135deg, #10b981 0%, #059669 100%); color: white; padding: 14px 30px; text-decoration: none; border-radius: 8px; font-weight: bold; font-size: 16px; box-shadow: 0 4px 6px rgba(16, 185, 129, 0.3);">
            View Task Details
          </a>
        </div>

        <p style="font-size: 14px; color: #666; line-height: 1.6; margin-top: 30px;">
          You can review the task and provide feedback if needed.
        </p>

        <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #e5e7eb;">
          <p style="font-size: 12px; color: #999; margin: 0;">
            This is an automated notification from your project management system.
          </p>
        </div>
      </div>
    </div>
  `;

  try {
    const info = await transporter.sendMail({
      from: `"Project Management" <${process.env.EMAIL_USER}>`,
      to: adminEmail,
      subject,
      html,
    });

    console.log('✅ Task completed email sent to admin:', info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('❌ Failed to send task completed email:', error);
    return { success: false, error: error.message };
  }
}
