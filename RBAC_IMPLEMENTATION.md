# Role-Based Access Control (RBAC) Implementation

## Overview

This project now implements a comprehensive Role-Based Access Control (RBAC) system with three distinct roles: **Owner**, **Admin**, and **Member**.

## Roles and Permissions

### 🔑 Owner
The project creator with full control over the project.

**Permissions:**
- ✅ Full control over the project and all workspaces
- ✅ Create, edit, and delete projects
- ✅ Create, edit, and delete tasks
- ✅ Assign/remove Admins or Members
- ✅ Change user roles (promote/demote between Admin and Member)
- ✅ Access all settings
- ✅ Delete the entire project
- ✅ Manage task assignments
- ✅ Upload and delete files
- ✅ View and comment on all tasks

**Restrictions:**
- ❌ Cannot be removed from the project
- ❌ Cannot have their role changed

### 🛡️ Admin
Trusted team members with management capabilities.

**Permissions:**
- ✅ Add, edit, and delete tasks
- ✅ Assign tasks to team members
- ✅ Change task status (todo, in-progress, done)
- ✅ Edit task details (title, description, priority, due date)
- ✅ Invite new members (as Members only)
- ✅ Remove Members from the project
- ✅ Upload and delete files
- ✅ View and comment on all tasks

**Restrictions:**
- ❌ Cannot delete the project
- ❌ Cannot promote members to Admin
- ❌ Cannot remove other Admins
- ❌ Cannot change user roles
- ❌ Cannot remove the Owner

### 👤 Member
Regular team members with limited access.

**Permissions:**
- ✅ View tasks assigned to them
- ✅ Update status of their assigned tasks (can only mark as "done")
- ✅ Comment on tasks
- ✅ Upload files to their assigned tasks
- ✅ View project details
- ✅ Participate in project chat

**Restrictions:**
- ❌ Cannot create tasks
- ❌ Cannot edit task details (title, description, priority, assignees)
- ❌ Cannot delete tasks
- ❌ Cannot change task status to "todo" or "in-progress"
- ❌ Cannot view or edit tasks not assigned to them
- ❌ Cannot invite new users
- ❌ Cannot remove team members
- ❌ Cannot delete files

## Backend Implementation

### Database Schema

#### Project Model (`backend/src/models/Project.js`)
```javascript
{
  title: String,
  description: String,
  members: [{
    user: ObjectId (ref: 'User'),
    role: String (enum: ['owner', 'admin', 'member'])
  }]
}
```

### RBAC Middleware (`backend/src/middleware/rbac.js`)

**Key Functions:**
- `checkRole(allowedRoles, projectIdParam)` - Middleware factory for role-based route protection
- `checkTaskAccess` - Validates task access permissions
- `checkTaskStatusAccess` - Validates task status update permissions

### Permission Utilities (`backend/src/utils/permissions.js`)

**Helper Functions:**
- `getUserRole(projectId, userId)` - Get user's role in a project
- `requireProjectMember(projectId, userId)` - Verify project membership
- `requireProjectOwner(projectId, userId)` - Verify owner access
- `requireProjectAdmin(projectId, userId)` - Verify admin or owner access
- `canManageTasks(role)` - Check task management permission
- `canManageMembers(role)` - Check member management permission
- `canChangeRoles(role)` - Check role change permission
- `canDeleteProject(role)` - Check project deletion permission

### Protected Routes

#### Projects (`backend/src/routes/projects.js`)
- `POST /projects` - Create project (authenticated users, creator becomes owner)
- `GET /projects/:id` - Get project (members only)
- `POST /projects/:id/members` - Add member (admin/owner, only owner can add admins)
- `DELETE /projects/:id/members/:userId` - Remove member (admin/owner, restrictions apply)
- `PATCH /projects/:id/members/:userId/role` - Change role (owner only)
- `DELETE /projects/:id` - Delete project (owner only)

#### Tasks (`backend/src/routes/tasks.js`)
- `POST /projects/:id/tasks` - Create task (admin/owner only)
- `PATCH /tasks/:taskId` - Update task (RBAC middleware enforced)
- `DELETE /tasks/:taskId` - Delete task (admin/owner only)
- `POST /tasks/:taskId/upload` - Upload files (members to their tasks, admin/owner to any)
- `DELETE /tasks/:taskId/attachments/:id` - Delete attachment (admin/owner only)

## Frontend Implementation

### Context API (`frontend/src/context/AppContext.jsx`)

