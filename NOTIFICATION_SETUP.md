# Notification & Email System Setup Guide

## Overview
This system sends **database notifications** and **email notifications** when:
- A member is added to a project
- A task is assigned to a member

Features include:
- ✅ MongoDB persistence for all notifications
- ✅ Email notifications via Nodemailer
- ✅ Real-time notifications via Socket.io
- ✅ Admin-only access (only project leads can add members/assign tasks)
- ✅ Beautiful HTML email templates

---

## Backend Setup

### 1. Install Dependencies

```bash
cd backend
npm install nodemailer socket.io
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env` and fill in your credentials:

```bash
cp .env.example .env
```

Edit `.env`:

```env
MONGO_URI=mongodb://localhost:27017/task_management
JWT_SECRET=your_secret_key
PORT=4000
FRONTEND_URL=http://localhost:3000

# Email Configuration (Gmail example)
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_SECURE=false
EMAIL_USER=your_email@gmail.com
EMAIL_PASSWORD=your_gmail_app_password
```

### 3. Gmail App Password Setup (Recommended)

If using Gmail:

1. Go to your Google Account: https://myaccount.google.com/
2. Navigate to **Security** → **2-Step Verification** (enable if not already)
3. Go to **App Passwords**: https://myaccount.google.com/apppasswords
4. Generate a new app password for "Mail"
5. Copy the 16-character password and use it as `EMAIL_PASSWORD`

**Note:** Never use your regular Gmail password. Always use an App Password.

### 4. Alternative Email Services

#### SendGrid
```env
EMAIL_HOST=smtp.sendgrid.net
EMAIL_PORT=587
EMAIL_USER=apikey
EMAIL_PASSWORD=your_sendgrid_api_key
```

#### Mailgun
```env
EMAIL_HOST=smtp.mailgun.org
EMAIL_PORT=587
EMAIL_USER=your_mailgun_username
EMAIL_PASSWORD=your_mailgun_password
```

#### Testing (Ethereal - No real emails sent)
If you don't configure email credentials, the system will log emails to console instead of sending them.

---

## Frontend Setup

### 1. Install Socket.io Client

```bash
cd frontend
npm install socket.io-client
```

### 2. Configure Backend URL (Optional)

If your backend is not on `http://localhost:4000`, create/update `.env`:

```env
REACT_APP_BACKEND_URL=http://localhost:4000
```

---

## How It Works

### 1. **Adding a Member to a Project**

**Admin Action:**
```
Project Lead → Add Member → Enter email → Submit
```

**What Happens:**
1. ✅ Member is added to project in MongoDB
2. ✅ Notification saved to `notifications` collection
3. ✅ Email sent to member's email address
4. ✅ Real-time notification pushed via Socket.io
5. ✅ Frontend displays notification instantly

**Email Content:**
- Subject: "You've been added to project: [Project Name]"
- Body: Welcome message with project details and link

### 2. **Assigning a Task to a Member**

**Admin Action:**
```
Project Lead → Create/Edit Task → Assign to member → Save
```

**What Happens:**
1. ✅ Task assignment saved to MongoDB
2. ✅ Notification saved to `notifications` collection
3. ✅ Email sent to assignee's email address
4. ✅ Real-time notification pushed via Socket.io
5. ✅ Frontend displays notification instantly

**Email Content:**
- Subject: "New Task Assigned: [Task Title]"
- Body: Task details (title, description, deadline) and link

---

## Testing the System

### 1. Start Backend
```bash
cd backend
npm run dev
```

You should see:
```
🚀 API listening on http://localhost:4000
🔔 Socket.io ready for real-time notifications
Connected to MongoDB
```

### 2. Start Frontend
```bash
cd frontend
npm start
```

### 3. Test Workflow

1. **Register/Login** as a user (this will be the admin/project lead)
2. **Create a project** (you become the lead automatically)
3. **Register another user** (in a different browser/incognito) - this will be the member
4. **As admin:** Add the member to your project by email
   - ✅ Check console for email log (if no SMTP configured)
   - ✅ Check MongoDB `notifications` collection
   - ✅ Member should see notification instantly (if logged in)
5. **As admin:** Create a task and assign it to the member
   - ✅ Check console for email log
   - ✅ Check MongoDB `notifications` collection
   - ✅ Member should see notification instantly

### 4. Check Real-Time Notifications

