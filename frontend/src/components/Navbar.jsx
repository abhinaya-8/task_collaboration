import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '@/context/AppContext';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Bell, User, LogOut, FolderKanban } from 'lucide-react';
import NotificationPanel from '@/components/NotificationPanel';

export default function Navbar() {
  const { user, logout, notifications } = useApp();
  const navigate = useNavigate();
  const [showNotifications, setShowNotifications] = useState(false);
  const [bellShake, setBellShake] = useState(false);
  const prevNotificationCount = useRef(notifications.length);

  const unreadCount = notifications.filter(n => !n.read).length;

  // Animate bell when new notification arrives
  useEffect(() => {
    if (notifications.length > prevNotificationCount.current) {
      setBellShake(true);
      setTimeout(() => setBellShake(false), 1000);
    }
    prevNotificationCount.current = notifications.length;
  }, [notifications.length]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className="glass border-b border-purple-100/50 dark:border-purple-900/50 sticky top-0 z-50 backdrop-blur-xl" data-testid="navbar">
      <div className="container mx-auto px-4 py-4">
        <div className="flex items-center justify-between">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-3 group" data-testid="logo-link">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center shadow-lg shadow-purple-500/30 group-hover:scale-110 group-hover:shadow-xl group-hover:shadow-purple-500/40 transition-all duration-300">
              <FolderKanban className="w-6 h-6 text-white" />
            </div>
            <span className="text-2xl font-bold bg-gradient-to-r from-purple-600 via-purple-500 to-pink-600 bg-clip-text text-transparent">
              TaskFlow
            </span>
          </Link>

          {/* Right Section */}
          <div className="flex items-center gap-4">
            {/* Notifications */}
            <div className="relative">
              <Button 
                variant="ghost" 
                size="icon"
                onClick={() => setShowNotifications(!showNotifications)}
                className={`relative hover:bg-purple-50 dark:hover:bg-purple-900/20 transition-all ${bellShake ? 'animate-bounce' : ''}`}
                data-testid="notifications-button"
              >
                <Bell className={`w-5 h-5 ${bellShake ? 'text-purple-600' : ''}`} />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 bg-gradient-to-r from-red-500 to-pink-500 rounded-full text-white text-xs flex items-center justify-center" data-testid="notification-badge">
                    {unreadCount}
                  </span>
                )}
              </Button>
              {showNotifications && (
                <NotificationPanel onClose={() => setShowNotifications(false)} />
              )}
            </div>

            {/* User Menu */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex items-center gap-3 hover:opacity-80 transition-all duration-300 group" data-testid="user-menu-trigger">
                  <Avatar className="w-10 h-10 border-2 border-purple-200 dark:border-purple-800 shadow-md group-hover:shadow-lg group-hover:border-purple-300 dark:group-hover:border-purple-700 transition-all">
                    <AvatarImage src={user?.avatar} alt={user?.name} />
                    <AvatarFallback className="bg-gradient-to-br from-purple-500 to-pink-500 text-white font-semibold">
                      {user?.name?.charAt(0)}
                    </AvatarFallback>
                  </Avatar>
                  <span className="font-medium hidden md:block text-gray-700 dark:text-gray-300">{user?.name}</span>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuItem onClick={() => navigate('/profile')} data-testid="profile-menu-item">
                  <User className="w-4 h-4 mr-2" />
                  Profile
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleLogout} className="text-red-600" data-testid="logout-menu-item">
                  <LogOut className="w-4 h-4 mr-2" />
                  Log Out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>
    </nav>
  );
}
