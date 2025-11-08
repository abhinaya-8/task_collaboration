# Quick Start Guide - File Upload Feature

## 🚀 Getting Started in 3 Steps

### 1. Start Your Servers

**Backend:**
```bash
cd backend
npm run dev
```

**Frontend:**
```bash
cd frontend
npm start
```

### 2. Access the Feature

1. Open your app at `http://localhost:3000`
2. Login to your account
3. Navigate to any project
4. Click on a task to open the Task Modal
5. Click the **"Attachments"** tab

### 3. Upload Files

**Drag & Drop:**
- Drag files from your computer into the drop zone
- Files will appear in the list
- Click "Upload Files"

**Or Click to Select:**
- Click the drop zone
- Select files from file picker
- Click "Upload Files"

## ✨ Key Features

| Feature | Description |
|---------|-------------|
| 📁 Multiple Files | Upload up to 10 files at once |
| 📊 Progress Tracking | See real-time upload progress |
| 🖼️ Image Previews | Automatic thumbnails for images |
| 📥 Download | Download any attached file |
| 🗑️ Remove | Delete files before or after upload |
| ✅ Validation | Automatic file type and size checks |

## 📋 Supported File Types

- **Images**: `.png`, `.jpg`, `.jpeg`, `.gif`, `.webp`
- **Documents**: `.pdf`, `.doc`, `.docx`, `.xls`, `.xlsx`, `.txt`
- **Archives**: `.zip`

**Size Limit**: 10MB per file

## 🎯 Common Use Cases

### Upload Project Documents
```
1. Open task "Project Requirements"
2. Go to Attachments tab
3. Drag requirements.pdf into drop zone
4. Click Upload Files
```

### Share Screenshots
```
1. Open task "Bug Report"
2. Go to Attachments tab
3. Drag screenshot.png into drop zone
4. See instant preview
5. Click Upload Files
```

### Attach Multiple Files
```
1. Open any task
2. Go to Attachments tab
3. Select multiple files (Ctrl/Cmd + Click)
4. All files appear in list
5. Click Upload Files
```

## 🔧 API Endpoints (For Developers)

### Upload Files
```http
POST /tasks/:taskId/upload
Authorization: Bearer <token>
Content-Type: multipart/form-data

FormData: files (array)
```

### Download File
```http
GET /tasks/:taskId/attachments/:attachmentId
Authorization: Bearer <token>
```

### Delete Attachment
```http
DELETE /tasks/:taskId/attachments/:attachmentId
Authorization: Bearer <token>
```

## 🎨 Component Usage

```jsx
import FileUpload from '@/components/FileUpload';

<FileUpload
  taskId="task_123"
  existingFiles={task.attachments}
  onUploadComplete={() => {
    toast.success('Files uploaded!');
  }}
/>
```

## ⚠️ Troubleshooting

| Issue | Solution |
|-------|----------|
| Upload fails | Check file size < 10MB and type is supported |
| No progress shown | Verify backend is running on port 4000 |
| Can't download | Ensure you're logged in and have access |
| Preview not showing | Only images show previews, others show icons |

## 📁 File Storage Location

Files are stored in:
```
backend/uploads/
```

Each file gets a unique name to prevent conflicts:
```
originalname-timestamp-randomid.ext
```

## 🔒 Security

- ✅ Only authenticated users can upload
- ✅ Only project members can access files
- ✅ File type validation prevents malicious files
- ✅ Size limits prevent server overload
- ✅ Unique filenames prevent overwrites

## 💡 Pro Tips

1. **Batch Upload**: Select multiple files at once for faster uploads
2. **Image Preview**: Hover over image thumbnails to see full preview
3. **Quick Remove**: Click X button to remove files before uploading
4. **Progress Check**: Watch the progress bar for each file
5. **Download All**: Use browser's download manager for multiple files

## 📞 Need Help?

Check the full documentation: `FILE_UPLOAD_DOCUMENTATION.md`

## 🎉 You're Ready!

The file upload feature is fully integrated and ready to use. Start uploading files to your tasks now!
