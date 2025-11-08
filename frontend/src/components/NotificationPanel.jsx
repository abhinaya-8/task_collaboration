import React, { useEffect, useRef } from 'react';
import { useApp } from '@/context/AppContext';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { X, Bell } from 'lucide-react';
import { format } from 'date-fns';
import { useNavigate } from 'react-router-dom';

export default function NotificationPanel({ onClose }) {
  const { notifications, markNotificationAsRead } = useApp();
  const navigate = useNavigate();
  const panelRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (panelRef.current && !panelRef.current.contains(event.target)) {
        onClose();
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [onClose]);

  return (
    <Card 
      ref={panelRef}
      className="absolute right-0 top-12 w-80 max-h-96 overflow-y-auto shadow-2xl border-0 glass z-50"
      data-testid="notification-panel"
    >
      <div className="sticky top-0 bg-white border-b p-4 flex items-center justify-between">
        <h3 className="font-semibold flex items-center gap-2">
          <Bell className="w-5 h-5 text-purple-500" />
          Notifications
        </h3>
        <Button variant="ghost" size="icon" onClick={onClose} data-testid="close-notifications">
          <X className="w-4 h-4" />
        </Button>
      </div>
      <div className="p-2">
        {notifications.length === 0 ? (
          <div className="text-center py-8 text-gray-400" data-testid="no-notifications">
            <Bell className="w-12 h-12 mx-auto mb-2 opacity-50" />
            <p>No notifications yet</p>
          </div>
        ) : (
          <div className="space-y-2">
            {notifications.map((notification) => (
              <div
                key={notification.id}
                onClick={() => {
                  markNotificationAsRead(notification.id);
                  if (notification.type === 'comment' && notification.projectId && notification.taskId) {
                    navigate(`/project/${notification.projectId}`, { state: { openTaskId: notification.taskId } });
                    onClose();
                  }
                }}
                className={`p-3 rounded-lg cursor-pointer transition-all ${
                  notification.read 
                    ? 'bg-gray-50 hover:bg-gray-100' 
                    : 'bg-purple-50 hover:bg-purple-100 border-l-4 border-purple-500'
                }`}
                data-testid="notification-item"
              >
                <p className="text-sm text-gray-800 mb-1">{notification.message}</p>
                <p className="text-xs text-gray-500">
                  {format(new Date(notification.createdAt), 'MMM dd, HH:mm')}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </Card>
  );
}
