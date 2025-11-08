import { Router } from 'express';
import { z } from 'zod';
import { authRequired } from '../middleware/auth.js';
import { Task } from '../models/Task.js';
import { Project } from '../models/Project.js';
import { User } from '../models/User.js';
import { requireProjectLead, requireProjectMember, requireProjectAdmin } from '../utils/permissions.js';
import { notifyTaskAssigned, notifyTaskCompleted } from '../services/notificationService.js';
import { upload } from '../config/multer.js';
import { checkTaskStatusAccess } from '../middleware/rbac.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const router = Router();

router.use(authRequired);

const toDateOrUndefined = (value) => {
  if (!value) return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
};

// List tasks in project
router.get('/projects/:id/tasks', async (req, res) => {
  const { error } = await requireProjectMember(req.params.id, req.user.id);
  if (error) return res.status(error === 'Project not found' ? 404 : 403).json({ error });
  const tasks = await Task.find({ project: req.params.id })
    .populate('assignee', 'name email avatar')
    .populate('assignees', 'name email avatar')
    .lean();
  res.json(tasks.map((t) => ({ ...t, id: String(t._id) })));
});

// Create task (admin or owner only)
router.post('/projects/:id/tasks', async (req, res) => {
  const { project, role, error } = await requireProjectAdmin(req.params.id, req.user.id);
  if (error) return res.status(403).json({ error });
  const schema = z.object({ 
    title: z.string().min(1), 
    description: z.string().optional(), 
    assigneeId: z.string().optional(),
    assigneeIds: z.array(z.string()).optional(), // Multiple assignees
    priority: z.enum(['low', 'medium', 'high']).optional(),
    status: z.enum(['todo', 'in-progress', 'done']).optional(),
    dueDate: z.string().optional()
  });
  try {
    const { title, description, assigneeId, assigneeIds, priority, status, dueDate } = schema.parse(req.body);
    
    // Support both single and multiple assignees
    const assigneesToUse = assigneeIds && assigneeIds.length > 0 ? assigneeIds : (assigneeId ? [assigneeId] : []);
    
    const task = await Task.create({ 
      project: req.params.id, 
      title, 
      description, 
      assignee: assigneeId || undefined, // Keep for backward compatibility
      assignees: assigneesToUse,
      priority: priority || undefined,
      status: status || undefined,
      dueDate: toDateOrUndefined(dueDate)
    });
    
    // Send notification and email to all assigned members
    const io = req.app.get('io');
    for (const userId of assigneesToUse) {
      const assignee = await User.findById(userId);
      if (assignee) {
        await notifyTaskAssigned({
          userId: String(assignee._id),
          userEmail: assignee.email,
          userName: assignee.name,
          taskId: String(task._id),
          taskTitle: task.title,
          taskDescription: task.description || '',
          taskDeadline: task.dueDate,
          projectId: String(project._id),
          projectTitle: project.title,
          assignedByName: req.user.name,
          io,
        });
      }
    }
    
    res.status(201).json({ id: String(task._id) });
  } catch (e) {
    res.status(400).json({ error: 'Invalid task data' });
  }
});

