# File Upload Feature Documentation

## Overview
A modern drag-and-drop file upload feature has been implemented for the Task page, allowing users to attach files to tasks with real-time upload progress tracking and image previews.

## Features
✅ **Drag & Drop Interface** - Intuitive drag-and-drop zone with visual feedback  
✅ **Multiple File Support** - Upload multiple files simultaneously  
✅ **File Type Validation** - Supports images, PDFs, documents, and zip files  
✅ **Upload Progress** - Real-time progress tracking for each file  
✅ **Image Previews** - Automatic thumbnail generation for image files  
✅ **File Management** - View, download, and remove attachments  
✅ **Size Limits** - 10MB per file limit with validation  
✅ **Responsive Design** - Works seamlessly on all screen sizes  

## Supported File Types
- **Images**: PNG, JPG, JPEG, GIF, WebP
- **Documents**: PDF, DOC, DOCX, XLS, XLSX, TXT
- **Archives**: ZIP

## Installation & Setup

### Dependencies Installed
**Backend:**
```bash
npm install multer
```

**Frontend:**
```bash
npm install react-dropzone
```

### Backend Changes

#### 1. Task Model Updated
File: `backend/src/models/Task.js`

Added `attachments` field to store file metadata:
```javascript
attachments: [{
  filename: String,        // Unique filename on server
  originalName: String,    // Original uploaded filename
  mimetype: String,        // File MIME type
  size: Number,           // File size in bytes
  path: String,           // Server file path
  uploadedBy: ObjectId,   // User who uploaded
  uploadedAt: Date        // Upload timestamp
}]
```

#### 2. Multer Configuration
File: `backend/src/config/multer.js`

Configured file upload handling with:
- Unique filename generation
- File type validation
- 10MB size limit
- Automatic uploads directory creation

#### 3. API Endpoints Added
File: `backend/src/routes/tasks.js`

**Upload Files:**
```
POST /tasks/:taskId/upload
Content-Type: multipart/form-data
Authorization: Bearer <token>

Body: FormData with 'files' field (max 10 files)

Response: 201 Created
{
  "message": "Files uploaded successfully",
  "files": [
    {
      "id": "attachment_id",
      "filename": "unique_filename.jpg",
      "originalName": "photo.jpg",
      "mimetype": "image/jpeg",
      "size": 1024000,
      "uploadedAt": "2024-01-01T00:00:00.000Z"
    }
  ]
}
```

**Download File:**
```
GET /tasks/:taskId/attachments/:attachmentId
Authorization: Bearer <token>

Response: File download
```

**Delete Attachment:**
```
DELETE /tasks/:taskId/attachments/:attachmentId
Authorization: Bearer <token>

Response: 204 No Content
```

#### 4. Static File Serving
File: `backend/src/server.js`

Added static file serving for uploads:
```javascript
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));
```

### Frontend Changes

#### 1. FileUpload Component
File: `frontend/src/components/FileUpload.jsx`

A reusable React component with:
- Drag-and-drop zone using react-dropzone
- File preview generation
- Upload progress tracking
- File list management
- Integration with backend API

**Props:**
- `taskId` (string, required): Task ID for file association
- `onUploadComplete` (function, optional): Callback after successful upload
- `existingFiles` (array, optional): Array of existing attachments

#### 2. TaskModal Integration
File: `frontend/src/components/TaskModal.jsx`

Added tabs for Comments and Attachments:
- Switched from single comments section to tabbed interface
- Integrated FileUpload component in Attachments tab
- Shows attachment count in tab label

## Usage Instructions

### For Users

1. **Open a Task**
   - Click on any task card to open the Task Modal

2. **Navigate to Attachments Tab**
   - Click on the "Attachments" tab next to "Comments"

3. **Upload Files**
   - **Option A**: Drag files from your computer into the drop zone
   - **Option B**: Click the drop zone to open file picker
   - Select one or multiple files (up to 10MB each)

4. **Review Files**
   - See file previews (for images) or icons (for other types)
   - Check file names and sizes
   - Remove unwanted files using the X button

5. **Upload**
   - Click "Upload Files" button
   - Watch real-time progress for each file
   - Success indicators appear when complete

6. **Manage Attachments**
   - View all attached files in "Attached Files" section
   - Download files by clicking "Download" link
   - Files are organized with icons and metadata

### For Developers

#### Using FileUpload Component

```jsx
import FileUpload from '@/components/FileUpload';

function MyComponent() {
  const handleUploadComplete = () => {
    console.log('Upload completed!');
    // Refresh task data or show notification
  };

  return (
    <FileUpload
      taskId="task_123"
      existingFiles={[
        {
          id: "att_1",
          originalName: "document.pdf",
          mimetype: "application/pdf",
          size: 1024000
        }
      ]}
      onUploadComplete={handleUploadComplete}
    />
  );
}
```

#### API Integration Example

