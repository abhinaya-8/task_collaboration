# Role-Based Access Control (RBAC) - Complete Implementation

## Overview
This project now has a complete role-based access control system with three distinct roles: **Owner**, **Admin**, and **Member**.

## 🎭 Roles & Permissions

### 👑 1. Project Owner
The Owner is the creator of a project and has full control over everything.

#### Capabilities:
- **Project Management**
  - ✅ Create new projects (automatically becomes owner)
  - ✅ Edit project details (title, description)
  - ✅ Delete projects
  - ✅ Invite/remove members
  - ✅ Assign admin roles to members
  - ✅ Change member roles (promote member → admin, demote admin → member)

- **Task Management**
  - ✅ Create, edit, delete any task in the project
  - ✅ Assign tasks to any member
  - ✅ Change task status and priority
  - ✅ Upload/delete files on any task

- **Comments**
  - ✅ Comment on any task
  - ✅ Delete any comment (including others' comments)

- **Notifications**
  - ✅ Receive all notifications (task updates, comments, project edits)
  - ✅ Notified when tasks are completed

- **Dashboard View**
  - ✅ See all projects they own and are part of

### 🛡️ 2. Project Admin
An Admin is a trusted member with elevated privileges, but not full ownership.

#### Capabilities:
- **Project Management**
  - ✅ View and edit project details (title, description)
  - ✅ Invite new members (as member role only)
  - ✅ Remove members (except owner and other admins)
  - ❌ Cannot delete project
  - ❌ Cannot change member roles
  - ❌ Cannot remove owner

- **Task Management**
  - ✅ Create, edit, and update tasks
  - ✅ Assign tasks to members
  - ✅ Change task status and priority
  - ✅ Delete tasks
  - ✅ Upload/delete files on any task

- **Comments**
  - ✅ Comment on any task
  - ✅ Delete any comment (including others' comments)

- **Notifications**
  - ✅ Receive notifications related to assigned/created tasks
  - ✅ Notified when tasks are completed

- **Dashboard View**
  - ✅ See all projects they are part of

### 👤 3. Project Member
Members are regular contributors with limited permissions, focused on completing assigned work.

#### Capabilities:
- **Project Access**
  - ✅ View projects they're added to
  - ❌ Cannot create or delete projects
  - ❌ Cannot edit project details

- **Task Management**
  - ✅ View tasks assigned to them
  - ✅ Update their task status to "in-progress" or "done"
  - ✅ Upload files to their assigned tasks
  - ❌ Cannot delete or reassign tasks
  - ❌ Cannot create new tasks
  - ❌ Cannot change task priority or other fields

- **Comments**
  - ✅ Add comments to assigned tasks
  - ✅ View team discussion threads
  - ✅ Delete their own comments
  - ❌ Cannot delete others' comments

- **Notifications**
  - ✅ Receive updates about their assigned tasks

- **Dashboard View**
  - ✅ See all assigned projects and their own tasks

## 📊 Summary Table

| Functionality | Owner | Admin | Member |
|--------------|-------|-------|--------|
| Create/Delete Project | ✅ | ❌ | ❌ |
| Edit Project Details | ✅ | ✅ | ❌ |
| Invite Members | ✅ | ✅ (member role only) | ❌ |
| Remove Members | ✅ | ✅ (except owner/admins) | ❌ |
| Change Roles | ✅ | ❌ | ❌ |
| Create Tasks | ✅ | ✅ | ❌ |
| Edit/Delete Tasks | ✅ | ✅ | ❌ |
| Assign Tasks | ✅ | ✅ | ❌ |
| Update Task Status | ✅ | ✅ | ✅ (own tasks, to in-progress/done) |
| Comment on Tasks | ✅ | ✅ | ✅ |
| Delete Comments | ✅ (any) | ✅ (any) | ✅ (own only) |
| Upload Files | ✅ (any task) | ✅ (any task) | ✅ (own tasks) |
| Delete Files | ✅ | ✅ | ❌ |
| View Project Dashboard | ✅ | ✅ | ✅ |
| Receive Notifications | ✅ | ✅ | ✅ |

## 🔧 Technical Implementation

### Backend

#### Models
- **Project Model** (`backend/src/models/Project.js`)
  - Members array with role field: `'owner' | 'admin' | 'member'`
  - Virtual `ownerId` field for convenience

#### Middleware
- **RBAC Middleware** (`backend/src/middleware/rbac.js`)
  - `checkRole(allowedRoles, projectIdParam)` - Checks if user has required role
  - `checkTaskAccess` - Validates task access based on role
  - `checkTaskStatusAccess` - Validates task status update permissions

#### Utilities
- **Permission Helpers** (`backend/src/utils/permissions.js`)
  - `getUserRole(projectId, userId)` - Get user's role in project
  - `requireProjectMember` - Ensure user is project member
  - `requireProjectOwner` - Ensure user is owner
  - `requireProjectAdmin` - Ensure user is owner or admin
  - `canManageTasks(role)` - Check task management permission
  - `canManageMembers(role)` - Check member management permission
  - `canChangeRoles(role)` - Check role change permission
  - `canDeleteProject(role)` - Check project deletion permission

#### Routes

**Projects** (`backend/src/routes/projects.js`)
- `GET /projects` - List user's projects
- `POST /projects` - Create project (creator becomes owner)
- `GET /projects/:id` - Get project details (members only)
- `PATCH /projects/:id` - Update project (owner/admin only)
- `DELETE /projects/:id` - Delete project (owner only)
- `POST /projects/:id/members` - Add member (owner/admin, only owner can add admins)
- `DELETE /projects/:id/members/:userId` - Remove member (owner/admin, restrictions apply)
- `PATCH /projects/:id/members/:userId/role` - Change member role (owner only)

**Tasks** (`backend/src/routes/tasks.js`)
- `GET /projects/:id/tasks` - List tasks (members only)
- `POST /projects/:id/tasks` - Create task (owner/admin only)
- `PATCH /tasks/:taskId` - Update task (role-based restrictions)
- `DELETE /tasks/:taskId` - Delete task (owner/admin only)
- `POST /tasks/:taskId/upload` - Upload files (owner/admin any task, members own tasks)
- `GET /tasks/:taskId/attachments/:attachmentId` - Download file (members only)
- `DELETE /tasks/:taskId/attachments/:attachmentId` - Delete file (owner/admin only)

**Comments** (`backend/src/routes/comments.js`)
- `GET /tasks/:taskId/comments` - List comments (members only)
- `POST /tasks/:taskId/comments` - Create comment (members only)
- `DELETE /tasks/:taskId/comments/:commentId` - Delete comment (owner/admin any, members own)

### Frontend

#### Context
- **AppContext** (`frontend/src/context/AppContext.jsx`)
  - RBAC helper functions:
    - `getUserRoleInProject(projectId)` - Get current user's role
    - `canManageTasks(projectId)` - Check task management permission
    - `canManageMembers(projectId)` - Check member management permission
    - `canChangeRoles(projectId)` - Check role change permission
    - `canDeleteProject(projectId)` - Check project deletion permission
    - `isProjectOwner(projectId)` - Check if user is owner
    - `canEditTask(task)` - Check if user can edit specific task
    - `canDeleteTask(task)` - Check if user can delete specific task

#### Components
- **ProjectMembersPanel** - Shows role badges, allows role changes (owner only)
- **TaskCard** - Shows/hides edit/delete buttons based on permissions
- **ProjectBoard** - Conditionally renders action buttons based on role

## 🚀 Usage Examples

### Backend API Examples

#### Add a Member as Admin (Owner only)
```javascript
POST /projects/:projectId/members
{
  "email": "user@example.com",
  "role": "admin"  // Only owner can add admins
}
```

#### Change Member Role (Owner only)
```javascript
PATCH /projects/:projectId/members/:userId/role
{
  "role": "admin"  // or "member"
}
```

#### Update Task Status (Member)
```javascript
PATCH /tasks/:taskId
{
  "status": "done"  // Members can only set to "in-progress" or "done"
}
```

### Frontend Examples

#### Check Permissions
```javascript
const { canManageTasks, canChangeRoles, isProjectOwner } = useApp();

// Check if user can create tasks
if (canManageTasks(projectId)) {
  // Show create task button
}

// Check if user can change roles
if (canChangeRoles(projectId)) {
  // Show role dropdown
}

// Check if user is owner
if (isProjectOwner(projectId)) {
  // Show delete project button
}
```

## 🔔 Notifications

### Owner/Admin Notifications
- Task assigned to member
- Task completed by member
- Member added to project
- Comments on tasks

### Member Notifications
- Task assigned to them
- Added to project
- Comments on their tasks

## 🎨 UI Indicators

### Role Badges
- **Owner**: Yellow badge with crown icon
- **Admin**: Blue badge with shield icon
- **Member**: Gray badge with user icon

### Conditional UI Elements
- Action buttons (Create Task, Add Member, etc.) only visible to authorized roles
- Role dropdown only visible to owner
- Delete buttons only visible to authorized roles
- File upload/delete based on role and task assignment

## 🧪 Testing Scenarios

### Owner Scenario
1. Create a new project "Website Redesign"
2. Invite team members (designers, developers)
3. Promote a developer to admin
4. Create tasks: "Design home page," "Develop navbar"
5. Assign tasks to members
6. Monitor progress through the Kanban Board
7. Remove an inactive member
8. Delete the project when complete

### Admin Scenario
1. View project details
2. Add new members (as member role)
3. Create and assign tasks
4. Update task statuses
5. Review and delete inappropriate comments
6. Manage file attachments
7. Cannot delete the project or change roles

### Member Scenario
1. Log in and see assigned tasks
2. Update task status to "in-progress"
3. Upload files to assigned task
4. Add comments to task
5. Mark task as "done"
6. Receive notification when admin changes due date
7. Cannot create tasks or manage members

## 📝 Notes

- The owner role cannot be changed or removed
- Only one owner per project (the creator)
- Admins can be promoted/demoted by the owner
- Members can only interact with their assigned tasks
- All role changes are logged and can trigger notifications
- File uploads are restricted based on role and task assignment
- Comments can be deleted by owner/admin or the comment author

## 🔐 Security

- All routes are protected with authentication middleware
- Role checks are performed on both frontend and backend
- Backend validation ensures frontend restrictions cannot be bypassed
- Proper error messages for unauthorized actions
- Token-based authentication with JWT