// Update task - uses RBAC middleware to check permissions
// Admins/Owners can update any field, Members can only mark their tasks as done
router.patch('/tasks/:taskId', checkTaskStatusAccess, async (req, res) => {
  const task = req.task; // Set by middleware
  const userRole = req.userRole; // Set by middleware
  
  // Get project for notifications
  const project = await Project.findById(task.project).lean();
  const schema = z.object({ 
    title: z.string().optional(), 
    description: z.string().optional(), 
    status: z.enum(['todo', 'in-progress', 'done']).optional(), 
    assigneeId: z.string().nullable().optional(),
    assigneeIds: z.array(z.string()).optional(), // Multiple assignees
    priority: z.enum(['low', 'medium', 'high']).optional(),
    dueDate: z.string().optional()
  });
  try {
    const data = schema.parse(req.body);
    const update = { ...data };

    if (Object.prototype.hasOwnProperty.call(update, 'dueDate')) {
      update.dueDate = toDateOrUndefined(update.dueDate);
    }
    
    // Handle multiple assignees
    if ('assigneeIds' in data && data.assigneeIds) {
      update.assignees = data.assigneeIds;
      // Also set first assignee as primary for backward compatibility
      update.assignee = data.assigneeIds[0] || undefined;
      delete update.assigneeIds;
      
      // Notify all new assignees
      const oldAssigneeIds = (task.assignees || []).map(id => String(id));
      const newAssigneeIds = data.assigneeIds || [];
      const io = req.app.get('io');
      
      for (const userId of newAssigneeIds) {
        // Only notify if this is a new assignee
        if (!oldAssigneeIds.includes(userId)) {
          const assignee = await User.findById(userId);
          if (assignee) {
            await notifyTaskAssigned({
              userId: String(assignee._id),
              userEmail: assignee.email,
              userName: assignee.name,
              taskId: String(task._id),
              taskTitle: task.title,
              taskDescription: task.description || '',
              taskDeadline: task.dueDate,
              projectId: String(project._id),
              projectTitle: project.title,
              assignedByName: req.user.name,
              io,
            });
          }
        }
      }
    } else if ('assigneeId' in data) {
      // Handle single assignee (backward compatibility)
      const oldAssigneeId = task.assignee ? String(task.assignee) : null;
      const newAssigneeId = data.assigneeId || null;
      
      update.assignee = data.assigneeId || undefined;
      update.assignees = data.assigneeId ? [data.assigneeId] : [];
      delete update.assigneeId;
      
      // Send notification if assignee changed and new assignee exists
      if (newAssigneeId && newAssigneeId !== oldAssigneeId) {
        const assignee = await User.findById(newAssigneeId);
        if (assignee) {
          const io = req.app.get('io');
          await notifyTaskAssigned({
            userId: String(assignee._id),
            userEmail: assignee.email,
            userName: assignee.name,
            taskId: String(task._id),
            taskTitle: task.title,
            taskDescription: task.description || '',
            taskDeadline: task.dueDate,
            projectId: String(project._id),
            projectTitle: project.title,
            assignedByName: req.user.name,
            io,
          });
        }
      }
    }
    
    // Remove assigneeId/assigneeIds from update object if present
    delete update.assigneeId;
    delete update.assigneeIds;
    
    // Check if status is being changed to "done"
    const oldStatus = task.status;
    const newStatus = data.status;
    
    await Task.findByIdAndUpdate(task._id, update);
    
    // Notify owner/admins when task is marked as done
    if (newStatus === 'done' && oldStatus !== 'done') {
      const io = req.app.get('io');
      const fullProject = await Project.findById(project._id).populate('members.user', 'name email').lean();
      
      // Notify all owners and admins
      for (const member of fullProject.members) {
        if ((member.role === 'owner' || member.role === 'admin') && 
            String(member.user._id) !== String(req.user.id)) {
          await notifyTaskCompleted({
            adminId: String(member.user._id),
            adminEmail: member.user.email,
            adminName: member.user.name,
            taskId: String(task._id),
            taskTitle: task.title,
            taskDescription: task.description || '',
            projectId: String(project._id),
            projectTitle: project.title,
            completedByName: req.user.name,
            completedByEmail: req.user.email,
            io,
          });
        }
      }
    }
    
    res.status(204).end();
  } catch (e) {
    res.status(400).json({ error: 'Invalid task update' });
  }
});

// Delete task (admin or owner only)
router.delete('/tasks/:taskId', async (req, res) => {
  const task = await Task.findById(req.params.taskId);
  if (!task) return res.status(404).json({ error: 'Task not found' });
  const { error } = await requireProjectAdmin(task.project, req.user.id);
  if (error) return res.status(403).json({ error });
  await Task.findByIdAndDelete(task._id);
  res.status(204).end();
});

