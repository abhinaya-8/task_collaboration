# File Upload Feature Architecture

## System Overview

```
Frontend (React)
    ↓
FileUpload Component
    ↓
axios POST /tasks/:id/upload
    ↓
Backend (Express + Multer)
    ↓
MongoDB (metadata) + Filesystem (files)
```

## Component Structure

**Frontend:**
- `TaskModal.jsx` - Main task dialog with tabs
- `FileUpload.jsx` - Drag-and-drop component

**Backend:**
- `config/multer.js` - File upload configuration
- `routes/tasks.js` - Upload/download endpoints
- `models/Task.js` - Task schema with attachments

## API Endpoints

```
POST   /tasks/:taskId/upload
GET    /tasks/:taskId/attachments/:attachmentId
DELETE /tasks/:taskId/attachments/:attachmentId
```

## Data Flow

1. User drags files → react-dropzone captures
2. Click upload → FormData sent via axios
3. Backend validates → Multer saves to disk
4. Metadata saved to MongoDB
5. Success response → UI updates

## Security

- JWT authentication required
- Project membership validation
- File type/size validation
- Unique filename generation

## Tech Stack

- **Frontend**: React, react-dropzone, axios
- **Backend**: Express, Multer, Mongoose
- **Storage**: MongoDB + Local filesystem
