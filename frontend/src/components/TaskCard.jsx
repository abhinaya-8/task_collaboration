import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Calendar, MessageSquare, AlertCircle } from 'lucide-react';
import { format } from 'date-fns';

export default function TaskCard({ task, isDragging }) {
  const priorityColors = {
    high: 'from-red-400 to-pink-400',
    medium: 'from-yellow-400 to-orange-400',
    low: 'from-green-400 to-teal-400'
  };

  const priorityLabels = {
    high: 'High',
    medium: 'Medium',
    low: 'Low'
  };

  return (
    <Card 
      className={`cursor-pointer hover:shadow-lg transition-all ${
        isDragging ? 'rotate-3 opacity-50' : ''
      } border-0 shadow-md bg-white`}
      data-testid="task-card"
    >
      <CardContent className="p-4 space-y-3">
        {/* Priority Badge */}
        <div className="flex items-center justify-between">
          <span className={`px-3 py-1 rounded-full text-xs font-semibold bg-gradient-to-r ${priorityColors[task.priority]} text-white`} data-testid="task-priority-badge">
            {priorityLabels[task.priority]}
          </span>
          {task.dueDate && (
            <span className="text-xs text-gray-500 flex items-center gap-1">
              <Calendar className="w-3 h-3" />
              {format(new Date(task.dueDate), 'MMM dd')}
            </span>
          )}
        </div>

        {/* Title */}
        <h4 className="font-semibold text-gray-800 line-clamp-2" data-testid="task-title">
          {task.title}
        </h4>

        {/* Description */}
        {task.description && (
          <p className="text-sm text-gray-600 line-clamp-2" data-testid="task-description">
            {task.description}
          </p>
        )}

        {/* Footer */}
        <div className="flex items-center justify-between pt-2 border-t border-gray-100">
          {/* Assignees - Show multiple as stacked avatars */}
          <div className="flex items-center">
            {task.assignees && task.assignees.length > 0 ? (
              <div className="flex -space-x-2">
                {task.assignees.slice(0, 3).map((assignee, index) => (
                  <Avatar key={assignee.id} className="w-7 h-7 border-2 border-white" style={{ zIndex: 10 - index }}>
                    <AvatarImage src={assignee.avatar} alt={assignee.name} />
                    <AvatarFallback className="bg-gradient-to-br from-purple-400 to-pink-400 text-white text-xs">
                      {assignee.name?.charAt(0)}
                    </AvatarFallback>
                  </Avatar>
                ))}
                {task.assignees.length > 3 && (
                  <div className="w-7 h-7 rounded-full bg-gray-200 border-2 border-white flex items-center justify-center text-xs font-semibold text-gray-600">
                    +{task.assignees.length - 3}
                  </div>
                )}
              </div>
            ) : (
              <div className="w-7 h-7 rounded-full bg-gray-200 flex items-center justify-center">
                <AlertCircle className="w-4 h-4 text-gray-400" />
              </div>
            )}
          </div>

          {/* Comments Count */}
          {task.comments && task.comments.length > 0 && (
            <div className="flex items-center gap-1 text-gray-500">
              <MessageSquare className="w-4 h-4" />
              <span className="text-xs" data-testid="task-comments-count">{task.comments.length}</span>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
