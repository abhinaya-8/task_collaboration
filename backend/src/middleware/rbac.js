import { getUserRole, ROLES, can } from '../utils/permissions.js';
import { Task } from '../models/Task.js';
import { Project } from '../models/Project.js';

/**
 * Generic permission guard that wires project membership + specific role checks.
 */
export function checkPermission(permission, options = {}) {
  const { projectIdParam = 'id', allowPublic = false, customCheck } = options;

  return async (req, res, next) => {
    try {
      if (allowPublic && !req.user) {
        return next();
      }

      if (!req.user) {
        return res.status(401).json({ error: 'Authentication required' });
      }

      let roleForCheck = req.user.role;

      if (projectIdParam) {
        const projectId = req.params[projectIdParam];
        if (!projectId) {
          return res.status(400).json({ error: 'Project ID required' });
        }

        const projectRole = await getUserRole(projectId, req.user.id);
        if (!projectRole) {
          return res.status(403).json({ error: 'Not a project member' });
        }

        req.userRole = projectRole;
        req.projectId = projectId;
        roleForCheck = projectRole;
      }

      if (permission) {
        const checker = can[permission];
        if (typeof checker !== 'function') {
          console.error(`Missing permission checker for "${permission}"`);
          return res.status(500).json({ error: 'Authorization rule not configured' });
        }

        if (!checker(roleForCheck)) {
          return res.status(403).json({ error: 'Insufficient permissions' });
        }
      }

      if (customCheck) {
        const result = await customCheck(req, res);
        if (result === true || typeof result === 'undefined') {
          return next();
        }
        if (result === false) {
          return res.status(403).json({ error: 'Insufficient permissions' });
        }
        if (typeof result === 'object' && result !== null && 'error' in result) {
          const status = result.status || 403;
          return res.status(status).json({ error: result.error });
        }
        // Assume customCheck handled the response (e.g. returned res.json)
        return result;
      }

      return next();
    } catch (error) {
      console.error('RBAC middleware error:', error);
      return res.status(500).json({ error: 'Authorization check failed' });
    }
  };
}

function collectAssigneeIds(task) {
  const ids = new Set();
  if (Array.isArray(task.assignees)) {
    task.assignees.forEach((id) => ids.add(String(id)));
  }
  if (task.assignee) {
    ids.add(String(task.assignee));
  }
  return ids;
}

export async function checkTaskAccess(req, res, next) {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const taskId = req.params.taskId || req.body.taskId;
    if (!taskId) {
      return res.status(400).json({ error: 'Task ID required' });
    }

    const task = await Task.findById(taskId).lean();
    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }

    const projectRole = await getUserRole(task.project, req.user.id);
    if (!projectRole) {
      return res.status(403).json({ error: 'Not a project member' });
    }

    req.task = task;
    req.userRole = projectRole;
    req.projectId = String(task.project);

    if (projectRole === ROLES.OWNER || projectRole === ROLES.ADMIN) {
      return next();
    }

    const assigneeIds = collectAssigneeIds(task);
    if (assigneeIds.has(String(req.user.id))) {
      return next();
    }

    return res.status(403).json({ error: 'Access to this task is not allowed' });
  } catch (error) {
    console.error('Task access check error:', error);
    return res.status(500).json({ error: 'Failed to verify task access' });
  }
}

export async function checkTaskStatusAccess(req, res, next) {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const taskId = req.params.taskId || req.body.taskId;
    if (!taskId) {
      return res.status(400).json({ error: 'Task ID required' });
    }

    const task = await Task.findById(taskId).lean();
    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }

    const projectRole = await getUserRole(task.project, req.user.id);
    if (!projectRole) {
      return res.status(403).json({ error: 'Not a project member' });
    }

    req.task = task;
    req.userRole = projectRole;
    req.projectId = String(task.project);

    if (projectRole === ROLES.OWNER || projectRole === ROLES.ADMIN) {
      return next();
    }

    const assigneeIds = collectAssigneeIds(task);
    if (!assigneeIds.has(String(req.user.id))) {
      return res.status(403).json({ error: 'Members can only update tasks assigned to them' });
    }

    const allowedFields = ['status'];
    const invalidFields = Object.keys(req.body || {}).filter((field) => !allowedFields.includes(field));
    if (invalidFields.length > 0) {
      return res.status(403).json({ error: 'Members can only update task status' });
    }

    if (req.body.status && !['in-progress', 'done'].includes(req.body.status)) {
      return res.status(403).json({ error: 'Members can only move tasks to in-progress or done' });
    }

    return next();
  } catch (error) {
    console.error('Task status access check error:', error);
    return res.status(500).json({ error: 'Failed to verify task permissions' });
  }
}

export const checkMemberManagement = [
  checkPermission('inviteMembers'),
  async (req, res, next) => {
    try {
      const projectId = req.projectId || req.params.id || req.params.projectId;
      const actingRole = req.userRole;

      if (!projectId) {
        return res.status(400).json({ error: 'Project ID required' });
      }

      const targetRoleToSet = req.body?.role;
      if (targetRoleToSet && targetRoleToSet === ROLES.ADMIN && actingRole !== ROLES.OWNER) {
        return res.status(403).json({ error: 'Only the project owner can promote a member to admin' });
      }

      if (req.method === 'PATCH' && actingRole !== ROLES.OWNER) {
        return res.status(403).json({ error: 'Only the project owner can change member roles' });
      }

      if (req.params.userId) {
        const targetRole = await getUserRole(projectId, req.params.userId);
        if (!targetRole) {
          return res.status(404).json({ error: 'Member not found in project' });
        }
        if (targetRole === ROLES.OWNER) {
          return res.status(403).json({ error: 'Cannot modify the project owner' });
        }
        if (targetRole === ROLES.ADMIN && actingRole !== ROLES.OWNER && req.method === 'DELETE') {
          return res.status(403).json({ error: 'Only the project owner can remove an admin' });
        }
      }

      return next();
    } catch (error) {
      console.error('Member management check error:', error);
      return res.status(500).json({ error: 'Failed to verify member permissions' });
    }
  },
];

export const checkProjectSettingsAccess = [checkPermission('editProject')];

export const checkProjectDeletion = [
  checkPermission('deleteProject', {
    customCheck: async (req) => {
      const project = await Project.findById(req.params.id).lean();
      if (!project) {
        return { status: 404, error: 'Project not found' };
      }

      const owner = project.members.find((member) => member.role === ROLES.OWNER);
      if (!owner) {
        return { status: 403, error: 'Project ownership not configured' };
      }

      if (String(owner.user) !== String(req.user.id)) {
        return { status: 403, error: 'Only the project owner can delete this project' };
      }

      return true;
    },
  }),
];
