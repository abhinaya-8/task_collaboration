import React, { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { Upload, X, File, Image as ImageIcon, FileText, Archive, CheckCircle2, AlertCircle, Download, Trash2, Eye, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import axios from 'axios';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL || 'https://task-collaboration-backend.onrender.com';

const FileUpload = ({ taskId, onUploadComplete, existingFiles = [], canUpload = false }) => {
  const [files, setFiles] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState({});
  const [deletingFiles, setDeletingFiles] = useState(new Set());
  const [previewFile, setPreviewFile] = useState(null);
  const [previewLoading, setPreviewLoading] = useState(false);

  // Get file icon based on mime type
  const getFileIcon = (mimetype) => {
    if (mimetype.startsWith('image/')) return <ImageIcon className="w-5 h-5" />;
    if (mimetype.includes('pdf')) return <FileText className="w-5 h-5" />;
    if (mimetype.includes('zip') || mimetype.includes('compressed')) return <Archive className="w-5 h-5" />;
    return <File className="w-5 h-5" />;
  };

  // Format file size
  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  };

  // Check if file is an image for preview
  const isImage = (file) => {
    return file.type.startsWith('image/');
  };

  // Handle file drop
  const onDrop = useCallback((acceptedFiles) => {
    const newFiles = acceptedFiles.map(file => ({
      file,
      id: Math.random().toString(36).substr(2, 9),
      preview: isImage(file) ? URL.createObjectURL(file) : null,
      status: 'pending' // pending, uploading, success, error
    }));
    setFiles(prev => [...prev, ...newFiles]);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'image/*': ['.png', '.jpg', '.jpeg', '.gif', '.webp'],
      'application/pdf': ['.pdf'],
      'application/msword': ['.doc'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
      'application/vnd.ms-excel': ['.xls'],
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
      'text/plain': ['.txt'],
      'application/zip': ['.zip']
    },
    maxSize: 10 * 1024 * 1024, // 10MB
    multiple: true
  });

  // Remove file from list
  const removeFile = (fileId) => {
    setFiles(prev => {
      const fileToRemove = prev.find(f => f.id === fileId);
      if (fileToRemove?.preview) {
        URL.revokeObjectURL(fileToRemove.preview);
      }
      return prev.filter(f => f.id !== fileId);
    });
  };

  // Upload files to server
  const uploadFiles = async () => {
    if (files.length === 0) return;

    setUploading(true);
    const token = sessionStorage.getItem('token') || localStorage.getItem('token');
    
    try {
      // Upload files one by one to track individual progress
      for (const fileObj of files) {
        if (fileObj.status === 'success') continue; // Skip already uploaded files

        const formData = new FormData();
        formData.append('files', fileObj.file);

        // Update status to uploading
        setFiles(prev => prev.map(f => 
          f.id === fileObj.id ? { ...f, status: 'uploading' } : f
        ));

        try {
          const response = await axios.post(
            `${API_URL}/tasks/${taskId}/upload`,
            formData,
            {
              headers: {
                'Content-Type': 'multipart/form-data',
                'Authorization': `Bearer ${token}`
              },
              onUploadProgress: (progressEvent) => {
                const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
                setUploadProgress(prev => ({
                  ...prev,
                  [fileObj.id]: percentCompleted
                }));
              }
            }
          );

          // Mark as success
          setFiles(prev => prev.map(f => 
            f.id === fileObj.id ? { ...f, status: 'success' } : f
          ));
        } catch (error) {
          console.error('Upload error:', error);
          // Mark as error
          setFiles(prev => prev.map(f => 
            f.id === fileObj.id ? { ...f, status: 'error', error: error.response?.data?.error || 'Upload failed' } : f
          ));
        }
      }

      // Call callback with success
      if (onUploadComplete) {
        onUploadComplete();
      }
    } catch (error) {
      console.error('Upload error:', error);
    } finally {
      setUploading(false);
    }
  };

  // Clear all files
  const clearFiles = () => {
    files.forEach(f => {
      if (f.preview) URL.revokeObjectURL(f.preview);
    });
    setFiles([]);
    setUploadProgress({});
  };

  // Download attachment
  const downloadAttachment = async (attachmentId, originalName) => {
    const token = sessionStorage.getItem('token') || localStorage.getItem('token');
    
    try {
      const response = await axios.get(
        `${API_URL}/tasks/${taskId}/attachments/${attachmentId}`,
        {
          headers: {
            'Authorization': `Bearer ${token}`
          },
          responseType: 'blob'
        }
      );

      // Create blob link to download
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', originalName);
      document.body.appendChild(link);
      link.click();
      link.parentNode.removeChild(link);
      window.URL.revokeObjectURL(url);
      
      toast.success('Download started');
    } catch (error) {
      console.error('Download error:', error);
      toast.error('Failed to download file');
    }
  };

  // Preview file
  const previewAttachment = async (file) => {
    setPreviewFile(file);
    setPreviewLoading(true);
    
    // For images, we can use direct URL
    if (file.mimetype?.startsWith('image/')) {
      setPreviewLoading(false);
      return;
    }
    
    // For PDFs and other files, we might need to fetch
    const token = sessionStorage.getItem('token') || localStorage.getItem('token');
    
    try {
      const response = await axios.get(
        `${API_URL}/tasks/${taskId}/attachments/${file.id || file._id}`,
        {
          headers: {
            'Authorization': `Bearer ${token}`
          },
          responseType: 'blob'
        }
      );
      
      const blob = new Blob([response.data], { type: file.mimetype });
      const url = URL.createObjectURL(blob);
      setPreviewFile({ ...file, previewUrl: url });
    } catch (error) {
      console.error('Preview error:', error);
      toast.error('Failed to load preview');
      setPreviewFile(null);
    } finally {
      setPreviewLoading(false);
    }
  };

  // Close preview
  const closePreview = () => {
    if (previewFile?.previewUrl) {
      URL.revokeObjectURL(previewFile.previewUrl);
    }
    setPreviewFile(null);
  };

  // Delete existing attachment
  const deleteAttachment = async (attachmentId) => {
    if (!window.confirm('Are you sure you want to delete this file?')) return;

    setDeletingFiles(prev => new Set([...prev, attachmentId]));
    const token = sessionStorage.getItem('token') || localStorage.getItem('token');

    try {
      await axios.delete(
        `${API_URL}/tasks/${taskId}/attachments/${attachmentId}`,
        {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        }
      );

      toast.success('File deleted successfully');
      
      // Trigger refresh
      if (onUploadComplete) {
        onUploadComplete();
      }
    } catch (error) {
      console.error('Delete error:', error);
      toast.error('Failed to delete file');
    } finally {
      setDeletingFiles(prev => {
        const newSet = new Set(prev);
        newSet.delete(attachmentId);
        return newSet;
      });
    }
  };

  return (
    <div className="space-y-4">
      {/* Admin-only notice for non-admins */}
      {!canUpload && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
          <p className="text-sm text-blue-800">
            <strong>ℹ️ View Only:</strong> Only authorized teammates can upload or delete files for this task.
          </p>
        </div>
      )}

      {/* Dropzone - Only show for admin */}
      {canUpload && (
      <div
        {...getRootProps()}
        className={`
          border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-all
          ${isDragActive 
            ? 'border-purple-500 bg-purple-50' 
            : 'border-gray-300 hover:border-purple-400 hover:bg-gray-50'
          }
        `}
      >
        <input {...getInputProps()} />
        <Upload className={`w-12 h-12 mx-auto mb-4 ${isDragActive ? 'text-purple-500' : 'text-gray-400'}`} />
        {isDragActive ? (
          <p className="text-purple-600 font-medium">Drop files here...</p>
        ) : (
          <div>
            <p className="text-gray-700 font-medium mb-2">
              Drag & drop files here, or click to select
            </p>
            <p className="text-sm text-gray-500">
              Supports: Images, PDFs, Documents, Zip files (Max 10MB each)
            </p>
          </div>
        )}
      </div>
      )}

      {/* Pending upload list */}
      {canUpload && files.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="font-semibold text-sm">Files to Upload ({files.length})</h4>
            <Button
              variant="ghost"
              size="sm"
              onClick={clearFiles}
              disabled={uploading}
              className="text-xs"
            >
              Clear All
            </Button>
          </div>

          <div className="space-y-2 max-h-80 overflow-y-auto">
            {files.map((fileObj) => (
              <div
                key={fileObj.id}
                className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg border border-gray-200"
              >
                {/* File Preview/Icon */}
                <div className="flex-shrink-0">
                  {fileObj.preview ? (
                    <img
                      src={fileObj.preview}
                      alt={fileObj.file.name}
                      className="w-12 h-12 object-cover rounded"
                    />
                  ) : (
                    <div className="w-12 h-12 bg-gray-200 rounded flex items-center justify-center text-gray-600">
                      {getFileIcon(fileObj.file.type)}
                    </div>
                  )}
                </div>

                {/* File Info */}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">
                    {fileObj.file.name}
                  </p>
                  <p className="text-xs text-gray-500">
                    {formatFileSize(fileObj.file.size)}
                  </p>

                  {/* Progress Bar */}
                  {fileObj.status === 'uploading' && (
                    <Progress 
                      value={uploadProgress[fileObj.id] || 0} 
                      className="h-1 mt-2"
                    />
                  )}

                  {/* Error Message */}
                  {fileObj.status === 'error' && (
                    <p className="text-xs text-red-500 mt-1">
                      {fileObj.error}
                    </p>
                  )}
                </div>

                {/* Status Icon */}
                <div className="flex-shrink-0">
                  {fileObj.status === 'success' && (
                    <CheckCircle2 className="w-5 h-5 text-green-500" />
                  )}
                  {fileObj.status === 'error' && (
                    <AlertCircle className="w-5 h-5 text-red-500" />
                  )}
                  {fileObj.status === 'pending' && (
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => removeFile(fileObj.id)}
                      disabled={uploading}
                      className="h-8 w-8"
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Upload Button */}
          <Button
            onClick={uploadFiles}
            disabled={uploading || files.every(f => f.status === 'success')}
            className="w-full bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
          >
            {uploading ? 'Uploading...' : 'Upload Files'}
          </Button>
        </div>
      )}

      {/* Existing Files */}
      {existingFiles.length > 0 && (
        <div className="space-y-3 pt-4 border-t">
          <h4 className="font-semibold text-sm">Attached Files ({existingFiles.length})</h4>
          <div className="space-y-2 max-h-80 overflow-y-auto">
            {existingFiles.map((file) => {
              const isDeleting = deletingFiles.has(file.id || file._id);
              const fileId = file.id || file._id;
              const isImageFile = file.mimetype?.startsWith('image/');
              
              return (
                <div
                  key={fileId}
                  className={`flex items-center gap-3 p-3 rounded-lg border transition-opacity ${
                    isDeleting ? 'opacity-50 bg-gray-100 border-gray-300' : 'bg-blue-50 border-blue-200'
                  }`}
                >
                  {/* File Preview/Icon */}
                  <div className="flex-shrink-0">
                    {isImageFile ? (
                      <div className="w-12 h-12 bg-gray-200 rounded flex items-center justify-center overflow-hidden">
                        <img
                          src={`${API_URL}/uploads/${file.filename}`}
                          alt={file.originalName}
                          className="w-full h-full object-cover"
                          crossOrigin="anonymous"
                          onError={(e) => {
                            console.error('Image load error:', file.filename);
                            e.target.style.display = 'none';
                            const iconDiv = document.createElement('div');
                            iconDiv.className = 'text-blue-600';
                            iconDiv.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><circle cx="8.5" cy="8.5" r="1.5"></circle><polyline points="21 15 16 10 5 21"></polyline></svg>';
                            e.target.parentElement.appendChild(iconDiv);
                          }}
                        />
                      </div>
                    ) : (
                      <div className="w-12 h-12 bg-blue-100 rounded flex items-center justify-center text-blue-600">
                        {getFileIcon(file.mimetype)}
                      </div>
                    )}
                  </div>

                  {/* File Info */}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate" title={file.originalName}>
                      {file.originalName}
                    </p>
                    <div className="flex items-center gap-2 text-xs text-gray-500">
                      <span>{formatFileSize(file.size)}</span>
                      {file.uploadedAt && (
                        <>
                          <span>•</span>
                          <span>{new Date(file.uploadedAt).toLocaleDateString()}</span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex items-center gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => previewAttachment(file)}
                      disabled={isDeleting}
                      className="text-purple-600 hover:text-purple-800 hover:bg-purple-100"
                      title="Preview"
                    >
                      <Eye className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => downloadAttachment(fileId, file.originalName)}
                      disabled={isDeleting}
                      className="text-blue-600 hover:text-blue-800 hover:bg-blue-100"
                      title="Download"
                    >
                      <Download className="w-4 h-4" />
                    </Button>
      {canUpload && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => deleteAttachment(fileId)}
                        disabled={isDeleting}
                        className="text-red-600 hover:text-red-800 hover:bg-red-100"
                        title="Delete"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Preview Modal */}
      <Dialog open={!!previewFile} onOpenChange={closePreview}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden">
          <DialogHeader>
            <DialogTitle className="flex items-center justify-between">
              <span className="truncate pr-4">{previewFile?.originalName}</span>
              <Button
                variant="ghost"
                size="icon"
                onClick={closePreview}
                className="flex-shrink-0"
              >
                <XCircle className="w-5 h-5" />
              </Button>
            </DialogTitle>
          </DialogHeader>
          
          <div className="overflow-auto max-h-[calc(90vh-100px)]">
            {previewLoading ? (
              <div className="flex items-center justify-center h-64">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
              </div>
            ) : previewFile?.mimetype?.startsWith('image/') ? (
              // Image Preview
              <div className="flex items-center justify-center bg-gray-100 rounded-lg p-4">
                <img
                  src={`${API_URL}/uploads/${previewFile.filename}`}
                  alt={previewFile.originalName}
                  className="max-w-full max-h-[70vh] object-contain rounded"
                  onError={(e) => {
                    e.target.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgZmlsbD0iI2VlZSIvPjx0ZXh0IHg9IjUwJSIgeT0iNTAlIiBmb250LWZhbWlseT0iQXJpYWwiIGZvbnQtc2l6ZT0iMTQiIGZpbGw9IiM5OTkiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGR5PSIuM2VtIj5JbWFnZSBub3QgZm91bmQ8L3RleHQ+PC9zdmc+';
                  }}
                />
              </div>
            ) : previewFile?.mimetype === 'application/pdf' ? (
              // PDF Preview
              <iframe
                src={previewFile.previewUrl || `${API_URL}/tasks/${taskId}/attachments/${previewFile.id || previewFile._id}`}
                className="w-full h-[70vh] border-0 rounded"
                title={previewFile.originalName}
              />
            ) : previewFile?.mimetype?.startsWith('text/') ? (
              // Text file preview
              <div className="bg-gray-50 p-4 rounded border">
                <pre className="whitespace-pre-wrap text-sm">
                  {previewFile.previewUrl ? (
                    <iframe
                      src={previewFile.previewUrl}
                      className="w-full h-[60vh] border-0"
                      title={previewFile.originalName}
                    />
                  ) : (
                    'Loading...'
                  )}
                </pre>
              </div>
            ) : (
              // Unsupported file type
              <div className="flex flex-col items-center justify-center h-64 text-gray-500">
                <File className="w-16 h-16 mb-4" />
                <p className="text-lg font-medium mb-2">Preview not available</p>
                <p className="text-sm mb-4">This file type cannot be previewed</p>
                <Button
                  onClick={() => downloadAttachment(previewFile.id || previewFile._id, previewFile.originalName)}
                  className="bg-gradient-to-r from-purple-500 to-pink-500"
                >
                  <Download className="w-4 h-4 mr-2" />
                  Download File
                </Button>
              </div>
            )}
          </div>
          
          {/* Preview Footer with Actions */}
          <div className="flex items-center justify-between pt-4 border-t">
            <div className="text-sm text-gray-500">
              {previewFile && (
                <span>
                  {formatFileSize(previewFile.size)} • {previewFile.mimetype}
                </span>
              )}
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={() => downloadAttachment(previewFile?.id || previewFile?._id, previewFile?.originalName)}
              >
                <Download className="w-4 h-4 mr-2" />
                Download
              </Button>
              <Button
                variant="outline"
                onClick={closePreview}
              >
                Close
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default FileUpload;
