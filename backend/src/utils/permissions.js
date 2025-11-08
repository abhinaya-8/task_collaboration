import { Project } from '../models/Project.js';
import { Task } from '../models/Task.js';

/**
 * Project roles in order of increasing permissions
 */
export const ROLES = {
  MEMBER: 'member',
  ADMIN: 'admin',
  OWNER: 'owner'
};

/**
 * Get user's role in a project
 * @returns {string|null} 'owner', 'admin', 'member', or null if not a member
 */
export async function getUserRole(projectId, userId) {
  const project = await Project.findById(projectId).lean();
  if (!project) return null;
  const member = project.members.find((m) => String(m.user) === String(userId));
  return member ? member.role : null;
}

/**
 * Check if user is a member of the project
 */
export async function requireProjectMember(projectId, userId) {
  const project = await Project.findById(projectId).lean();
  if (!project) return { error: 'Project not found' };
  const member = project.members.find((m) => String(m.user) === String(userId));
  if (!member) return { error: 'Forbidden: Not a project member' };
  return { project, role: member.role };
}

/**
 * Check if user is Owner
 */
export async function requireProjectOwner(projectId, userId) {
  const { project, role, error } = await requireProjectMember(projectId, userId);
  if (error) return { error };
  if (role !== ROLES.OWNER) return { error: 'Only project owner allowed' };
  return { project, role };
}

/**
 * Check if user is Admin or Owner
 */
export async function requireProjectAdmin(projectId, userId) {
  const { project, role, error } = await requireProjectMember(projectId, userId);
  if (error) return { error };
  if (role !== ROLES.OWNER && role !== ROLES.ADMIN) {
    return { error: 'Admin or Owner access required' };
  }
  return { project, role };
}

// Permission checkers for specific actions

export const can = {
  // Project Management
  createProject: () => true, // Any authenticated user can create projects
  
  viewProject: (role) => [ROLES.OWNER, ROLES.ADMIN, ROLES.MEMBER].includes(role),

  editProject: (role) => [ROLES.OWNER, ROLES.ADMIN].includes(role),
  
  deleteProject: (role) => role === ROLES.OWNER,
  
  // Member Management
  inviteMembers: (role) => [ROLES.OWNER, ROLES.ADMIN].includes(role),
  
  removeMembers: (role) => [ROLES.OWNER, ROLES.ADMIN].includes(role),
  
  changeMemberRole: (role) => role === ROLES.OWNER,
  
  // Task Management
  createTask: (role) => [ROLES.OWNER, ROLES.ADMIN].includes(role),
  
  editTask: (role) => [ROLES.OWNER, ROLES.ADMIN].includes(role),
  
  deleteTask: (role) => [ROLES.OWNER, ROLES.ADMIN].includes(role),
  
  assignTask: (role) => [ROLES.OWNER, ROLES.ADMIN].includes(role),
  
  // Comments
  deleteAnyComment: (role) => [ROLES.OWNER, ROLES.ADMIN].includes(role),
  
  // Task Status Updates
  updateAnyTaskStatus: (role) => [ROLES.OWNER, ROLES.ADMIN].includes(role),
  
  updateOwnTaskStatus: (role, task, userId) => {
    // Members can only update their own tasks
    if (role === ROLES.MEMBER) {
      const assignedIds = [];
      if (Array.isArray(task.assignees)) {
        assignedIds.push(...task.assignees.map((id) => String(id)));
      }
      if (task.assignee) {
        assignedIds.push(String(task.assignee));
      }

      if (assignedIds.includes(String(userId))) {
        return true;
      }
    }

    return [ROLES.OWNER, ROLES.ADMIN].includes(role);
  },
  
  // View Permissions
  viewProjectSettings: (role) => [ROLES.OWNER, ROLES.ADMIN].includes(role),
  
  viewAllTasks: (role) => [ROLES.OWNER, ROLES.ADMIN].includes(role),
  
  // File Attachments
  manageAttachments: (role) => [ROLES.OWNER, ROLES.ADMIN].includes(role)
};

// Backward compatibility
export const requireProjectLead = requireProjectOwner;

/**
 * Check if user can manage tasks (Owner or Admin)
 * @deprecated Use can.* methods instead
 */
export function canManageTasks(role) {
  return can.editTask(role);
}

/**
 * Check if user can manage members (Owner or Admin)
 * @deprecated Use can.* methods instead
 */
export function canManageMembers(role) {
  return can.inviteMembers(role) || can.removeMembers(role);
}

/**
 * Check if user can change roles (Owner only)
 * @deprecated Use can.* methods instead
 */
export function canChangeRoles(role) {
  return can.changeMemberRole(role);
}

/**
 * Check if user can delete project (Owner only)
 * @deprecated Use can.* methods instead
 */
export function canDeleteProject(role) {
  return can.deleteProject(role);
}
