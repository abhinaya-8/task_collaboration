# Persistent User Data Storage Implementation

## Overview
This document describes the comprehensive persistent data storage system that ensures all user data (tasks, projects, preferences, and progress) is securely saved to MongoDB and restored on login.

---

## Architecture

### Backend (MongoDB + Express)

#### 1. **Enhanced User Model** (`backend/src/models/User.js`)
```javascript
{
  name: String,
  email: String (unique, indexed),
  passwordHash: String,
  avatar: String,
  preferences: {
    theme: 'light' | 'dark' | 'system',
    notifications: Boolean,
    emailNotifications: Boolean,
    language: String
  },
  lastLogin: Date,
  lastActivity: Date,
  timestamps: true
}
```

**Features:**
- User preferences stored in database
- Activity tracking (last login, last activity)
- Automatic `lastActivity` update on save

#### 2. **User Routes** (`backend/src/routes/user.js`)

**Endpoints:**

- `GET /user/profile` - Get user profile with preferences
- `PATCH /user/profile` - Update user profile (name, avatar)
- `GET /user/preferences` - Get user preferences
- `PATCH /user/preferences` - Update user preferences
- `POST /user/activity` - Update last activity timestamp

**Security:** All routes require authentication via JWT token

#### 3. **Enhanced Auth Routes** (`backend/src/routes/auth.js`)

**Login Enhancement:**
```javascript
POST /auth/login
- Updates lastLogin timestamp
- Returns user preferences with token
- Enables immediate preference restoration
```

#### 4. **Existing Data Models**

**Project Model:**
- Linked to user via `members.user` ObjectId
- Automatically fetched on login

**Task Model:**
- Linked to project via `project` ObjectId
- Linked to assignees via `assignee` and `assignees` arrays
- Attachments stored with metadata

**Notification Model:**
- User-specific notifications
- Real-time sync via Socket.io

**Chat Model:**
- Project-specific messages
- Linked to users

---

### Frontend (React Context)

#### 1. **Enhanced AppContext** (`frontend/src/context/AppContext.jsx`)

**New State:**
```javascript
const [userPreferences, setUserPreferences] = useState({});
const activityTimerRef = useRef(null);
```

**New Functions:**

##### `loadUserPreferences()`
- Fetches user preferences from `/user/preferences`
- Called automatically on login
- Updates local state

##### `updateUserPreferences(preferences)`
- Saves preferences to database
- Updates local state
- Returns updated preferences

##### `updateActivity()`
- Sends activity ping to server
- Called every 5 minutes automatically
- Tracks user engagement

**Activity Tracking:**
```javascript
useEffect(() => {
  if (!token) return;
  
  // Update immediately
  updateActivity();
  
  // Update every 5 minutes
  const timer = setInterval(updateActivity, 5 * 60 * 1000);
  
  return () => clearInterval(timer);
}, [token]);
```

#### 2. **Enhanced Logout**

**Complete Data Cleanup:**
```javascript
logout() {
  // Clear state
  setUser(null);
  setProjects([]);
  setTasks([]);
  setNotifications([]);
  setChats({});
  setUserPreferences({});
  
  // Clear storage
  localStorage.clear();
  sessionStorage.clear();
  
  // Disconnect socket
  socket.disconnect();
  
  // Clear timers
  clearInterval(activityTimer);
}
```

#### 3. **Data Hydration on Login**

**Automatic Data Restoration:**
```javascript
useEffect(() => {
  if (!token || hydrationAttempted) return;
  
  async function hydrate() {
    // 1. Validate token & get user
    const me = await api('/auth/me');
    setUser(me.user);
    
    // 2. Load projects
    const projects = await api('/projects');
    setProjects(projects);
    
    // 3. Load notifications
    const notifications = await api('/notifications');
    setNotifications(notifications);
    
    // 4. Load preferences
    const prefs = await api('/user/preferences');
    setUserPreferences(prefs);
  }
  
  hydrate();
}, [token]);
```

---

## Data Flow

### Login Flow
```
1. User enters credentials
   ↓
2. POST /auth/login
   ↓
3. Server validates & updates lastLogin
   ↓
4. Returns: { token, user, preferences }
   ↓
5. Frontend stores token in sessionStorage
   ↓
6. Frontend hydrates data:
   - Projects from /projects
   - Notifications from /notifications
   - Preferences from /user/preferences
   ↓
7. User sees all their data restored
```

### Data Persistence Flow
```
User Action (create/update task, project, etc.)
   ↓
Frontend updates local state
   ↓
API call to backend (if authenticated)
   ↓
MongoDB saves data
   ↓
Success: Local state already updated
Failure: Fallback to local-only mode
```

