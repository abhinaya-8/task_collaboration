import React, { createContext, useState, useContext, useEffect, useRef } from 'react';
import { io } from 'socket.io-client';

const AppContext = createContext();

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within AppProvider');
  }
  return context;
};

export const AppProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [projects, setProjects] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [chats, setChats] = useState({}); // { [projectId]: [ {id, senderId, senderName, text, createdAt} ] }
  const [token, setToken] = useState(() => sessionStorage.getItem('token'));
  const [isHydrating, setIsHydrating] = useState(() => Boolean(sessionStorage.getItem('token')));
  const [hydrationAttempted, setHydrationAttempted] = useState(false);
  const [userPreferences, setUserPreferences] = useState({});
  const [selectedRole, setSelectedRoleState] = useState(() => sessionStorage.getItem('selectedRole'));
  const API_URL = process.env.REACT_APP_BACKEND_URL || 'https://task-collaboration-backend.onrender.com';
  const socketRef = useRef(null);
  const activityTimerRef = useRef(null);

  const api = async (path, options = {}) => {
    const headers = {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    };
    const res = await fetch(`${API_URL}${path}`, { ...options, headers });
    const ct = res.headers.get('content-type') || '';
    const isJson = ct.includes('application/json');
    if (!res.ok) {
      let message = `Request failed: ${res.status}`;
      if (isJson) {
        const body = await res.json().catch(() => ({}));
        if (body && body.error) message = body.error;
      } else {
        const text = await res.text().catch(() => '');
        if (text) message = text;
      }
      throw new Error(message);
    }
    return isJson ? res.json() : res.text();
  };

  const signupBackend = async ({ name, email, password }) => {
    const res = await api('/auth/signup', { method: 'POST', body: JSON.stringify({ name, email, password }) });
    if (res?.token && res?.user) await loginWithToken(res);
    return res;
  };

  const loginBackend = async ({ email, password }) => {
    const res = await api('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
    if (!res?.token || !res?.user) {
      throw new Error('Login failed: Invalid response');
    }
    await loginWithToken(res);
    return res;
  };

  // Initialize mock data
  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    const storedProjects = localStorage.getItem('projects');
    const storedProjectsRole = localStorage.getItem('projectsRole');
    const storedSelectedRole = sessionStorage.getItem('selectedRole');
    const storedTasks = localStorage.getItem('tasks');
    const storedChats = localStorage.getItem('chats');

    if (storedUser) setUser(JSON.parse(storedUser));
    if (storedProjects && (!storedSelectedRole || storedProjectsRole === storedSelectedRole)) {
      setProjects(JSON.parse(storedProjects));
    }
    if (storedTasks) setTasks(JSON.parse(storedTasks));
    if (storedChats) setChats(JSON.parse(storedChats));
  }, []);

  // If we have a backend token, hydrate from backend (only once on mount)
  useEffect(() => {
    const hydrate = async () => {
      if (!token || hydrationAttempted) {
        setIsHydrating(false);
        return;
      }
      setHydrationAttempted(true);
      setIsHydrating(true);
      // Validate token and get user
      try {
        const me = await api('/auth/me');
        if (me?.user) {
          setUser(me.user);
          localStorage.setItem('user', JSON.stringify(me.user));
        } else {
          // invalid token shape -> clear
          setToken(null);
          sessionStorage.removeItem('token');
          localStorage.removeItem('user');
          setIsHydrating(false);
          return;
        }
      } catch (e) {
        // invalid token or auth failure -> clear
        setToken(null);
        sessionStorage.removeItem('token');
        localStorage.removeItem('user');
        setIsHydrating(false);
        return;
      }

      // Fetch projects filtered by selected role (if any), but do not clear token if this fails
      try {
        const storedRole = sessionStorage.getItem('selectedRole');
        const proj = await api(`/projects${storedRole ? `?role=${storedRole}` : ''}`);
        if (Array.isArray(proj)) {
          setProjects(proj);
          localStorage.setItem('projects', JSON.stringify(proj));
        }
      } catch (_e) {
        // ignore projects fetch errors during hydration
      }
      setIsHydrating(false);
    };
    hydrate();
  }, []);

  // Load notifications after auth
  useEffect(() => {
    const load = async () => {
      if (!token) return;
      try {
        const res = await api('/notifications');
        console.log('📥 Loaded notifications from DB:', res);
        const normalized = (res || []).map((n) => ({
          id: String(n._id || n.id),
          message: n.message,
          createdAt: n.createdAt ? new Date(n.createdAt) : new Date(),
          read: !!n.read,
          type: n.type || 'info',
          ...(n.meta || {}),
        }));
        console.log('📋 Normalized notifications:', normalized);
        setNotifications(normalized);
      } catch (e) {
        console.error('❌ Failed to load notifications:', e);
      }
    };
    load();
  }, [token]);

  // Setup Socket.io for real-time notifications
  useEffect(() => {
    if (!token || !user?.id) {
      // Disconnect socket if logged out
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      return;
    }

    // Connect to Socket.io server
    const socket = io(API_URL, {
      transports: ['websocket', 'polling'],
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      console.log('🔌 Connected to notification server');
      // Join user's notification room
      socket.emit('join', user.id);
    });

    socket.on('notification', (notification) => {
      console.log('🔔 Received real-time notification:', notification);
      // Add to notifications list
      setNotifications((prev) => [notification, ...prev]);
      // Show toast notification
      import('sonner').then(({ toast }) => {
        toast.success('New Notification', {
          description: notification.message,
          duration: 5000,
        });
      }).catch(() => {
        // Fallback if sonner not available
        console.log('📬 New notification:', notification.message);
      });
    });

    socket.on('disconnect', () => {
      console.log('🔌 Disconnected from notification server');
    });

    // Cleanup on unmount
    return () => {
      socket.disconnect();
    };
  }, [token, user?.id, API_URL]);

  // Save to localStorage
  useEffect(() => {
    if (projects.length > 0) {
      localStorage.setItem('projects', JSON.stringify(projects));
      const roleToPersist = selectedRole || sessionStorage.getItem('selectedRole') || '';
      localStorage.setItem('projectsRole', roleToPersist);
    }
  }, [projects]);

  useEffect(() => {
    const fetchProjectsForRole = async () => {
      if (!token) return;
      const roleParam = selectedRole || sessionStorage.getItem('selectedRole');
      if (!roleParam) return;
      setProjects([]);
      try {
        const proj = await api(`/projects?role=${roleParam}`);
        if (Array.isArray(proj)) {
          setProjects(proj);
          localStorage.setItem('projects', JSON.stringify(proj));
          localStorage.setItem('projectsRole', roleParam);
        }
      } catch (error) {
        console.error('Failed to fetch projects for role', error);
      }
    };

    fetchProjectsForRole();
  }, [token, selectedRole]);

  useEffect(() => {
    if (tasks.length > 0) {
      localStorage.setItem('tasks', JSON.stringify(tasks));
    }
  }, [tasks]);

  useEffect(() => {
    localStorage.setItem('chats', JSON.stringify(chats));
  }, [chats]);

  const login = (userData) => {
    setUser(userData);
    localStorage.setItem('user', JSON.stringify(userData));
  };

  const loginWithToken = async ({ token: t, user: u }) => {
    if (t) {
      setToken(t);
      sessionStorage.setItem('token', t);
    }
    if (u) {
      setUser(u);
      localStorage.setItem('user', JSON.stringify(u));
    }
    // Mark hydration as complete since we just got fresh auth
    setHydrationAttempted(true);
    setIsHydrating(false);
    
    // Fetch projects immediately after login
    if (t) {
      try {
        const headers = {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${t}`,
        };
        const roleParam = sessionStorage.getItem('selectedRole');
        const res = await fetch(`${API_URL}/projects${roleParam ? `?role=${roleParam}` : ''}`, { headers });
        if (res.ok) {
          const proj = await res.json();
          if (Array.isArray(proj)) {
            setProjects(proj);
            localStorage.setItem('projects', JSON.stringify(proj));
          }
        }
      } catch (e) {
        console.error('Failed to fetch projects after login:', e);
      }
    }
  };

  const updateUser = (updates) => {
    const updated = { ...(user || {}), ...updates };
    setUser(updated);
    localStorage.setItem('user', JSON.stringify(updated));
  };

  const logout = () => {
    // Clear all user data
    setUser(null);
    setProjects([]);
    setTasks([]);
    setNotifications([]);
    setChats({});
    setUserPreferences({});
    
    // Clear storage
    localStorage.removeItem('user');
    localStorage.removeItem('projects');
    localStorage.removeItem('tasks');
    localStorage.removeItem('chats');
    setToken(null);
    sessionStorage.removeItem('token');
    updateSelectedRole(null);
    
    // Disconnect socket on logout
    if (socketRef.current) {
      socketRef.current.disconnect();
      socketRef.current = null;
    }
    
    // Clear activity timer
    if (activityTimerRef.current) {
      clearInterval(activityTimerRef.current);
      activityTimerRef.current = null;
    }
  };

  const addProject = async (project) => {
    if (token) {
      try {
        const payload = { 
          title: project.title, 
          description: project.description,
          ...(project.deadline && { deadline: project.deadline }) // Include deadline if provided
        };
        console.log('Creating project with payload:', payload);
        const created = await api('/projects', { method: 'POST', body: JSON.stringify(payload) });
        console.log('Project created successfully:', created);
        
        if (!created || !created.id) {
          throw new Error('Invalid response from server - project not created');
        }
        
        // Refresh projects from server to ensure we have the latest data
        try {
          const roleParam = selectedRole || sessionStorage.getItem('selectedRole');
          const refreshedProjects = await api(`/projects${roleParam ? `?role=${roleParam}` : ''}`);
          if (Array.isArray(refreshedProjects)) {
            setProjects(refreshedProjects);
            localStorage.setItem('projects', JSON.stringify(refreshedProjects));
          } else {
            // Fallback: add the created project to state
            setProjects(prev => {
              const updated = [...prev, created];
              localStorage.setItem('projects', JSON.stringify(updated));
              return updated;
            });
          }
        } catch (refreshError) {
          console.warn('Failed to refresh projects, using created project:', refreshError);
          // Fallback: add the created project to state
          setProjects(prev => {
            const updated = [...prev, created];
            localStorage.setItem('projects', JSON.stringify(updated));
            return updated;
          });
        }
        
        addNotification(`New project created: ${created.title}`);
        return created;
      } catch (error) {
        console.error('Failed to create project via API:', error);
        console.error('Error details:', {
          message: error.message,
          stack: error.stack
        });
        // Don't fall back to local state - let the error propagate so user knows
        throw error;
      }
    }

    const creator = user ? { id: user.id, name: user.name, email: user.email, avatar: user.avatar } : null;
    const members = project.members || [];
    const ensuredMembers = creator && !members.find(m => m.id === creator.id) ? [...members, creator] : members;
    const newProject = { ...project, members: ensuredMembers, ownerId: creator?.id, id: Date.now().toString(), createdAt: new Date() };
    setProjects(prev => [...prev, newProject]);
    addNotification(`New project created: ${project.title}`);
    return newProject;
  };

  const updateProject = (id, updates) => {
    setProjects(projects.map(p => p.id === id ? { ...p, ...updates } : p));
  };

  const addMemberToProject = async (projectId, member, role = 'member') => {
    const memberWithRole = { ...member, role };

    if (token && member?.email) {
      try {
        const updated = await api(`/projects/${projectId}/members`, { method: 'POST', body: JSON.stringify({ email: member.email, role }) });
        setProjects(prev => prev.map(p => p.id === projectId ? updated : p));
        addNotification(`${member.name || member.email} added to project as ${role}`);
        return updated;
      } catch (error) {
        console.error('Failed to add member via API', error);
        throw error;
      }
    }

    setProjects(prev => prev.map(p => p.id === projectId ? { ...p, members: [...(p.members || []), memberWithRole] } : p));
    addNotification(`${member.name || member.email} added to project as ${role}`);
    return null;
  };

  const removeMemberFromProject = (projectId, memberId) => {
    if (token) {
      api(`/projects/${projectId}/members/${memberId}`, { method: 'DELETE' })
        .then((updated) => {
          setProjects(projects.map(p => p.id === projectId ? updated : p));
          // Remove tasks assigned to this member from local state
          setTasks(tasks.filter(t => !(t.projectId === projectId && t.assignee && t.assignee.id === memberId)));
          // Reload tasks from backend to ensure sync
          loadTasks(projectId);
        })
        .catch(() => {
          // Fallback: update local state only
          setProjects(projects.map(p => p.id === projectId ? { ...p, members: (p.members || []).filter(m => m.id !== memberId) } : p));
          setTasks(tasks.filter(t => !(t.projectId === projectId && t.assignee && t.assignee.id === memberId)));
        });
    } else {
      setProjects(projects.map(p => p.id === projectId ? { ...p, members: (p.members || []).filter(m => m.id !== memberId) } : p));
      setTasks(tasks.filter(t => !(t.projectId === projectId && t.assignee && t.assignee.id === memberId)));
    }
  };

  const changeMemberRole = async (projectId, memberId, newRole) => {
    if (!token) return;
    try {
      await api(`/projects/${projectId}/members/${memberId}/role`, { method: 'PATCH', body: JSON.stringify({ role: newRole }) });
      const updated = await api(`/projects/${projectId}`);
      setProjects(projects.map(p => p.id === projectId ? updated : p));
      addNotification(`Member role updated to ${newRole}`);
    } catch (e) {
      console.error('Failed to change member role:', e);
      throw e;
    }
  };

  const deleteProject = async (projectId) => {
    if (!token) {
      setProjects(projects.filter(p => p.id !== projectId));
      setTasks(tasks.filter(t => t.projectId !== projectId));
      return;
    }
    try {
      await api(`/projects/${projectId}`, { method: 'DELETE' });
      setProjects(projects.filter(p => p.id !== projectId));
      setTasks(tasks.filter(t => t.projectId !== projectId));
      addNotification('Project deleted successfully');
    } catch (e) {
      console.error('Failed to delete project:', e);
      throw e;
    }
  };

  // Role-based access control helpers
  const getUserRoleInProject = (projectId) => {
    const project = projects.find(p => p.id === projectId);
    if (!project || !user) return null;
    const member = project.members?.find(m => m.id === user.id);
    return member?.role || null;
  };

  const canManageTasks = (projectId) => {
    const role = getUserRoleInProject(projectId);
    return role === 'owner' || role === 'admin';
  };

  const canManageMembers = (projectId) => {
    const role = getUserRoleInProject(projectId);
    return role === 'owner' || role === 'admin';
  };

  const canChangeRoles = (projectId) => {
    const role = getUserRoleInProject(projectId);
    return role === 'owner';
  };

  const canDeleteProject = (projectId) => {
    const role = getUserRoleInProject(projectId);
    return role === 'owner';
  };

  const isProjectOwner = (projectId) => {
    const role = getUserRoleInProject(projectId);
    return role === 'owner';
  };

  const canEditTask = (task) => {
    if (!task || !user) return false;
    const role = getUserRoleInProject(task.projectId);
    if (role === 'owner' || role === 'admin') return true;
    // Members can only edit their assigned tasks
    if (role === 'member') {
      return task.assignees?.some(a => a.id === user.id) || task.assignee?.id === user.id;
    }
    return false;
  };

  const canDeleteTask = (task) => {
    if (!task) return false;
    const role = getUserRoleInProject(task.projectId);
    return role === 'owner' || role === 'admin';
  };

  const addTask = async (task) => {
    const buildLocalTask = (idValue) => ({
      ...task,
      id: idValue || Date.now().toString(),
      createdAt: new Date(),
      comments: [],
      assignees: task.assignees || (task.assignee ? [task.assignee] : [])
    });

    if (token && task?.projectId) {
      try {
        const payload = {
          title: task.title,
          description: task.description,
          assigneeId: task.assignee?.id || undefined,
          priority: task.priority,
          status: task.status,
          dueDate: task.dueDate || undefined,
        };
        const res = await api(`/projects/${task.projectId}/tasks`, { method: 'POST', body: JSON.stringify(payload) });
        const newTask = buildLocalTask(res?.id);
        setTasks((prev) => [...prev, newTask]);
        addNotification(`New task created: ${task.title}`);
        await loadTasks(task.projectId);
        return newTask;
      } catch (error) {
        console.error('Failed to create task via API, applying local fallback', error);
        const fallbackTask = buildLocalTask();
        setTasks((prev) => [...prev, fallbackTask]);
        addNotification(`New task created: ${task.title}`);
        return fallbackTask;
      }
    }

    const newTask = buildLocalTask();
    setTasks((prev) => [...prev, newTask]);
    addNotification(`New task created: ${task.title}`);
    return newTask;
  };

  const updateTask = (id, updates) => {
    // Persist to backend when authenticated
    if (token) {
      const payload = { ...updates };
      
      // Handle single assignee (backward compatibility)
      if (Object.prototype.hasOwnProperty.call(updates, 'assignee')) {
        payload.assigneeId = updates.assignee?.id ?? null;
        delete payload.assignee;
      }
      
      // Handle multiple assignees
      if (Object.prototype.hasOwnProperty.call(updates, 'assignees')) {
        payload.assigneeIds = (updates.assignees || []).map(a => a.id);
        delete payload.assignees;
      }
      
      api(`/tasks/${id}`, { method: 'PATCH', body: JSON.stringify(payload) })
        .then(() => {
          setTasks(tasks.map(t => t.id === id ? { ...t, ...updates } : t));
        })
        .catch(() => {
          // optimistic already applied below if needed
          setTasks(tasks.map(t => t.id === id ? { ...t, ...updates } : t));
        });
    } else {
      setTasks(tasks.map(t => t.id === id ? { ...t, ...updates } : t));
    }
  };

  const deleteTask = (id) => {
    if (token) {
      api(`/tasks/${id}`, { method: 'DELETE' })
        .then(() => setTasks(tasks.filter(t => t.id !== id)))
        .catch(() => setTasks(tasks.filter(t => t.id !== id)));
    } else {
      setTasks(tasks.filter(t => t.id !== id));
    }
  };

  const loadTasks = async (projectId) => {
    if (!token || !projectId) return;
    try {
      const res = await api(`/projects/${projectId}/tasks`);
      const proj = projects.find(p => p.id === projectId);
      const members = proj?.members || [];
      const normalized = (res || []).map(t => {
        // Handle single assignee (backward compatibility)
        const assigneeId = t.assignee?._id || t.assignee;
        const assignee = assigneeId ? (members.find(m => m.id === String(assigneeId)) || { 
          id: String(assigneeId), 
          name: t.assignee?.name || 'Unknown',
          email: t.assignee?.email || '',
          avatar: t.assignee?.avatar || undefined
        }) : null;
        
        // Handle multiple assignees
        const assignees = (t.assignees || []).map(a => {
          const aId = a._id || a;
          return members.find(m => m.id === String(aId)) || {
            id: String(aId),
            name: a.name || 'Unknown',
            email: a.email || '',
            avatar: a.avatar || undefined
          };
        });
        
        return {
          id: String(t.id),
          projectId: String(projectId),
          title: t.title,
          description: t.description || '',
          status: t.status || 'todo',
          priority: t.priority || 'medium',
          dueDate: t.dueDate ? new Date(t.dueDate) : null,
          assignee,
          assignees: assignees.length > 0 ? assignees : (assignee ? [assignee] : []),
          attachments: t.attachments || [],
          comments: []
        };
      });
      // keep tasks of other projects, replace this project's tasks
      setTasks(prev => [...prev.filter(t => t.projectId !== projectId), ...normalized]);
    } catch (e) {
      // ignore load errors for now
    }
  };

  const refreshTask = async (taskId) => {
    if (!token || !taskId) return;
    try {
      const task = tasks.find(t => t.id === taskId);
      if (!task) return;
      
      // Reload all tasks for this project to get updated attachments
      await loadTasks(task.projectId);
    } catch (e) {
      console.error('Error refreshing task:', e);
    }
  };

  const loadComments = async (taskId) => {
    if (!token || !taskId) return;
    try {
      const res = await api(`/tasks/${taskId}/comments`);
      const normalized = (res || []).map(c => ({
        id: String(c.id),
        text: c.text,
        author: c.author || 'User',
        authorId: c.authorId || '',
        visibility: c.visibility || 'public',
        recipients: c.recipients || [],
        createdAt: c.createdAt ? new Date(c.createdAt) : new Date()
      }));
      setTasks(prev => prev.map(t => t.id === taskId ? { ...t, comments: normalized } : t));
    } catch (_e) {
    }
  };

  const addComment = (taskId, comment, options = {}) => {
    const commentedTask = tasks.find(t => t.id === taskId);
    if (token) {
      const payload = { text: comment, visibility: options.visibility === 'private' ? 'private' : 'public' };
      api(`/tasks/${taskId}/comments`, { method: 'POST', body: JSON.stringify(payload) })
        .then((res) => {
          const newComment = {
            id: res?.id || Date.now().toString(),
            text: comment,
            author: user?.name || 'Anonymous',
            authorId: user?.id || 'me',
            visibility: payload.visibility,
            recipients: [],
            createdAt: new Date()
          };
          setTasks(prev => prev.map(t => t.id === taskId ? { ...t, comments: [...(t.comments || []), newComment] } : t));
          if (commentedTask) {
            addNotification(`New comment on: ${commentedTask.title} — by ${newComment.author}`, { type: 'comment', projectId: commentedTask.projectId, taskId });
          } else {
            addNotification('New comment added');
          }
        })
        .catch(() => {
          // fallback local
          const newComment = {
            id: Date.now().toString(),
            text: comment,
            author: user?.name || 'Anonymous',
            authorId: user?.id || 'me',
            visibility: options.visibility === 'private' ? 'private' : 'public',
            recipients: [],
            createdAt: new Date()
          };
          setTasks(prev => prev.map(t => t.id === taskId ? { ...t, comments: [...(t.comments || []), newComment] } : t));
        });
    } else {
      const newComment = {
        id: Date.now().toString(),
        text: comment,
        author: user?.name || 'Anonymous',
        authorId: user?.id || 'me',
        visibility: options.visibility === 'private' ? 'private' : 'public',
        recipients: [],
        createdAt: new Date()
      };
      setTasks(prev => prev.map(t => t.id === taskId ? { ...t, comments: [...(t.comments || []), newComment] } : t));
    }
  };

  const addNotification = (message, meta = {}) => {
    if (token) {
      api('/notifications', { method: 'POST', body: JSON.stringify({ message, type: meta.type || 'info', meta }) })
        .then((res) => {
          const n = {
            id: String(res.id),
            message: res.message,
            createdAt: res.createdAt ? new Date(res.createdAt) : new Date(),
            read: !!res.read,
            type: res.type || 'info',
            ...(res.meta || {}),
          };
          setNotifications((prev) => [n, ...prev]);
        })
        .catch(() => {
          const n = { id: Date.now().toString(), message, createdAt: new Date(), read: false, ...meta };
          setNotifications((prev) => [n, ...prev]);
        });
    } else {
      const n = { id: Date.now().toString(), message, createdAt: new Date(), read: false, ...meta };
      setNotifications((prev) => [n, ...prev]);
    }
  };

  const markNotificationAsRead = (id) => {
    setNotifications((prev) => prev.map(n => n.id === id ? { ...n, read: true } : n));
    if (token) {
      api(`/notifications/${id}/read`, { method: 'PATCH' }).catch(() => {});
    }
  };

  const loadChats = async (projectId) => {
    if (!token || !projectId) return;
    try {
      const res = await api(`/projects/${projectId}/chat`);
      const normalized = (res || []).map((m) => ({
        id: String(m.id),
        senderId: m.senderId || '',
        senderName: m.senderName || 'User',
        text: m.text,
        createdAt: m.createdAt ? new Date(m.createdAt) : new Date(),
      }));
      setChats((prev) => ({ ...prev, [projectId]: normalized }));
    } catch (_e) {
      // ignore
    }
  };

  const addChatMessage = (projectId, { senderId, senderName, text }) => {
    const newMsg = { id: Date.now().toString(), senderId, senderName, text, createdAt: new Date() };
    setChats(prev => ({ ...prev, [projectId]: [ ...(prev[projectId] || []), newMsg ] }));
  };

  const sendChatMessage = async (projectId, { senderId, senderName, text }) => {
    if (token) {
      try {
        const res = await api(`/projects/${projectId}/chat`, { method: 'POST', body: JSON.stringify({ text }) });
        const saved = {
          id: String(res.id),
          senderId: res.senderId || senderId,
          senderName: res.senderName || senderName,
          text: res.text,
          createdAt: res.createdAt ? new Date(res.createdAt) : new Date(),
        };
        setChats(prev => ({ ...prev, [projectId]: [ ...(prev[projectId] || []), saved ] }));
        return saved;
      } catch (_e) {
        // fallback local
        addChatMessage(projectId, { senderId, senderName, text });
        return null;
      }
    } else {
      addChatMessage(projectId, { senderId, senderName, text });
      return null;
    }
  };

  // User preferences management
  const loadUserPreferences = async () => {
    if (!token) return;
    try {
      const prefs = await api('/user/preferences');
      setUserPreferences(prefs);
      return prefs;
    } catch (e) {
      console.error('Failed to load preferences:', e);
    }
  };

  const updateUserPreferences = async (preferences) => {
    if (!token) return;
    try {
      const updated = await api('/user/preferences', {
        method: 'PATCH',
        body: JSON.stringify(preferences)
      });
      setUserPreferences(updated);
      return updated;
    } catch (e) {
      console.error('Failed to update preferences:', e);
    }
  };

  // Track user activity
  const updateActivity = async () => {
    if (!token) return;
    try {
      await api('/user/activity', { method: 'POST' });
    } catch (e) {
      // Silent fail - activity tracking is not critical
    }
  };

  // Fetch project deadlines for calendar view
  const fetchProjectDeadlines = async () => {
    if (!token) return [];
    try {
      const deadlines = await api('/projects/deadlines');
      return deadlines || [];
    } catch (e) {
      console.error('Failed to fetch project deadlines:', e);
      return [];
    }
  };

  // Periodic activity tracking (every 5 minutes)
  useEffect(() => {
    if (!token) {
      if (activityTimerRef.current) {
        clearInterval(activityTimerRef.current);
        activityTimerRef.current = null;
      }
      return;
    }

    // Update activity immediately
    updateActivity();

    // Then update every 5 minutes
    activityTimerRef.current = setInterval(() => {
      updateActivity();
    }, 5 * 60 * 1000);

    return () => {
      if (activityTimerRef.current) {
        clearInterval(activityTimerRef.current);
      }
    };
  }, [token]);

  // Load user preferences on login
  useEffect(() => {
    if (token && user) {
      loadUserPreferences();
    }
  }, [token, user]);

  const updateSelectedRole = (role) => {
    if (role) {
      sessionStorage.setItem('selectedRole', role);
    } else {
      sessionStorage.removeItem('selectedRole');
    }
    setSelectedRoleState(role);
  };

  const value = {
  user,
  token,
  setToken,
  isHydrating,
  projects,
  tasks,
  notifications,
  userPreferences,
  selectedRole,
  setSelectedRole: updateSelectedRole,
  login,
  loginWithToken,
  signupBackend,
  loginBackend,
  updateUser,
  logout,
  loadTasks,
  refreshTask,
  loadComments,
  addProject,
  updateProject,
  deleteProject,
  addMemberToProject,
  removeMemberFromProject,
  changeMemberRole,
  addTask,
  updateTask,
  deleteTask,
  addComment,
  addNotification,
  markNotificationAsRead,
  chats,
  addChatMessage,
  loadChats,
  sendChatMessage,
  loadUserPreferences,
  updateUserPreferences,
  updateActivity,
  fetchProjectDeadlines,
  // RBAC helpers
  getUserRoleInProject,
  canManageTasks,
  canManageMembers,
  canChangeRoles,
  canDeleteProject,
  isProjectOwner,
  canEditTask,
  canDeleteTask
};


  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};
