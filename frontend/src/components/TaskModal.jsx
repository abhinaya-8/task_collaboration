import React, { useState, useEffect, useRef } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useApp } from '@/context/AppContext';
import { toast } from 'sonner';
import { Calendar, MessageSquare, Trash2, Send, Paperclip, X, UserPlus } from 'lucide-react';
import { format } from 'date-fns';
import FileUpload from '@/components/FileUpload';

export default function TaskModal({ task, onClose, scrollToComments = false }) {
  const { updateTask, deleteTask, addComment, projects, user, refreshTask, tasks, canEditTask, canDeleteTask, getUserRoleInProject } = useApp();
  const [comment, setComment] = useState('');
  const [editedTask, setEditedTask] = useState(task);
  const commentsRef = useRef(null);
  const [commentsHighlight, setCommentsHighlight] = useState(false);
  const [activeTab, setActiveTab] = useState('comments');
  const [refreshKey, setRefreshKey] = useState(0);

  // Update editedTask when task changes (e.g., after refresh)
  useEffect(() => {
    const updatedTask = tasks.find(t => t.id === task.id);
    if (updatedTask) {
      setEditedTask(updatedTask);
    }
  }, [tasks, task.id]);

  const project = projects.find(p => p.id === task.projectId);
  const members = project?.members || [];
  const userRole = getUserRoleInProject(task.projectId);
  const canEdit = canEditTask(task);
  const canDelete = canDeleteTask(task);
  const isAdminOrOwner = userRole === 'owner' || userRole === 'admin';

  const handleUpdate = (field, value) => {
    // Members can only update status to 'done'
    if (!canEdit) {
      toast.error('You do not have permission to edit this task');
      return;
    }
    if (userRole === 'member' && field !== 'status') {
      toast.error('Members can only update task status');
      return;
    }
    if (userRole === 'member' && field === 'status' && value !== 'done') {
      toast.error('Members can only mark tasks as done');
      return;
    }
    const updated = { ...editedTask, [field]: value };
    setEditedTask(updated);
    updateTask(task.id, { [field]: value });
    toast.success('Task updated');
  };

  const handleAddComment = () => {
    if (!comment.trim()) return;
    addComment(task.id, comment);
    setComment('');
    toast.success('Comment added');
  };

  // When opened from a notification, scroll comments into view and briefly highlight
  useEffect(() => {
    if (scrollToComments && commentsRef.current) {
      commentsRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setCommentsHighlight(true);
      const t = setTimeout(() => setCommentsHighlight(false), 1200);
      return () => clearTimeout(t);
    }
  }, [scrollToComments]);

  const handleDelete = () => {
    if (window.confirm('Are you sure you want to delete this task?')) {
      deleteTask(task.id);
      toast.success('Task deleted');
      onClose();
    }
  };

  const priorityColors = {
    high: 'from-red-400 to-pink-400',
    medium: 'from-yellow-400 to-orange-400',
    low: 'from-green-400 to-teal-400'
  };

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto" data-testid="task-modal">
        <DialogHeader>
          <div className="flex items-start justify-between gap-4">
            <DialogTitle className="text-2xl flex-1" data-testid="task-modal-title">{editedTask.title}</DialogTitle>
            {canDelete && (
              <Button 
                variant="ghost" 
                size="icon" 
                onClick={handleDelete}
                className="text-red-500 hover:text-red-700 hover:bg-red-50"
                data-testid="delete-task-button"
              >
                <Trash2 className="w-5 h-5" />
              </Button>
            )}
          </div>
        </DialogHeader>

        <div className="space-y-6">
          {/* Description */}
          <div>
            <h3 className="font-semibold mb-2">Description</h3>
            <p className="text-gray-600" data-testid="task-modal-description">
              {editedTask.description || 'No description provided'}
            </p>
          </div>

          {/* Task Details */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Status</label>
              {canEdit ? (
                <Select 
                  value={editedTask.status} 
                  onValueChange={(value) => handleUpdate('status', value)}
                >
                  <SelectTrigger data-testid="task-modal-status-select">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {isAdminOrOwner && <SelectItem value="todo">To Do</SelectItem>}
                    {isAdminOrOwner && <SelectItem value="in-progress">In Progress</SelectItem>}
                    <SelectItem value="done">Done</SelectItem>
                  </SelectContent>
                </Select>
              ) : (
                <div className="px-3 py-2 rounded-md bg-gray-50 text-sm text-gray-700 capitalize" data-testid="task-modal-status-readonly">
                  {editedTask.status}
                </div>
              )}
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Priority</label>
              {isAdminOrOwner ? (
                <Select 
                  value={editedTask.priority} 
                  onValueChange={(value) => handleUpdate('priority', value)}
                >
                  <SelectTrigger data-testid="task-modal-priority-select">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                  </SelectContent>
                </Select>
              ) : (
                <div className="px-3 py-2 rounded-md bg-gray-50 text-sm text-gray-700 capitalize" data-testid="task-modal-priority-readonly">
                  {editedTask.priority}
                </div>
              )}
            </div>
          </div>

          {/* Due Date */}
          {editedTask.dueDate && (
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <Calendar className="w-4 h-4" />
              <span>Due: {format(new Date(editedTask.dueDate), 'MMMM dd, yyyy')}</span>
            </div>
          )}

          {/* Assignees (Multiple) */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Assignees</label>
            {isAdminOrOwner ? (
              <div className="space-y-3">
                {/* Selected Assignees */}
                <div className="flex flex-wrap gap-2">
                  {(editedTask.assignees || []).map((assignee) => (
                    <div key={assignee.id} className="flex items-center gap-2 bg-purple-50 px-3 py-2 rounded-full border border-purple-200">
                      <Avatar className="w-6 h-6">
                        <AvatarImage src={assignee.avatar} alt={assignee.name} />
                        <AvatarFallback className="bg-gradient-to-br from-purple-400 to-pink-400 text-white text-xs">
                          {assignee.name?.charAt(0)}
                        </AvatarFallback>
                      </Avatar>
                      <span className="text-sm font-medium">{assignee.name}</span>
                      <button
                        onClick={() => {
                          const newAssignees = (editedTask.assignees || []).filter(a => a.id !== assignee.id);
                          handleUpdate('assignees', newAssignees);
                        }}
                        className="text-gray-500 hover:text-red-500"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                  {(!editedTask.assignees || editedTask.assignees.length === 0) && (
                    <span className="text-sm text-gray-500">No assignees yet</span>
                  )}
                </div>
                
                {/* Add Assignee Dropdown */}
                <Select 
                  value="add"
                  onValueChange={(memberId) => {
                    if (memberId !== 'add') {
                      const selected = members.find(m => m.id === memberId);
                      if (selected) {
                        const currentAssignees = editedTask.assignees || [];
                        // Check if already assigned
                        if (!currentAssignees.find(a => a.id === selected.id)) {
                          handleUpdate('assignees', [...currentAssignees, selected]);
                        }
                      }
                    }
                  }}
                >
                  <SelectTrigger className="w-full" data-testid="task-modal-assignee-select">
                    <div className="flex items-center gap-2">
                      <UserPlus className="w-4 h-4" />
                      <span>Add Assignee</span>
                    </div>
                  </SelectTrigger>
                  <SelectContent>
                    {members
                      .filter(m => !(editedTask.assignees || []).find(a => a.id === m.id))
                      .map(m => (
                        <SelectItem key={m.id} value={m.id}>{m.name}</SelectItem>
                      ))}
                    {members.filter(m => !(editedTask.assignees || []).find(a => a.id === m.id)).length === 0 && (
                      <SelectItem value="none" disabled>All members assigned</SelectItem>
                    )}
                  </SelectContent>
                </Select>
              </div>
            ) : (
              <div className="flex flex-wrap gap-2">
                {(editedTask.assignees || []).map((assignee) => (
                  <div key={assignee.id} className="flex items-center gap-2 bg-gray-50 px-3 py-2 rounded-full">
                    <Avatar className="w-6 h-6">
                      <AvatarImage src={assignee.avatar} alt={assignee.name} />
                      <AvatarFallback className="bg-gradient-to-br from-purple-400 to-pink-400 text-white text-xs">
                        {assignee.name?.charAt(0)}
                      </AvatarFallback>
                    </Avatar>
                    <span className="text-sm font-medium">{assignee.name}</span>
                  </div>
                ))}
                {(!editedTask.assignees || editedTask.assignees.length === 0) && (
                  <span className="text-sm text-gray-500">Unassigned</span>
                )}
              </div>
            )}
          </div>

          <Separator />

          {/* Tabs for Comments and Attachments */}
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="comments" className="flex items-center gap-2">
                <MessageSquare className="w-4 h-4" />
                Comments ({(() => {
                  const visible = (editedTask.comments || []).filter(c => c.visibility === 'public' || (c.recipients || []).includes(user?.id || 'me'));
                  return visible.length;
                })()})
              </TabsTrigger>
              <TabsTrigger value="attachments" className="flex items-center gap-2">
                <Paperclip className="w-4 h-4" />
                Attachments ({editedTask.attachments?.length || 0})
              </TabsTrigger>
            </TabsList>

            {/* Comments Tab */}
            <TabsContent value="comments" className="space-y-2 mt-4">
              {/* Add Comment */}
              <div className="flex gap-2 mb-4">
                <Input
                  placeholder="Write a comment..."
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleAddComment()}
                  className="flex-1"
                  data-testid="comment-input"
                />
                <Button 
                  onClick={handleAddComment}
                  className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
                  data-testid="add-comment-button"
                >
                  <Send className="w-4 h-4" />
                </Button>
              </div>

              {/* Comments List */}
              <div
                ref={commentsRef}
                className={`space-y-3 max-h-60 overflow-y-auto ${commentsHighlight ? 'ring-2 ring-purple-300 rounded-md' : ''}`}
                data-testid="comments-list"
              >
                {editedTask.comments && editedTask.comments.length > 0 ? (
                  editedTask.comments
                    .filter(c => c.visibility === 'public' || (c.recipients || []).includes(user?.id || 'me'))
                    .map((c) => (
                    <div key={c.id} className="flex gap-3 p-3 rounded-lg bg-gray-50" data-testid="comment-item">
                      <Avatar className="w-8 h-8">
                        <AvatarFallback className="bg-gradient-to-br from-blue-400 to-purple-400 text-white text-xs">
                          {c.author?.charAt(0)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-medium text-sm">{c.author}</span>
                          <span className="text-xs text-gray-500">
                            {format(new Date(c.createdAt), 'MMM dd, HH:mm')}
                          </span>
                        </div>
                        <p className="text-sm text-gray-700">{c.text}</p>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-center text-gray-400 py-4" data-testid="no-comments">No comments yet</p>
                )}
              </div>
            </TabsContent>

            {/* Attachments Tab */}
            <TabsContent value="attachments" className="mt-4">
              <FileUpload 
                key={refreshKey}
                taskId={task.id} 
                existingFiles={editedTask.attachments || []}
                canUpload={isAdminOrOwner || (task.assignees || []).some(a => a.id === user?.id) || task.assignee?.id === user?.id}
                onUploadComplete={async () => {
                  toast.success('Files uploaded successfully');
                  await refreshTask(task.id);
                  setRefreshKey(prev => prev + 1);
                }}
              />
            </TabsContent>
          </Tabs>
        </div>
      </DialogContent>
    </Dialog>
  );
}
