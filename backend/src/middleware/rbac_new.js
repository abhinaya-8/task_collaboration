import { getUserRole, ROLES, can } from '../utils/permissions.js';
import { Task } from '../models/Task.js';
import { Project } from '../models/Project.js';

/**
 * Middleware factory to check user permissions
 * @param {string} permission - The permission to check (e.g., 'editProject', 'createTask')
 * @param {object} options - Additional options for permission checking
 * @param {string} options.projectIdParam - Name of the route parameter containing project ID (default: 'id')
 * @param {boolean} options.allowPublic - Whether to allow unauthenticated access (default: false)
 * @param {function} options.customCheck - Custom permission check function (overrides default permission check)
 */
export function checkPermission(permission, options = {}) {
  const { projectIdParam = 'id', allowPublic = false, customCheck } = options;
  
  return async (req, res, next) => {
    try {
      // Skip auth check for public routes if allowed
      if (allowPublic && !req.user) {
        return next();
      }

      // Require authentication
      if (!req.user) {
        return res.status(401).json({ error: 'Authentication required' });
      }

      // For project-specific permissions, check project membership
      if (projectIdParam) {
        const projectId = req.params[projectIdParam];
        if (!projectId) {
          return res.status(400).json({ error: 'Project ID required' });
        }

        const userRole = await getUserRole(projectId, req.user.id);
        
        // Check if user is a project member (unless it's a public project)
        if (!userRole && !allowPublic) {
          return res.status(403).json({ error: 'Not a project member' });
        }

        // Attach user role to request for use in route handlers
        req.userRole = userRole || ROLES.MEMBER;
        req.projectId = projectId;

        // Run custom permission check if provided
        if (customCheck) {
          const hasPermission = await customCheck(req, res);
          if (hasPermission === false) {
            return res.status(403).json({ error: 'Insufficient permissions' });
          }
          if (hasPermission !== true) {
            return hasPermission; // Allow custom responses
          }
        } 
        // Check standard permission if no custom check
        else if (permission && !can[permission](userRole)) {
          return res.status(403).json({ 
            error: `Insufficient permissions. Required: ${permission}` 
          });
        }
      }
      // For non-project permissions
      else if (permission && !can[permission](req.user.role)) {
        return res.status(403).json({ 
          error: `Insufficient permissions. Required: ${permission}` 
        });
      }

      next();
    } catch (error) {
      console.error('RBAC middleware error:', error);
      res.status(500).json({ error: 'Authorization check failed' });
    }
  };
}

/**
 * Middleware to check if user can access a specific task
 * - Members can only access their assigned tasks
 * - Admins and Owners can access any task in the project
 */
export const checkTaskAccess = [
  checkPermission('viewAllTasks'),
  async (req, res, next) => {
    try {
      const taskId = req.params.taskId || req.body.taskId;
      if (!taskId) {
        return res.status(400).json({ error: 'Task ID required' });
      }

      const task = await Task.findById(taskId).lean();
      if (!task) {
        return res.status(404).json({ error: 'Task not found' });
      }

      const userRole = await getUserRole(task.project, req.user.id);
      
      if (!userRole) {
        return res.status(403).json({ error: 'Not a project member' });
      }

      // Owner and Admin can access any task
      if (userRole === ROLES.OWNER || userRole === ROLES.ADMIN) {
        req.task = task;
        return next();
      }

      // Members can only access their assigned tasks
      if (task.assignedTo && String(task.assignedTo) === req.user.id) {
        req.task = task;
        return next();
      }

      res.status(403).json({ error: 'Access to this task is not allowed' });
    } catch (error) {
      console.error('Task access check error:', error);
      res.status(500).json({ error: 'Failed to verify task access' });
    }
  }
];

/**
 * Middleware to check if user can update task status
 * - Members can only update their own task status
 * - Admins and Owners can update any task status
 */
export const checkTaskStatusAccess = [
  checkPermission('updateAnyTaskStatus'),
  async (req, res, next) => {
    try {
      const taskId = req.params.taskId || req.body.taskId;
      if (!taskId) {
        return res.status(400).json({ error: 'Task ID required' });
      }

      const task = await Task.findById(taskId).lean();
      if (!task) {
        return res.status(404).json({ error: 'Task not found' });
      }

      // If user is admin or owner, allow status update
      if (req.userRole === ROLES.ADMIN || req.userRole === ROLES.OWNER) {
        req.task = task;
        return next();
      }

      // Members can only update their own task status
      if (task.assignedTo && String(task.assignedTo) === req.user.id) {
        req.task = task;
        return next();
      }

      res.status(403).json({ error: 'Not authorized to update this task status' });
    } catch (error) {
      console.error('Task status access check error:', error);
      res.status(500).json({ error: 'Failed to verify task status update permissions' });
    }
  }
];

/**
 * Middleware to check if user can manage project members
 * - Only Admins and Owners can manage members
 * - Only Owner can change roles to/from admin
 */
export const checkMemberManagement = [
  checkPermission('inviteMembers'),
  async (req, res, next) => {
    try {
      const { projectId } = req.params;
      const { role: newRole } = req.body;

      // If changing roles, only owner can do this
      if (newRole && req.userRole !== ROLES.OWNER) {
        return res.status(403).json({ 
          error: 'Only project owner can change member roles' 
        });
      }

      // Check if trying to modify an owner
      if (req.params.userId) {
        const targetUserRole = await getUserRole(projectId, req.params.userId);
        if (targetUserRole === ROLES.OWNER) {
          return res.status(403).json({ 
            error: 'Cannot modify project owner' 
          });
        }
      }

      next();
    } catch (error) {
      console.error('Member management check error:', error);
      res.status(500).json({ error: 'Failed to verify member management permissions' });
    }
  }
];

/**
 * Middleware to check if user can manage project settings
 * - Only Admins and Owners can update project settings
 */
export const checkProjectSettingsAccess = [
  checkPermission('editProject'),
  async (req, res, next) => {
    // Additional project-specific checks can be added here
    next();
  }
];

/**
 * Middleware to check if user can delete the project
 * - Only Owner can delete the project
 */
export const checkProjectDeletion = [
  checkPermission('deleteProject', {
    customCheck: async (req) => {
      const project = await Project.findById(req.params.id);
      if (!project) {
        return { error: 'Project not found' };
      }
      
      const owner = project.members.find(m => m.role === ROLES.OWNER);
      
      // Only the owner can delete the project
      if (owner && String(owner.user) !== req.user.id) {
        return { error: 'Only the project owner can delete this project' };
      }
      
      return true;
    }
  })
];