### Logout Flow
```
1. User clicks logout
   ↓
2. Frontend clears all state
   ↓
3. Clears localStorage & sessionStorage
   ↓
4. Disconnects Socket.io
   ↓
5. Stops activity tracking
   ↓
6. Redirects to login
```

---

## Storage Strategy

### Session Storage (Temporary)
- **Token**: JWT authentication token
- **Purpose**: Maintain login session
- **Cleared**: On logout or browser close

### Local Storage (Cache Only)
- **User**: Basic user info (name, email, avatar)
- **Projects**: Cached project list
- **Tasks**: Cached tasks
- **Chats**: Cached messages
- **Purpose**: Quick access, offline fallback
- **Cleared**: On logout

### MongoDB (Permanent)
- **Users**: All user data, preferences, activity
- **Projects**: All projects with members
- **Tasks**: All tasks with assignees, attachments
- **Notifications**: All notifications
- **Comments**: All task comments
- **Chat Messages**: All project messages
- **Purpose**: Persistent, secure storage
- **Cleared**: Never (unless user deletes account)

---

## Security Features

### 1. **Authentication**
- JWT tokens with expiration
- Token validation on every request
- Secure password hashing (bcrypt)

### 2. **Authorization**
- User can only access their own data
- Project members can only access their projects
- Task assignees can only modify their tasks

### 3. **Data Validation**
- Zod schema validation on all inputs
- MongoDB schema validation
- Type checking on frontend

### 4. **Activity Tracking**
- Last login timestamp
- Last activity timestamp
- Helps identify inactive accounts

---

## Usage Examples

### Save User Preferences
```javascript
const { updateUserPreferences } = useApp();

// Update theme preference
await updateUserPreferences({ theme: 'dark' });

// Update notification settings
await updateUserPreferences({ 
  notifications: true,
  emailNotifications: false 
});
```

### Access User Data
```javascript
const { user, projects, tasks, userPreferences } = useApp();

// User info
console.log(user.name, user.email);

// User preferences
console.log(userPreferences.theme);

// User's projects
projects.forEach(project => {
  console.log(project.title);
});

// User's tasks
tasks.forEach(task => {
  console.log(task.title, task.status);
});
```

### Manual Activity Update
```javascript
const { updateActivity } = useApp();

// Update activity on important actions
await updateActivity();
```

---

## Benefits

### ✅ **Data Persistence**
- All user data saved to MongoDB
- Survives browser refresh, logout, device change
- Accessible from any device

### ✅ **Seamless Experience**
- Automatic data restoration on login
- No manual sync required
- Real-time updates via Socket.io

### ✅ **Offline Fallback**
- Local storage cache for quick access
- Works without internet (limited)
- Syncs when connection restored

### ✅ **Activity Tracking**
- Know when users were last active
- Identify inactive accounts
- Analytics for user engagement

### ✅ **User Preferences**
- Theme preference persists
- Notification settings saved
- Language preference stored

---

## Testing

### Test Login/Logout Cycle
1. Login with credentials
2. Create projects and tasks
3. Update preferences
4. Logout
5. Login again
6. ✅ All data should be restored

### Test Multi-Device
1. Login on Device A
2. Create data
3. Logout
4. Login on Device B
5. ✅ All data should appear

### Test Activity Tracking
1. Login
2. Wait 5 minutes
3. Check database: `lastActivity` should update
4. ✅ Activity timestamp updated

---

## Troubleshooting

### Data Not Persisting
- Check MongoDB connection
- Verify JWT token is valid
- Check browser console for errors
- Ensure API endpoints are accessible

### Preferences Not Loading
- Check `/user/preferences` endpoint
- Verify token in request headers
- Check MongoDB user document

### Activity Not Updating
- Check browser console for errors
- Verify 5-minute interval is running
- Check `/user/activity` endpoint

---

## Future Enhancements

1. **Data Export**
   - Allow users to export all their data
   - JSON/CSV format

2. **Data Import**
   - Import tasks from other tools
   - Bulk upload

3. **Backup & Restore**
   - Automatic backups
   - Point-in-time restore

4. **Sync Indicators**
   - Show sync status
   - Offline mode indicator

5. **Conflict Resolution**
   - Handle multi-device conflicts
   - Last-write-wins strategy

---

## Conclusion

The persistent data storage system ensures that users never lose their work. All data is securely stored in MongoDB and automatically restored on login, providing a seamless experience across devices and sessions.