**RBAC Helper Functions:**
- `getUserRoleInProject(projectId)` - Get current user's role
- `canManageTasks(projectId)` - Check if user can manage tasks
- `canManageMembers(projectId)` - Check if user can manage members
- `canChangeRoles(projectId)` - Check if user can change roles
- `canDeleteProject(projectId)` - Check if user can delete project
- `isProjectOwner(projectId)` - Check if user is project owner
- `canEditTask(task)` - Check if user can edit specific task
- `canDeleteTask(task)` - Check if user can delete specific task

**New Functions:**
- `changeMemberRole(projectId, memberId, newRole)` - Change member role (owner only)
- `deleteProject(projectId)` - Delete project (owner only)

### UI Components

#### ProjectBoard (`frontend/src/pages/ProjectBoard.jsx`)
- Shows "Add Members" button only to admins/owners
- Shows "Add Task" button only to admins/owners
- Drag-and-drop task status change restricted to admins/owners

#### ProjectMembersPanel (`frontend/src/components/ProjectMembersPanel.jsx`)
- Displays role badges (Owner 👑, Admin 🛡️, Member 👤)
- Role dropdown for owners to change member roles
- Remove button only for admins/owners (cannot remove owner)
- Owner always displayed first

#### AddMemberModal (`frontend/src/components/AddMemberModal.jsx`)
- Role selection dropdown
- Owners can add Admins or Members
- Admins can only add Members

#### TaskModal (`frontend/src/components/TaskModal.jsx`)
- Delete button only visible to admins/owners
- Status dropdown:
  - Admins/Owners: Can select any status
  - Members: Can only select "Done"
- Priority, assignees, and other fields editable only by admins/owners
- Members see read-only view for fields they cannot edit

#### ProjectCard (`frontend/src/components/ProjectCard.jsx`)
- Delete project option only visible to owners

## Migration Guide

### For Existing Projects

When you first run the updated code, existing projects will need to be migrated:

1. **Automatic Migration**: The system will treat existing `lead` roles as `owner` roles
2. **Backward Compatibility**: The `requireProjectLead` function still works and maps to `requireProjectOwner`
3. **Database Update**: Run a migration script to update existing projects:

```javascript
// Migration script (run once)
db.projects.updateMany(
  { "members.role": "lead" },
  { $set: { "members.$[elem].role": "owner" } },
  { arrayFilters: [{ "elem.role": "lead" }] }
);
```

## Testing the RBAC System

### Test Scenarios

1. **Owner Capabilities**
   - Create a project (you become owner)
   - Add admins and members
   - Change member roles
   - Delete tasks and projects

2. **Admin Capabilities**
   - Create and manage tasks
   - Invite members (not admins)
   - Remove members
   - Cannot delete project

3. **Member Capabilities**
   - View assigned tasks
   - Mark tasks as done
   - Comment and upload files to assigned tasks
   - Cannot create or delete tasks

## Security Considerations

1. **JWT Authentication**: All routes require valid JWT tokens
2. **Role Validation**: Middleware validates roles before executing actions
3. **Database-Level Checks**: Permissions checked against database records
4. **Frontend Guards**: UI elements hidden based on permissions (not security, just UX)
5. **Backend Enforcement**: All security enforced on backend, frontend is just UI

## API Examples

### Add Member with Role
```javascript
POST /projects/:id/members
{
  "email": "user@example.com",
  "role": "admin" // or "member"
}
```

### Change Member Role
```javascript
PATCH /projects/:id/members/:userId/role
{
  "role": "admin" // or "member"
}
```

### Delete Project
```javascript
DELETE /projects/:id
// Only owner can perform this action
```

## Error Messages

The system provides clear error messages for permission violations:

- `"Only project owner allowed"` - Action requires owner role
- `"Admin or Owner access required"` - Action requires admin or owner role
- `"Members can only update tasks assigned to them"` - Member trying to edit unassigned task
- `"Members can only mark tasks as done"` - Member trying to change status to non-done value
- `"Cannot remove project owner"` - Attempting to remove the owner
- `"Only project owner can add admins"` - Admin trying to add another admin

## Future Enhancements

Potential improvements to the RBAC system:

1. **Custom Roles**: Allow owners to create custom roles with specific permissions
2. **Permission Templates**: Pre-defined permission sets for different project types
3. **Audit Logs**: Track all role changes and permission-based actions
4. **Temporary Permissions**: Grant temporary elevated permissions
5. **Role Hierarchy**: More granular role levels (e.g., Senior Member, Junior Admin)
6. **Workspace-Level Roles**: Different roles for different workspaces within a project

## Support

For issues or questions about the RBAC system:
1. Check error messages in browser console and server logs
2. Verify user roles in the database
3. Ensure JWT tokens are valid and contain correct user information
4. Review middleware execution order in route definitions