// Upload files to task (members can upload to their tasks, admins/owners can upload to any)
router.post('/tasks/:taskId/upload', upload.array('files', 10), async (req, res) => {
  try {
    const task = await Task.findById(req.params.taskId);
    if (!task) {
      // Clean up uploaded files if task not found
      req.files?.forEach(file => fs.unlinkSync(file.path));
      return res.status(404).json({ error: 'Task not found' });
    }

    // Check permissions: members can upload to their tasks, admins/owners can upload to any
    const { role, error } = await requireProjectMember(task.project, req.user.id);
    if (error) {
      req.files?.forEach(file => fs.unlinkSync(file.path));
      return res.status(403).json({ error });
    }
    
    // Members can only upload to tasks assigned to them
    if (role === 'member') {
      const isAssigned = task.assignees?.some(id => String(id) === req.user.id) || 
                        String(task.assignee) === req.user.id;
      if (!isAssigned) {
        req.files?.forEach(file => fs.unlinkSync(file.path));
        return res.status(403).json({ error: 'Members can only upload files to their assigned tasks' });
      }
    }

    // Original error check removed since we handle it above
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ error: 'No files uploaded' });
    }

    // Add file metadata to task
    const attachments = req.files.map(file => ({
      filename: file.filename,
      originalName: file.originalname,
      mimetype: file.mimetype,
      size: file.size,
      path: file.path,
      uploadedBy: req.user.id,
      uploadedAt: new Date()
    }));

    task.attachments = task.attachments || [];
    task.attachments.push(...attachments);
    await task.save();

    res.status(201).json({
      message: 'Files uploaded successfully',
      files: attachments.map(att => ({
        id: att._id,
        filename: att.filename,
        originalName: att.originalName,
        mimetype: att.mimetype,
        size: att.size,
        uploadedAt: att.uploadedAt
      }))
    });
  } catch (error) {
    // Clean up uploaded files on error
    req.files?.forEach(file => {
      if (fs.existsSync(file.path)) {
        fs.unlinkSync(file.path);
      }
    });
    console.error('Upload error:', error);
    res.status(500).json({ error: 'Failed to upload files' });
  }
});

// Get file/download attachment
router.get('/tasks/:taskId/attachments/:attachmentId', async (req, res) => {
  try {
    const task = await Task.findById(req.params.taskId);
    if (!task) return res.status(404).json({ error: 'Task not found' });

    const { error } = await requireProjectMember(task.project, req.user.id);
    if (error) return res.status(403).json({ error });

    const attachment = task.attachments.id(req.params.attachmentId);
    if (!attachment) return res.status(404).json({ error: 'Attachment not found' });

    if (!fs.existsSync(attachment.path)) {
      return res.status(404).json({ error: 'File not found on server' });
    }

    res.download(attachment.path, attachment.originalName);
  } catch (error) {
    console.error('Download error:', error);
    res.status(500).json({ error: 'Failed to download file' });
  }
});

// Delete attachment (admin/owner only)
router.delete('/tasks/:taskId/attachments/:attachmentId', async (req, res) => {
  try {
    const task = await Task.findById(req.params.taskId);
    if (!task) return res.status(404).json({ error: 'Task not found' });

    // Only admin or owner can delete files
    const { error } = await requireProjectAdmin(task.project, req.user.id);
    if (error) return res.status(403).json({ error: 'Only admins or owners can delete files' });

    const attachment = task.attachments.id(req.params.attachmentId);
    if (!attachment) return res.status(404).json({ error: 'Attachment not found' });

    // Delete file from filesystem
    if (fs.existsSync(attachment.path)) {
      fs.unlinkSync(attachment.path);
    }

    // Remove from database
    task.attachments.pull(req.params.attachmentId);
    await task.save();

    res.status(204).end();
  } catch (error) {
    console.error('Delete attachment error:', error);
    res.status(500).json({ error: 'Failed to delete attachment' });
  }
});

export default router;