```javascript
// Upload files
const uploadFiles = async (taskId, files) => {
  const formData = new FormData();
  files.forEach(file => {
    formData.append('files', file);
  });

  const response = await axios.post(
    `http://localhost:4000/tasks/${taskId}/upload`,
    formData,
    {
      headers: {
        'Content-Type': 'multipart/form-data',
        'Authorization': `Bearer ${token}`
      },
      onUploadProgress: (progressEvent) => {
        const percentCompleted = Math.round(
          (progressEvent.loaded * 100) / progressEvent.total
        );
        console.log(`Upload progress: ${percentCompleted}%`);
      }
    }
  );

  return response.data;
};

// Download file
const downloadFile = (taskId, attachmentId) => {
  window.open(
    `http://localhost:4000/tasks/${taskId}/attachments/${attachmentId}`,
    '_blank'
  );
};
```

## File Structure

```
backend/
├── src/
│   ├── config/
│   │   └── multer.js          # Multer configuration
│   ├── models/
│   │   └── Task.js            # Updated Task model
│   ├── routes/
│   │   └── tasks.js           # File upload endpoints
│   └── server.js              # Static file serving
└── uploads/                   # File storage (auto-created)

frontend/
└── src/
    └── components/
        ├── FileUpload.jsx     # File upload component
        └── TaskModal.jsx      # Updated with tabs
```

## Security Considerations

1. **File Type Validation**: Only allowed MIME types can be uploaded
2. **Size Limits**: 10MB maximum per file
3. **Authentication**: All endpoints require valid JWT token
4. **Authorization**: Only project members can upload/download files
5. **Unique Filenames**: Prevents file overwrites and conflicts

## Error Handling

The system handles various error scenarios:
- Invalid file types → User-friendly error message
- File too large → Size limit error
- Network errors → Automatic cleanup of partial uploads
- Unauthorized access → 403 Forbidden response
- Missing files → 404 Not Found response

## Performance Optimizations

1. **Individual File Progress**: Each file shows separate progress
2. **Lazy Loading**: Image previews use object URLs
3. **Memory Cleanup**: Preview URLs are revoked when files are removed
4. **Chunked Uploads**: Large files handled efficiently by multer
5. **Concurrent Uploads**: Multiple files can upload simultaneously

## Customization Options

### Change File Size Limit
Edit `backend/src/config/multer.js`:
```javascript
limits: {
  fileSize: 20 * 1024 * 1024 // Change to 20MB
}
```

### Add More File Types
Edit `backend/src/config/multer.js`:
```javascript
const allowedMimes = [
  // ... existing types
  'video/mp4',  // Add video support
  'audio/mpeg'  // Add audio support
];
```

### Customize Upload UI
Edit `frontend/src/components/FileUpload.jsx` to modify:
- Colors and styling
- Progress bar appearance
- File icons
- Layout and spacing

## Testing

### Manual Testing Checklist
- [ ] Upload single file
- [ ] Upload multiple files
- [ ] Drag and drop functionality
- [ ] File type validation
- [ ] Size limit validation
- [ ] Upload progress display
- [ ] Image preview generation
- [ ] Download attachment
- [ ] Remove file before upload
- [ ] View existing attachments
- [ ] Error handling (invalid file, network error)

### API Testing with cURL

```bash
# Upload file
curl -X POST http://localhost:4000/tasks/TASK_ID/upload \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -F "files=@/path/to/file.pdf"

# Download file
curl -X GET http://localhost:4000/tasks/TASK_ID/attachments/ATTACHMENT_ID \
  -H "Authorization: Bearer YOUR_TOKEN" \
  --output downloaded_file.pdf

# Delete attachment
curl -X DELETE http://localhost:4000/tasks/TASK_ID/attachments/ATTACHMENT_ID \
  -H "Authorization: Bearer YOUR_TOKEN"
```

## Troubleshooting

### Files not uploading
1. Check backend server is running on port 4000
2. Verify JWT token is valid
3. Check file size is under 10MB
4. Ensure file type is supported
5. Check browser console for errors

### Upload progress not showing
1. Verify axios is properly configured
2. Check onUploadProgress callback is working
3. Ensure Progress component is imported correctly

### Files not downloading
1. Check file exists in uploads directory
2. Verify static file serving is configured
3. Check attachment ID is correct
4. Ensure user has permission to access task

### Images not previewing
1. Check file is actually an image type
2. Verify browser supports image format
3. Check object URL is being created
4. Ensure preview cleanup is not premature

## Future Enhancements

Potential improvements for future versions:
- [ ] Cloud storage integration (AWS S3, Google Cloud Storage)
- [ ] Image compression before upload
- [ ] Drag to reorder attachments
- [ ] Batch download as ZIP
- [ ] File versioning
- [ ] Inline image viewing in modal
- [ ] Video/audio player integration
- [ ] File sharing with external users
- [ ] Attachment comments/annotations
- [ ] Virus scanning integration

## Support

For issues or questions:
1. Check this documentation first
2. Review error messages in browser console
3. Check backend logs for server errors
4. Verify all dependencies are installed
5. Ensure API endpoints are accessible

## License

This feature is part of the MERN project management application.
