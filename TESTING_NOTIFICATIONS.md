# Testing Real-Time Notifications - Quick Guide

## ✅ What You Fixed
- Frontend `.env` now points to correct backend port (4000)
- Bell icon animates when new notification arrives
- Toast notification appears with message
- Notification badge updates in real-time

## 🧪 How to Test

### Step 1: Start Backend
```bash
cd backend
npm run dev
```

**Expected output:**
```
🚀 API listening on http://localhost:4000
🔔 Socket.io ready for real-time notifications
Connected to MongoDB
```

### Step 2: Start Frontend
```bash
cd frontend
npm start
```

**Important:** After changing `.env`, you may need to restart the frontend server!

### Step 3: Open Two Browser Windows

**Window 1 (Admin):**
1. Open http://localhost:3000
2. Login/Register as User A (this will be the admin)
3. Create a new project
4. Open browser console (F12) - you should see:
   ```
   🔌 Connected to notification server
   ```

**Window 2 (Member):**
1. Open http://localhost:3000 in **Incognito/Private mode**
2. Register as User B (this will be the member)
3. Open browser console (F12) - you should see:
   ```
   🔌 Connected to notification server
   ```

### Step 4: Add Member to Project

**In Window 1 (Admin):**
1. Go to your project
2. Click "Add Members" button
3. Enter User B's email
4. Click "Add"

**In Window 2 (Member) - Watch for:**
1. ✅ **Bell icon bounces** (animation)
2. ✅ **Toast notification appears** at top-right with message
3. ✅ **Red badge appears** on bell icon with count
4. ✅ **Console shows:** `🔔 Received real-time notification: {...}`
5. ✅ Click bell icon to see notification in panel

**In Backend Console:**
```
✅ Notification created: [id]
📧 [EMAIL MOCK] Project member added: {...}  (if no email configured)
🔔 Real-time notification sent to user: [userId]
```

### Step 5: Assign Task to Member

**In Window 1 (Admin):**
1. Click "Add Task"
2. Fill in task details
3. Assign to User B
4. Save

**In Window 2 (Member) - Watch for:**
1. ✅ **Bell icon bounces again**
2. ✅ **New toast notification** with task details
3. ✅ **Badge count increases**
4. ✅ **Console shows new notification**
5. ✅ Click bell to see both notifications

## 🔍 Troubleshooting

### Issue: "🔌 Connected to notification server" doesn't appear

**Solution:**
1. Check frontend `.env` has `REACT_APP_BACKEND_URL=http://localhost:4000`
2. Restart frontend server after changing `.env`
3. Hard refresh browser (Ctrl+Shift+R or Cmd+Shift+R)
4. Check backend is running on port 4000

### Issue: Notification doesn't appear in Window 2

**Solution:**
1. Make sure User B is logged in
2. Check console for Socket.io connection
3. Verify User B's email matches the one you entered
4. Check backend console for "🔔 Real-time notification sent"

### Issue: Bell doesn't bounce

**Solution:**
1. Hard refresh browser (Ctrl+Shift+R)
2. Check browser console for errors
3. Verify notification is being added to state

### Issue: Toast doesn't appear

**Solution:**
1. Check if `sonner` is installed: `npm list sonner` in frontend folder
2. Check browser console for errors
3. Toast should appear at top-right corner

## 📊 What to Check

### In Browser Console (Member):
```javascript
// Should see these logs:
🔌 Connected to notification server
👤 User [userId] joined their notification room
🔔 Received real-time notification: {
  id: "...",
  message: "You've been added to project...",
  type: "project_member_added",
  ...
}
```

### In Backend Console:
```javascript
// Should see these logs:
🔌 Client connected: [socketId]
👤 User [userId] joined their notification room
✅ Notification created: [notificationId]
📧 [EMAIL MOCK] Project member added: {...}
🔔 Real-time notification sent to user: [userId]
```

### In MongoDB:
```bash
mongosh
use task_management
db.notifications.find().pretty()
```

Should show notifications with:
- `user`: ObjectId of the member
- `type`: "project_member_added" or "task_assigned"
- `message`: The notification text
- `read`: false
- `createdAt`: Timestamp

## ✨ Expected Behavior

### When Member is Added:
1. **Instant** - No page refresh needed
2. **Visual** - Bell bounces for 1 second
3. **Toast** - Appears for 5 seconds with message
4. **Badge** - Shows unread count
5. **Panel** - Notification appears in list
6. **Database** - Saved to MongoDB
7. **Email** - Sent if configured

### When Task is Assigned:
1. Same as above
2. Task details included in notification
3. Can click notification to go to task (if implemented)

## 🎯 Success Criteria

✅ Socket.io connects on login
✅ Bell icon bounces when notification arrives
✅ Toast appears with notification message
✅ Badge shows correct unread count
✅ Notification appears in panel
✅ Notification saved to MongoDB
✅ Email sent (if configured)
✅ No page refresh needed

## 🚀 Next Steps

If everything works:
1. Configure email in `backend/.env` for actual email delivery
2. Test with real email addresses
3. Customize notification messages
4. Add more notification types as needed

If something doesn't work:
1. Check all console logs (browser + backend)
2. Verify MongoDB connection
3. Ensure both servers are running
4. Check `.env` configuration
5. Restart servers after config changes

---

**Happy Testing! 🎉**
