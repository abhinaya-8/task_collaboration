# RBAC Testing Guide

## Quick Test Scenarios

### Setup
1. Start backend: `cd backend && npm start`
2. Start frontend: `cd frontend && npm start`
3. Create 3 test users:
   - owner@test.com (Owner)
   - admin@test.com (Admin)
   - member@test.com (Member)

### Test 1: Owner Capabilities ✅

**Login as:** owner@test.com

1. **Create Project**
   - Click "Create Project"
   - Title: "Test Project"
   - Description: "Testing RBAC"
   - ✅ Should succeed

2. **Add Members**
   - Click "Add Members"
   - Add admin@test.com as "Admin"
   - Add member@test.com as "Member"
   - ✅ Should succeed

3. **Create Tasks**
   - Click "Create Task"
   - Assign to member@test.com
   - ✅ Should succeed

4. **Change Roles**
   - Go to Members panel
   - Change admin role to member
   - ✅ Should see dropdown and succeed

5. **Delete Comments**
   - Add comment on any task
   - Login as member, add comment
   - Login back as owner
   - ✅ Should be able to delete member's comment

6. **Delete Project**
   - Click project menu → Delete
   - ✅ Should succeed

### Test 2: Admin Capabilities ✅

**Login as:** admin@test.com

1. **Edit Project**
   - Update project title/description
   - ✅ Should succeed

2. **Add Members**
   - Try to add new member as "Admin"
   - ❌ Should fail (only owner can add admins)
   - Add as "Member"
   - ✅ Should succeed

3. **Create & Manage Tasks**
   - Create new task
   - ✅ Should succeed
   - Edit any task
   - ✅ Should succeed
   - Delete any task
   - ✅ Should succeed

4. **Change Roles**
   - Try to change member role
   - ❌ Should not see dropdown (owner only)

5. **Delete Project**
   - Try to delete project
   - ❌ Should not see delete option

6. **Upload/Delete Files**
   - Upload file to any task
   - ✅ Should succeed
   - Delete file from any task
   - ✅ Should succeed

### Test 3: Member Capabilities ✅

**Login as:** member@test.com

1. **View Project**
   - See project details
   - ✅ Should succeed
   - Try to edit project
   - ❌ Should not see edit option

2. **View Tasks**
   - See all tasks in project
   - ✅ Should succeed

3. **Update Own Task Status**
   - Find task assigned to you
   - Change status to "In Progress"
   - ✅ Should succeed
   - Change status to "Done"
   - ✅ Should succeed
   - Try to change status to "Todo"
   - ❌ Should fail (only in-progress/done allowed)

4. **Try to Edit Task Details**
   - Try to change task title
   - ❌ Should fail (members can only change status)

5. **Create Task**
   - Try to create new task
   - ❌ Should not see create button

6. **Upload Files**
   - Upload file to assigned task
   - ✅ Should succeed
   - Try to upload to unassigned task
   - ❌ Should fail

7. **Comments**
   - Add comment to assigned task
   - ✅ Should succeed
   - Delete own comment
   - ✅ Should succeed
   - Try to delete admin's comment
   - ❌ Should not see delete button

8. **Add Members**
   - Try to add new member
   - ❌ Should not see add member button

### Test 4: Notifications 🔔

1. **Owner/Admin receives notification when:**
   - Member completes a task
   - ✅ Check notification panel

2. **Member receives notification when:**
   - Task is assigned to them
   - ✅ Check notification panel
   - Added to project
   - ✅ Check notification panel

### Test 5: Edge Cases ⚠️

1. **Cannot Remove Owner**
   - Login as admin
   - Try to remove owner
   - ❌ Should fail

2. **Admin Cannot Remove Admin**
   - Login as admin
   - Try to remove another admin
   - ❌ Should fail (only owner can)

3. **Member Cannot See Unassigned Tasks in Edit Mode**
   - Login as member
   - Try to edit task not assigned to them
   - ❌ Should not have edit access

## API Testing with cURL/Postman

### Get Token
```bash
curl -X POST http://localhost:4000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"owner@test.com","password":"password"}'
```

### Create Project (Owner)
```bash
curl -X POST http://localhost:4000/projects \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"title":"API Test Project","description":"Testing via API"}'
```

### Add Member as Admin (Owner only)
```bash
curl -X POST http://localhost:4000/projects/PROJECT_ID/members \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@test.com","role":"admin"}'
```

### Update Project (Owner/Admin)
```bash
curl -X PATCH http://localhost:4000/projects/PROJECT_ID \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"title":"Updated Title","description":"Updated description"}'
```

### Change Member Role (Owner only)
```bash
curl -X PATCH http://localhost:4000/projects/PROJECT_ID/members/USER_ID/role \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"role":"admin"}'
```

### Update Task Status (Member)
```bash
curl -X PATCH http://localhost:4000/tasks/TASK_ID \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"status":"done"}'
```

### Delete Comment (Owner/Admin or Author)
```bash
curl -X DELETE http://localhost:4000/tasks/TASK_ID/comments/COMMENT_ID \
  -H "Authorization: Bearer YOUR_TOKEN"
```

## Expected Behaviors Summary

| Action | Owner | Admin | Member |
|--------|-------|-------|--------|
| Create Project | ✅ | ❌ | ❌ |
| Edit Project | ✅ | ✅ | ❌ |
| Delete Project | ✅ | ❌ | ❌ |
| Add Member (any role) | ✅ | ❌ (member only) | ❌ |
| Remove Member | ✅ | ✅ (restrictions) | ❌ |
| Change Roles | ✅ | ❌ | ❌ |
| Create Task | ✅ | ✅ | ❌ |
| Edit Task | ✅ | ✅ | ❌ |
| Delete Task | ✅ | ✅ | ❌ |
| Update Own Task Status | ✅ | ✅ | ✅ (to in-progress/done) |
| Upload File (any task) | ✅ | ✅ | ❌ (own tasks only) |
| Delete File | ✅ | ✅ | ❌ |
| Delete Any Comment | ✅ | ✅ | ❌ (own only) |

## Troubleshooting

### Issue: "Access denied" errors
- Check user is logged in with correct account
- Verify user is member of the project
- Check user has correct role for the action

### Issue: Role changes not reflecting
- Refresh the page
- Check backend logs for errors
- Verify database has correct role value

### Issue: Notifications not appearing
- Check Socket.io connection in browser console
- Verify backend notification service is running
- Check notification panel is open

## Success Criteria

All tests should pass with:
- ✅ Owners can do everything
- ✅ Admins can manage tasks and members (with restrictions)
- ✅ Members can only update their own task status
- ✅ Proper error messages for unauthorized actions
- ✅ UI elements hidden/shown based on permissions
- ✅ Notifications sent to appropriate roles
