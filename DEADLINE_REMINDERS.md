# ⏰ Automatic Deadline Reminder System

## ✅ What's Implemented

Your task management system now has **automatic deadline reminders** that:
- 📅 **Checks deadlines twice daily** (9:00 AM & 6:00 PM)
- 🔔 **Sends in-app notifications** via Socket.io
- 📧 **Sends email reminders** to assigned users
- ⚠️ **Prioritizes urgent tasks** (due today/tomorrow)
- 🎯 **Prevents duplicate reminders** (won't spam users)

## 🎯 Reminder Schedule

### When Reminders Are Sent

| Days Until Due | Urgency | Icon | Email Color | When Sent |
|----------------|---------|------|-------------|-----------|
| 0 (Today) | Urgent | ⚠️ | Red | 9 AM & 6 PM |
| 1 (Tomorrow) | Urgent | ⚠️ | Red | 9 AM & 6 PM |
| 2-3 days | Warning | ⚡ | Orange | 9 AM & 6 PM |

### Automatic Schedule
- **9:00 AM** - Morning reminder check
- **6:00 PM** - Evening reminder check
- **On server start** - Initial check (for testing)

## 📧 Email Templates

### Urgent Reminder (Due Today/Tomorrow)
```
Subject: ⚠️ URGENT: Task "Complete Feature" deadline approaching

┌─────────────────────────────────────┐
│  ⚠️ Deadline Reminder               │
│  (Red gradient header)              │
├─────────────────────────────────────┤
│  Hi John,                           │
│                                     │
│  This is an urgent reminder that    │
│  your task deadline is approaching: │
│                                     │
│  📋 Complete Feature                │
│  Project: My Project                │
│  Description: Implement feature X   │
│                                     │
│  Due Date                           │
│  Friday, November 8, 2025           │
│  Due TOMORROW!                      │
│                                     │
│  ⚠️ This task is due very soon!    │
│  Please prioritize completing it.   │
│                                     │
│  [View Task] (button)               │
└─────────────────────────────────────┘
```

### Warning Reminder (2-3 Days)
```
Subject: ⚡ Warning: Task "Complete Feature" deadline approaching

┌─────────────────────────────────────┐
│  ⏰ Deadline Reminder               │
│  (Orange gradient header)           │
├─────────────────────────────────────┤
│  Hi John,                           │
│                                     │
│  This is a warning reminder that    │
│  your task deadline is approaching: │
│                                     │
│  📋 Complete Feature                │
│  Project: My Project                │
│  Description: Implement feature X   │
│                                     │
│  Due Date                           │
│  Sunday, November 10, 2025          │
│  3 days remaining                   │
│                                     │
│  Please make sure to complete this  │
│  task before the deadline.          │
│                                     │
│  [View Task] (button)               │
└─────────────────────────────────────┘
```

## 🔔 In-App Notifications

### Notification Format
```javascript
{
  id: "notification_id",
  type: "deadline_reminder",
  message: "⚠️ URGENT: Task 'Complete Feature' is due tomorrow!",
  meta: {
    taskId: "task_id",
    projectId: "project_id",
    projectTitle: "My Project",
    taskTitle: "Complete Feature",
    dueDate: "2025-11-08T00:00:00.000Z",
    daysUntilDue: 1,
    urgency: "urgent"
  },
  read: false,
  createdAt: "2025-11-07T09:00:00.000Z"
}
```

### Real-Time Delivery
- Sent via Socket.io to user's room
- Bell icon bounces when received
- Toast notification appears
- Badge count updates

## 🛠️ Technical Implementation

### Backend Components

#### 1. Deadline Reminder Service
**File:** `backend/src/services/deadlineReminderService.js`

**Functions:**
- `checkTaskDeadlines(io)` - Checks all tasks with upcoming deadlines
- `runDeadlineChecks(io)` - Runs all deadline checks
- `checkProjectDeadlines(io)` - Placeholder for future project deadlines

**Logic:**
```javascript
// Find tasks due in next 3 days
const upcomingTasks = await Task.find({
  dueDate: { $gte: now, $lte: threeDaysFromNow },
  assignee: { $exists: true }
});

// Check each task
for (const task of upcomingTasks) {
  const daysUntilDue = calculateDays(task.dueDate);
  
  // Skip if already sent reminder today
  if (alreadySentToday) continue;
  
  // Create notification in DB
  await Notification.create({ ... });
  
  // Send email
  await sendDeadlineReminderEmail({ ... });
  
  // Send real-time notification
  io.to(userId).emit('notification', { ... });
}
```

#### 2. Email Service
**File:** `backend/src/services/emailService.js`

**Function:** `sendDeadlineReminderEmail()`

**Features:**
- Dynamic color based on urgency (red/orange/purple)
- Formatted due date
- Days remaining countdown
- Direct link to task
- Responsive HTML template

#### 3. Cron Scheduler
**File:** `backend/src/server.js`

**Schedule:**
```javascript
// 9:00 AM daily
cron.schedule('0 9 * * *', () => {
  runDeadlineChecks(io);
});

// 6:00 PM daily
cron.schedule('0 18 * * *', () => {
  runDeadlineChecks(io);
});
```

#### 4. API Endpoint
**File:** `backend/src/routes/deadlines.js`

**Endpoint:** `POST /deadlines/check`

**Purpose:** Manually trigger deadline checks (for testing)

**Usage:**
```bash
curl -X POST http://localhost:4001/deadlines/check \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### Database Schema

#### Notification Model
```javascript
{
  user: ObjectId,
  type: "deadline_reminder",
  message: "⚠️ URGENT: Task 'X' is due tomorrow!",
  meta: {
    taskId: String,
    projectId: String,
    projectTitle: String,
    taskTitle: String,
    dueDate: Date,
    daysUntilDue: Number,
    urgency: String // "urgent" | "warning" | "normal"
  },
  read: Boolean,
  createdAt: Date
}
```

## 🚀 Setup & Configuration

### 1. Install Dependencies
```bash
cd backend
npm install node-cron
```

Already installed: ✅

### 2. Configure Email (Optional)
Add to `backend/.env`:
```env
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your_email@gmail.com
EMAIL_PASSWORD=your_app_password
FRONTEND_URL=http://localhost:3000
```

**Note:** If not configured, emails will be logged to console.

### 3. Restart Backend
```bash
cd backend
node src/server.js
```

**You should see:**
```
🚀 API listening on http://localhost:4001
🔔 Socket.io ready for real-time notifications
⏰ Running initial deadline check...
📅 Found X tasks with upcoming deadlines
✅ Deadline checks completed
📅 Deadline reminder scheduler active (9:00 AM & 6:00 PM daily)
```

## 🧪 Testing

### Method 1: Create Test Task

1. **Create a task** with due date tomorrow
2. **Assign it** to a user
3. **Wait for next scheduled check** (9 AM or 6 PM)
   - OR restart server to trigger immediate check
4. **Check:**
   - Backend console for logs
   - User's email inbox
   - User's in-app notifications

### Method 2: Manual Trigger

**Using curl:**
```bash
curl -X POST http://localhost:4001/deadlines/check \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json"
```

**Using Postman:**
1. POST to `http://localhost:4001/deadlines/check`
2. Add header: `Authorization: Bearer YOUR_TOKEN`
3. Send request
4. Check response and logs

### Method 3: Change Server Time (Advanced)

**Temporarily change cron schedule for testing:**
```javascript
// In server.js, change to run every minute
cron.schedule('* * * * *', () => {
  console.log('⏰ Running test deadline check...');
  runDeadlineChecks(io);
});
```

## 📊 What Happens

### Scenario 1: Task Due Tomorrow

**9:00 AM Check:**
1. System finds task due tomorrow
2. Creates notification: "⚠️ URGENT: Task 'X' is due tomorrow!"
3. Sends red urgent email
4. Sends real-time notification
5. User sees bell bounce + toast

**6:00 PM Check:**
1. Checks if reminder already sent today
2. If yes, skips (no duplicate)
3. If no, sends reminder

### Scenario 2: Task Due in 3 Days

**9:00 AM Check:**
1. System finds task due in 3 days
2. Creates notification: "⏰ Reminder: Task 'X' is due in 3 days"
3. Sends orange warning email
4. Sends real-time notification

**Next Day:**
1. Now 2 days remaining
2. Sends new reminder (different daysUntilDue)

**Day After:**
1. Now 1 day remaining
2. Sends urgent reminder (red)

### Scenario 3: Task Due Today

**9:00 AM Check:**
1. Finds task due today
2. Sends urgent reminder: "Due TODAY!"
3. Red email with high priority

**6:00 PM Check:**
1. Still due today
2. Skips (already reminded today)

## 🔍 Monitoring & Logs

### Backend Console Logs

**Successful Check:**
```
⏰ Running scheduled deadline checks (9:00 AM)...
🕐 Running deadline checks...
📅 Found 3 tasks with upcoming deadlines
✅ Created deadline reminder notification: 123abc
📧 [EMAIL MOCK] Deadline reminder: { ... }
🔔 Real-time deadline reminder sent to user: user_id
✅ Deadline checks completed
```

**No Tasks Found:**
```
⏰ Running scheduled deadline checks (9:00 AM)...
🕐 Running deadline checks...
📅 Found 0 tasks with upcoming deadlines
✅ Deadline checks completed
```

**Duplicate Skipped:**
```
📅 Found 2 tasks with upcoming deadlines
⏭️  Skipping duplicate reminder for task 123abc
✅ Created deadline reminder notification: 456def
```

### Database Queries

**Check notifications:**
```javascript
// In MongoDB
db.notifications.find({ type: "deadline_reminder" }).sort({ createdAt: -1 })
```

**Check tasks with deadlines:**
```javascript
db.tasks.find({ 
  dueDate: { $exists: true },
  assignee: { $exists: true }
}).sort({ dueDate: 1 })
```

## ⚙️ Customization

### Change Schedule

**Edit `backend/src/server.js`:**
```javascript
// Run every hour
cron.schedule('0 * * * *', () => {
  runDeadlineChecks(io);
});

// Run at specific times
cron.schedule('0 8,12,18 * * *', () => {
  runDeadlineChecks(io); // 8 AM, 12 PM, 6 PM
});

// Run every 30 minutes
cron.schedule('*/30 * * * *', () => {
  runDeadlineChecks(io);
});
```

### Change Reminder Thresholds

**Edit `backend/src/services/deadlineReminderService.js`:**
```javascript
// Change from 3 days to 7 days
const sevenDaysFromNow = new Date(now);
sevenDaysFromNow.setDate(sevenDaysFromNow.getDate() + 7);

// Find tasks due in next 7 days
const upcomingTasks = await Task.find({
  dueDate: { $gte: now, $lte: sevenDaysFromNow }
});

// Add more urgency levels
if (daysUntilDue <= 1) {
  urgency = 'urgent';
} else if (daysUntilDue <= 3) {
  urgency = 'warning';
} else if (daysUntilDue <= 7) {
  urgency = 'normal';
}
```

### Customize Email Template

**Edit `backend/src/services/emailService.js`:**
```javascript
// Change colors
const urgencyColor = urgency === 'urgent' ? '#ff0000' : '#ff9900';

// Change message
const subject = `Reminder: "${taskTitle}" deadline in ${daysUntilDue} days`;

// Add company logo
<img src="https://yourcompany.com/logo.png" alt="Logo" />
```

## 🚨 Troubleshooting

### Issue: No Reminders Sent

**Check:**
1. Are there tasks with upcoming deadlines?
   ```javascript
   db.tasks.find({ 
     dueDate: { $gte: new Date(), $lte: new Date(Date.now() + 3*24*60*60*1000) },
     assignee: { $exists: true }
   })
   ```

2. Is cron scheduler running?
   - Check server logs for "Deadline reminder scheduler active"

3. Is server running continuously?
   - Cron only works while server is running

**Solution:**
- Create test task with due date tomorrow
- Restart server to trigger immediate check
- Check logs for errors

### Issue: Duplicate Reminders

**Check:**
- Database for multiple notifications with same taskId and daysUntilDue

**Solution:**
- System already prevents duplicates within 24 hours
- If still occurring, check notification creation logic

### Issue: Emails Not Sending

**Check:**
1. Email credentials configured in `.env`?
2. Backend logs show email errors?
3. Gmail App Password correct?

**Solution:**
- Configure EMAIL_USER and EMAIL_PASSWORD
- Use App Password, not regular password
- Check spam folder

### Issue: Real-Time Notifications Not Appearing

**Check:**
1. User logged in?
2. Socket.io connected?
3. User in correct room?

**Solution:**
- Check browser console for Socket.io connection
- Verify user.id matches notification.user
- Check backend logs for "Real-time deadline reminder sent"

## 📈 Future Enhancements

Possible additions:
- [ ] Project deadline reminders
- [ ] Customizable reminder times per user
- [ ] Snooze functionality
- [ ] Escalation to project lead if overdue
- [ ] Weekly digest of upcoming deadlines
- [ ] SMS notifications (via Twilio)
- [ ] Slack/Discord integration
- [ ] Custom reminder intervals
- [ ] Reminder preferences per task
- [ ] Analytics dashboard for deadline tracking

## 📝 Best Practices

### For Admins
1. **Set realistic deadlines** - Give team enough time
2. **Assign tasks clearly** - Ensure assignee is set
3. **Monitor reminders** - Check if users are receiving them
4. **Adjust schedule** - Change reminder times if needed

### For Users
1. **Check notifications** - Don't ignore reminders
2. **Update progress** - Mark tasks as done when complete
3. **Communicate delays** - Let admin know if deadline at risk
4. **Set personal reminders** - Use calendar apps too

## 🎉 Summary

Your task management system now has **automatic deadline reminders**:

- ⏰ **Twice daily checks** (9 AM & 6 PM)
- 📧 **Beautiful email reminders** with urgency levels
- 🔔 **Real-time in-app notifications** via Socket.io
- ⚠️ **Smart urgency detection** (urgent/warning/normal)
- 🚫 **Duplicate prevention** (won't spam users)
- 🎯 **Targeted delivery** (only to assigned users)

**Your team will never miss a deadline again!** 🚀

---

**The system is ready to use - just restart your backend server!**