**In Browser Console (Member's browser):**
```
🔌 Connected to notification server
👤 User [userId] joined their notification room
🔔 Received real-time notification: {...}
```

**In Backend Console:**
```
🔌 Client connected: [socketId]
👤 User [userId] joined their notification room
✅ Notification created: [notificationId]
📧 [EMAIL MOCK] Project member added: {...}  (if no SMTP)
✅ Project member email sent: [messageId]  (if SMTP configured)
🔔 Real-time notification sent to user: [userId]
```

---

## Database Schema

### Notification Model
```javascript
{
  user: ObjectId,           // User who receives the notification
  type: String,             // 'project_member_added' | 'task_assigned'
  message: String,          // Display message
  meta: Object,             // { projectId, taskId, projectTitle, etc. }
  read: Boolean,            // Default: false
  createdAt: Date,
  updatedAt: Date
}
```

---

## API Endpoints

### Notifications
- `GET /notifications` - Get all notifications for logged-in user
- `POST /notifications` - Create notification (used internally)
- `PATCH /notifications/:id/read` - Mark notification as read

### Projects
- `POST /projects/:id/members` - Add member (admin only) → Triggers notification

### Tasks
- `POST /projects/:id/tasks` - Create task (admin only) → Triggers notification if assigned
- `PATCH /tasks/:taskId` - Update task (admin only) → Triggers notification if assignee changed

---

## Security Features

✅ **Admin-only actions:** Only project leads can add members or assign tasks
✅ **JWT authentication:** All routes require valid token
✅ **Email validation:** Only registered users can be added
✅ **One notification per action:** Prevents duplicate notifications
✅ **Socket.io rooms:** Users only receive their own notifications

---

## Troubleshooting

### Emails Not Sending

1. **Check environment variables:**
   ```bash
   echo $EMAIL_USER
   echo $EMAIL_PASSWORD
   ```

2. **Check backend logs:**
   - Look for `✅ Email sent` or `❌ Failed to send email`

3. **Gmail issues:**
   - Ensure 2FA is enabled
   - Use App Password, not regular password
   - Check "Less secure app access" is OFF (use App Password instead)

4. **Test with Ethereal:**
   - Leave `EMAIL_USER` and `EMAIL_PASSWORD` empty
   - Emails will be logged to console

### Real-Time Notifications Not Working

1. **Check Socket.io connection:**
   - Open browser console
   - Look for "🔌 Connected to notification server"

2. **Check backend logs:**
   - Look for "🔌 Client connected"
   - Look for "👤 User [userId] joined their notification room"

3. **CORS issues:**
   - Ensure frontend URL is in `cors.origin` array in `server.js`

4. **Port conflicts:**
   - Ensure backend is running on port 4000
   - Check `REACT_APP_BACKEND_URL` in frontend

### Notifications Not Persisting

1. **Check MongoDB connection:**
   - Ensure `MONGO_URI` is correct
   - Check "Connected to MongoDB" in backend logs

2. **Check Notification model:**
   - Verify `backend/src/models/Notification.js` exists

3. **Check database:**
   ```bash
   mongosh
   use task_management
   db.notifications.find()
   ```

---

## Customization

### Email Templates

Edit `backend/src/services/emailService.js`:
- Modify HTML templates in `sendProjectMemberAddedEmail` and `sendTaskAssignedEmail`
- Customize colors, fonts, and layout

### Notification Types

Add new notification types in `backend/src/services/notificationService.js`:
```javascript
export async function notifyCustomEvent({ userId, ... }) {
  await createNotification({
    userId,
    type: 'custom_event',
    message: 'Your custom message',
    meta: { ... },
    sendEmail: true,
    emailData: { ... },
  });
}
```

### Real-Time Events

Add custom Socket.io events in `backend/src/server.js`:
```javascript
socket.on('custom_event', (data) => {
  // Handle custom event
});
```

---

## Production Deployment

### Environment Variables
- Set all required env vars on your hosting platform
- Use production email service (SendGrid, Mailgun, etc.)
- Update `FRONTEND_URL` to your production domain

### Security
- Use strong `JWT_SECRET`
- Enable HTTPS for Socket.io
- Restrict CORS origins to production domains only

### Monitoring
- Log all email sends
- Monitor Socket.io connections
- Track notification delivery rates

---

## Support

For issues or questions:
1. Check backend console logs
2. Check browser console logs
3. Verify MongoDB connection
4. Test email configuration with a simple test script

---

**Congratulations! Your notification and email system is now fully functional.** 🎉
