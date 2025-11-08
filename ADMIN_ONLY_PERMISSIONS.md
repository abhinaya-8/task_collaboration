# 🔐 Admin-Only Permissions Feature

## ✅ What's Implemented

**Only the Admin (Project Lead) can:**
- ✏️ Edit tasks (title, description, status, priority, assignee, due date)
- 📤 Upload files to tasks
- 🗑️ Delete files from tasks
- ➕ Create new tasks
- ❌ Delete tasks
- 👥 Add/remove project members
- 🎯 Assign tasks to members

**Regular Members can:**
- 👀 View all tasks
- 👀 View all files (preview and download)
- 💬 Add comments to tasks
- 💬 Participate in project chat
- 📥 Download files
- 🔔 Receive notifications

## 🎯 Key Changes

### Backend (API Security)

#### 1. Task Editing - Admin Only
```javascript
// routes/tasks.js
router.patch('/tasks/:taskId', async (req, res) => {
  // ✅ Only project lead can edit
  const { error } = await requireProjectLead(task.project, req.user.id);
  if (error) return res.status(403).json({ error });
  // ... update task
});
```

#### 2. File Upload - Admin Only
```javascript
// routes/tasks.js
router.post('/tasks/:taskId/upload', upload.array('files', 10), async (req, res) => {
  // ✅ Only project lead can upload
  const { error } = await requireProjectLead(task.project, req.user.id);
  if (error) return res.status(403).json({ error: 'Only the project admin can upload files' });
  // ... upload files
});
```

#### 3. File Deletion - Admin Only
```javascript
// routes/tasks.js
router.delete('/tasks/:taskId/attachments/:attachmentId', async (req, res) => {
  // ✅ Only project lead can delete
  const { error } = await requireProjectLead(task.project, req.user.id);
  if (error) return res.status(403).json({ error: 'Only the project admin can delete files' });
  // ... delete file
});
```

### Frontend (UI Restrictions)

#### 1. Task Modal - Read-Only for Members
```javascript
// TaskModal.jsx
const isLead = project?.leadId && user?.id && project.leadId === user.id;

// Only admin can edit
const handleUpdate = (field, value) => {
  if (!isLead) return; // ❌ Blocked for members
  updateTask(task.id, { [field]: value });
};
```

**For Members:**
- Status dropdown → Read-only text
- Priority dropdown → Read-only text
- Assignee dropdown → Read-only text
- Title/Description → Disabled inputs
- Delete button → Hidden
- Due date → Disabled picker

#### 2. File Upload - Hidden for Members
```javascript
// FileUpload.jsx
<FileUpload 
  taskId={task.id}
  isAdmin={isLead}  // ✅ Only admin sees upload UI
/>
```

**For Members:**
- Upload dropzone → Hidden
- Delete button → Hidden
- Shows: "ℹ️ View Only: Only the project admin can upload or delete files"

**For Admin:**
- Full upload UI
- Delete buttons visible
- All file management features

## 🖼️ Visual Changes

### Admin View (Project Lead)
```
┌─────────────────────────────────────────┐
│  Task: Complete Feature                 │
├─────────────────────────────────────────┤
│  Status: [In Progress ▼]    ✏️ Editable│
│  Priority: [High ▼]          ✏️ Editable│
│  Assignee: [John Doe ▼]     ✏️ Editable│
│  Due Date: [📅 Pick Date]   ✏️ Editable│
│                                          │
│  📎 Attachments Tab:                    │
│  ┌────────────────────────────────────┐ │
│  │ Drag & drop files here...          │ │
│  │ [Upload Files]                     │ │
│  └────────────────────────────────────┘ │
│                                          │
│  Attached Files:                         │
│  • file.pdf  [👁️ Preview] [📥] [🗑️]   │
│                                          │
│  [🗑️ Delete Task]                       │
└─────────────────────────────────────────┘
```

### Member View (Regular User)
```
┌─────────────────────────────────────────┐
│  Task: Complete Feature                 │
├─────────────────────────────────────────┤
│  Status: In Progress         🔒 Read-only│
│  Priority: High              🔒 Read-only│
│  Assignee: John Doe          🔒 Read-only│
│  Due Date: Nov 10, 2025      🔒 Read-only│
│                                          │
│  📎 Attachments Tab:                    │
│  ┌────────────────────────────────────┐ │
│  │ ℹ️ View Only: Only the project     │ │
│  │    admin can upload or delete files│ │
│  └────────────────────────────────────┘ │
│                                          │
│  Attached Files:                         │
│  • file.pdf  [👁️ Preview] [📥 Download]│
│              (no delete button)          │
│                                          │
│  (no delete task button)                 │
└─────────────────────────────────────────┘
```

## 🚀 How to Test

### Step 1: Restart Backend
```bash
cd backend
# Press Ctrl+C
node src/server.js
```

### Step 2: Restart Frontend
```bash
cd frontend
# Press Ctrl+C
npm start
```

### Step 3: Test as Admin

1. **Login as project creator** (you become admin automatically)
2. **Open a task**
3. **You should see:**
   - ✅ All fields editable
   - ✅ Upload dropzone visible
   - ✅ Delete buttons on files
   - ✅ Delete task button visible

### Step 4: Test as Member

1. **Open incognito/private window**
2. **Register/login as different user**
3. **Admin adds you to project**
4. **Open same task**
5. **You should see:**
   - ✅ All fields read-only (grayed out)
   - ✅ No upload dropzone
   - ✅ No delete buttons on files
   - ✅ No delete task button
   - ✅ "View Only" notice in attachments
   - ✅ Can still preview and download files
   - ✅ Can still add comments

## 🔒 Security Features

