# 🐛 Debug: Real-Time Notifications Not Appearing

## Quick Checklist

### 1. Check Browser Console (Member's Browser)

Open the browser console (F12) for the **member who was added** and look for:

✅ **Should see:**
```
🔌 Connected to notification server
👤 User [userId] joined their notification room
```

❌ **If you see errors:**
```
WebSocket connection failed
Socket.io connection error
CORS error
```

### 2. Check Backend Console

When you add a member, you should see:

✅ **Should see:**
```
🔌 Client connected: [socketId]
👤 User [userId] joined their notification room
✅ Notification created: [notificationId]
📧 [EMAIL MOCK] Project member added: {...}
🔔 Real-time notification sent to user: [userId]
```

❌ **If missing any of these**, the notification isn't being sent.

### 3. Check Both Users Are Logged In

**IMPORTANT:** The member must be **logged in** when you add them!

- ❌ **Won't work:** Add member → Member logs in later
- ✅ **Will work:** Member logs in → You add them

### 4. Verify User IDs Match

The notification is sent to `userId`. Make sure:
- The user you're adding has a valid `_id` in MongoDB
- The Socket.io room uses the same `userId`
- Check backend logs for the exact `userId` being used

## 🧪 Step-by-Step Test

### Test 1: Check Socket.io Connection

**In Member's Browser Console:**
```javascript
// Type this in console:
console.log('Socket connected:', window.socketConnected);
```

If undefined, Socket.io isn't connecting.

### Test 2: Manual Notification Test

**In Backend, add this test endpoint temporarily:**

Add to `backend/src/routes/notifications.js`:
```javascript
// TEST ENDPOINT - Remove after testing
router.post('/test-notification', async (req, res) => {
  const io = req.app.get('io');
  const testNotification = {
    id: Date.now().toString(),
    message: 'Test notification - if you see this, Socket.io works!',
    type: 'test',
    meta: {},
    read: false,
    createdAt: new Date(),
  };
  
  // Send to the logged-in user
  io.to(req.user.id).emit('notification', testNotification);
  console.log('🧪 Test notification sent to:', req.user.id);
  
  res.json({ success: true, userId: req.user.id });
});
```

**Test it:**
```bash
# In terminal (replace YOUR_TOKEN with actual token from browser localStorage):
curl -X POST http://localhost:4001/notifications/test-notification \
  -H "Authorization: Bearer YOUR_TOKEN"
```

If the notification appears, Socket.io works! The issue is in the add member flow.

### Test 3: Check Add Member Flow

**When adding a member, check backend console for:**
1. ✅ "Notification created: [id]"
2. ✅ "Real-time notification sent to user: [userId]"

**If missing #2**, the `io` object isn't being passed correctly.

## 🔧 Common Issues & Fixes

### Issue 1: Socket.io Not Connecting

**Symptoms:**
- No "🔌 Connected" message in browser console
- CORS errors

**Fix:**
Check `backend/src/server.js` CORS config:
```javascript
const io = new Server(httpServer, {
  cors: {
    origin: ['http://localhost:3000', 'http://localhost:3001'],
    credentials: true,
  },
});
```

### Issue 2: User Not Joining Room

**Symptoms:**
- "🔌 Connected" appears
- But no "👤 User joined" message

**Fix:**
Check `AppContext.jsx` - make sure `user.id` exists:
```javascript
socket.on('connect', () => {
  console.log('🔌 Connected, user.id:', user.id);  // Add this
  socket.emit('join', user.id);
});
```

### Issue 3: Notification Sent to Wrong User

**Symptoms:**
- Backend shows "notification sent"
- But wrong user receives it

**Fix:**
Check the `userId` being passed in `projects.js`:
```javascript
await notifyProjectMemberAdded({
  userId: String(user._id),  // Make sure this is the MEMBER's ID, not admin's
  ...
});
```

### Issue 4: Member Added Before Logging In

**Symptoms:**
- Everything works for other notifications
- But not for this specific member

**Fix:**
The member must be logged in BEFORE you add them. Socket.io only sends to connected clients.

**Workaround:**
When member logs in, fetch all unread notifications:
```javascript
// This already exists in AppContext.jsx
useEffect(() => {
  const load = async () => {
    if (!token) return;
    const res = await api('/notifications');
    setNotifications(res);
  };
  load();
}, [token]);
```

## 🎯 Quick Fix: Ensure Member Sees Notification

### Option A: Member Logs In After Being Added

The notification is already in the database. When they log in, they should see it in the notification panel (it loads from DB).

**Check:**
1. Member logs in
2. Click bell icon
3. Should see notification in the list

### Option B: Member Already Logged In

If member is logged in when you add them:
1. They should see bell bounce
2. Toast notification appears
3. Badge shows count

## 🔍 Debugging Commands

### Check MongoDB for Notifications
```bash
mongosh
use project_mgmt
db.notifications.find().pretty()
```

### Check User IDs
```bash
db.users.find({}, { _id: 1, email: 1, name: 1 }).pretty()
```

### Check Socket.io Connections (Backend Console)
When a user logs in, you should see:
```
🔌 Client connected: [socketId]
👤 User [userId] joined their notification room
```

## 📝 Expected Flow

```
1. Member "sai" logs in
   → Socket.io connects
   → Joins room with userId
   
2. Admin adds "sai" to project
   → Backend creates notification in DB
   → Backend sends email
   → Backend emits Socket.io event to "sai"'s room
   
3. "sai"'s browser receives event
   → Notification added to state
   → Bell bounces
   → Toast appears
   → Badge updates
```

## 🚨 Most Common Issue

**The member is NOT logged in when you add them!**

**Solution:**
1. Open two browser windows
2. Window 1: Admin (you)
3. Window 2: Member (incognito mode)
4. **Log in as member in Window 2 FIRST**
5. Then add member in Window 1
6. Watch Window 2 for notification

---

**Try these steps and let me know what you see in the console!** 🔍
