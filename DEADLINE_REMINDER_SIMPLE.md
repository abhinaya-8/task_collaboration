# ⏰ Deadline Reminder - 1 Day Before

## ✅ How It Works

Your system now sends **automatic reminders 1 day before task deadlines**.

### When Reminders Are Sent

| Time | What Happens |
|------|--------------|
| **Due Tomorrow** | ⚠️ URGENT reminder sent |
| **Due Today** | ⚠️ URGENT reminder sent |
| **More than 1 day** | No reminder (too early) |
| **Already past due** | No reminder (too late) |

### Automatic Schedule

- **9:00 AM** - Morning check
- **6:00 PM** - Evening check
- **On server start** - Initial check

### Duplicate Prevention

- Only **1 reminder per task per day**
- Won't spam users with multiple reminders

## 📧 What Users Receive

### 1. Email Notification
```
Subject: ⚠️ URGENT: Task "Complete Feature" is due tomorrow!

┌─────────────────────────────────────┐
│  ⚠️ Deadline Reminder (RED)         │
├─────────────────────────────────────┤
│  Hi John,                           │
│                                     │
│  URGENT: Your task deadline is      │
│  approaching!                       │
│                                     │
│  📋 Complete Feature                │
│  Project: My Project                │
│  Description: Implement feature X   │
│                                     │
│  Due Date: November 8, 2025         │
│  Due TOMORROW!                      │
│                                     │
│  ⚠️ Please prioritize this task!   │
│                                     │
│  [View Task] (button)               │
└─────────────────────────────────────┘
```

### 2. In-App Notification
- 🔔 Bell icon bounces
- 📬 Toast notification appears
- 🔴 Badge shows unread count
- Message: "⚠️ URGENT: Task 'X' is due tomorrow!"

### 3. Database Record
- Saved to notifications collection
- Can be viewed in notification panel
- Marked as unread initially

## 🚀 Quick Start

**Restart Backend:**
```bash
cd backend
node src/server.js
```

**You'll see:**
```
🚀 API listening on http://localhost:4001
⏰ Running initial deadline check...
📅 Found X tasks due within 1 day
✅ Deadline checks completed
📅 Deadline reminder scheduler active (9:00 AM & 6:00 PM daily)
```

## 🧪 Testing

### Create Test Task

1. **Login as admin**
2. **Create a task**
3. **Set due date to tomorrow**
4. **Assign to a user**
5. **Restart backend** (triggers immediate check)
6. **Check:**
   - Backend console logs
   - User's email inbox
   - User's in-app notifications

### Manual Trigger

```bash
curl -X POST http://localhost:4001/deadlines/check \
  -H "Authorization: Bearer YOUR_TOKEN"
```

## 📊 Example Timeline

**Today (Nov 7):**
- Task created with due date Nov 8
- 9 AM check: ⚠️ Reminder sent "Due tomorrow!"
- 6 PM check: Already sent today, skipped

**Tomorrow (Nov 8 - Due Date):**
- 9 AM check: ⚠️ Reminder sent "Due TODAY!"
- 6 PM check: Already sent today, skipped

**Day After (Nov 9):**
- Task is overdue
- No reminder sent (too late)

## ⚙️ Configuration

### Change Schedule

Edit `backend/src/server.js`:

```javascript
// Run every hour instead
cron.schedule('0 * * * *', () => {
  runDeadlineChecks(io);
});

// Run only once at 9 AM
cron.schedule('0 9 * * *', () => {
  runDeadlineChecks(io);
});

// Run at 8 AM, 12 PM, 6 PM
cron.schedule('0 8,12,18 * * *', () => {
  runDeadlineChecks(io);
});
```

### Email Configuration (Optional)

Add to `backend/.env`:
```env
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your_email@gmail.com
EMAIL_PASSWORD=your_app_password
```

**Note:** If not configured, emails are logged to console.

## 🔍 Backend Logs

**Successful Check:**
```
⏰ Running scheduled deadline checks (9:00 AM)...
📅 Found 2 tasks due within 1 day
✅ Created deadline reminder notification: 123abc
📧 [EMAIL MOCK] Deadline reminder: { ... }
🔔 Real-time deadline reminder sent to user: user_id
✅ Deadline checks completed
```

**No Tasks Found:**
```
⏰ Running scheduled deadline checks (9:00 AM)...
📅 Found 0 tasks due within 1 day
✅ Deadline checks completed
```

**Duplicate Skipped:**
```
📅 Found 2 tasks due within 1 day
⏭️  Skipping duplicate reminder for task 123abc
✅ Created deadline reminder notification: 456def
```

## 🎯 Key Features

- ✅ **Simple** - Only notifies 1 day before
- ✅ **No spam** - Max 1 reminder per task per day
- ✅ **Automatic** - Runs in background
- ✅ **Triple notification** - Email + In-app + Database
- ✅ **Smart** - Only notifies assigned users
- ✅ **Urgent** - All reminders marked as urgent (red)

## 📝 Summary

Your deadline reminder system:
- Checks twice daily (9 AM & 6 PM)
- Sends reminders for tasks due within 24 hours
- Prevents duplicate notifications
- Delivers via email, in-app, and database

**Simple, effective, and automatic!** 🚀