### Backend Protection
- ✅ **JWT Authentication** - All routes require valid token
- ✅ **Role-based Access** - `requireProjectLead` middleware
- ✅ **File Cleanup** - Unauthorized uploads deleted immediately
- ✅ **Database Validation** - Mongoose schema enforcement
- ✅ **Error Handling** - Proper 403 Forbidden responses

### Frontend Protection
- ✅ **UI Hiding** - Non-admin users don't see edit controls
- ✅ **Function Blocking** - Edit functions return early for non-admins
- ✅ **Visual Feedback** - Clear "View Only" messages
- ✅ **Consistent UX** - Same restrictions across all components

## 📊 Permission Matrix

| Action | Admin (Lead) | Member |
|--------|--------------|--------|
| View tasks | ✅ | ✅ |
| Edit task details | ✅ | ❌ |
| Change task status | ✅ | ❌ |
| Assign tasks | ✅ | ❌ |
| Create tasks | ✅ | ❌ |
| Delete tasks | ✅ | ❌ |
| Upload files | ✅ | ❌ |
| Download files | ✅ | ✅ |
| Preview files | ✅ | ✅ |
| Delete files | ✅ | ❌ |
| Add comments | ✅ | ✅ |
| View comments | ✅ | ✅ |
| Add members | ✅ | ❌ |
| Remove members | ✅ | ❌ |
| Project chat | ✅ | ✅ |
| Notifications | ✅ | ✅ |

## 🎯 User Experience

### For Admins
- **Full Control** - Manage all aspects of tasks
- **Clear Indicators** - Edit buttons and controls visible
- **Efficient Workflow** - Quick task updates
- **File Management** - Upload, delete, organize files

### For Members
- **Clear Boundaries** - Know what they can/can't do
- **No Confusion** - Edit controls hidden, not just disabled
- **Helpful Messages** - "View Only" notices explain restrictions
- **Useful Access** - Can view, download, comment

## 🐛 Error Messages

### Backend Errors

**Non-admin tries to edit task:**
```json
{
  "error": "Only project lead can perform this action"
}
```

**Non-admin tries to upload file:**
```json
{
  "error": "Only the project admin can upload files"
}
```

**Non-admin tries to delete file:**
```json
{
  "error": "Only the project admin can delete files"
}
```

### Frontend Behavior

**Non-admin clicks edit (blocked):**
- No action occurs
- No error message (UI prevents click)
- Fields remain read-only

**Non-admin tries to upload (hidden):**
- Upload UI not visible
- Shows "View Only" notice instead

## 🔧 Technical Implementation

### Permission Check Function
```javascript
// utils/permissions.js
export async function requireProjectLead(projectId, userId) {
  const project = await Project.findById(projectId).populate('members.user');
  if (!project) return { error: 'Project not found' };
  
  const isLead = project.members.some(
    m => m.role === 'lead' && String(m.user._id) === userId
  );
  
  if (!isLead) return { error: 'Only project lead can perform this action' };
  
  return { project };
}
```

### Frontend Permission Check
```javascript
// TaskModal.jsx
const isLead = project?.leadId && user?.id && project.leadId === user.id;

// Use throughout component
{isLead ? <EditableField /> : <ReadOnlyField />}
{isLead && <DeleteButton />}
```

## 📝 Best Practices

### For Admins
1. **Assign tasks clearly** - Members need to know their responsibilities
2. **Communicate changes** - Let team know when tasks are updated
3. **Manage files** - Keep attachments organized and relevant
4. **Review regularly** - Check task progress and update status

### For Members
1. **Check notifications** - Stay updated on assignments
2. **Add comments** - Communicate progress and blockers
3. **Download files** - Access resources you need
4. **Ask admin** - Request changes through comments or chat

## 🚨 Troubleshooting

### Issue: Member Can Still Edit

**Check:**
1. Is user actually the project lead?
2. Browser cache cleared?
3. Frontend restarted after changes?
4. Check `project.leadId === user.id` in console

**Solution:**
```javascript
// In browser console
console.log('User ID:', user.id);
console.log('Lead ID:', project.leadId);
console.log('Is Lead:', project.leadId === user.id);
```

### Issue: Admin Can't Upload Files

**Check:**
1. Backend running?
2. Correct port (4001)?
3. Token valid?
4. Check network tab for 403 errors

**Solution:**
- Restart backend
- Log out and log back in
- Check backend console for errors

### Issue: "View Only" Shows for Admin

**Check:**
1. `isLead` calculation correct?
2. Project data loaded?
3. User data loaded?

**Solution:**
```javascript
// In TaskModal.jsx
console.log('Project:', project);
console.log('User:', user);
console.log('Is Lead:', isLead);
```

## ✨ Benefits

### For Teams
- ✅ **Clear Hierarchy** - Everyone knows who's in charge
- ✅ **Prevents Conflicts** - No accidental edits by members
- ✅ **Better Organization** - Admin controls structure
- ✅ **Accountability** - Admin responsible for task management

### For Projects
- ✅ **Data Integrity** - Only admin can modify critical data
- ✅ **Consistent Updates** - Single source of truth
- ✅ **Audit Trail** - Know who made changes
- ✅ **Professional** - Enterprise-grade permission system

---

## 🎉 Summary

Your task management system now has **enterprise-level permissions**:

- 🔐 **Admin-only editing** - Only project leads can modify tasks
- 📤 **Admin-only uploads** - Only project leads can manage files
- 👀 **Member viewing** - All members can view and download
- 💬 **Member collaboration** - All members can comment and chat
- 🔔 **Equal notifications** - Everyone stays informed

**Members can view everything but can't edit anyone else's workspace!**

Just restart both servers and test with two different users! 🚀
