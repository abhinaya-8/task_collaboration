import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import Navbar from '@/components/Navbar';
import TaskCard from '@/components/TaskCard';
import TaskModal from '@/components/TaskModal';
import CreateTaskModal from '@/components/CreateTaskModal';
import AddMemberModal from '@/components/AddMemberModal';
import ProjectMembersPanel from '@/components/ProjectMembersPanel';
import { useApp } from '@/context/AppContext';
import { Button } from '@/components/ui/button';
import { Plus, ArrowLeft, Filter, Users, Crown, Shield } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import ProjectChatPanel from '@/components/ProjectChatPanel';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';

export default function ProjectBoard() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { projects, tasks, updateTask, deleteProject, user, token, loadTasks, getUserRoleInProject, canManageTasks, canManageMembers, canDeleteProject } = useApp();
  const [project, setProject] = useState(null);
  const [isCreateTaskModalOpen, setIsCreateTaskModalOpen] = useState(false);
  const [isAddMemberModalOpen, setIsAddMemberModalOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState(null);
  const [scrollCommentsOnOpen, setScrollCommentsOnOpen] = useState(false);
  const [filterPriority, setFilterPriority] = useState('all');
  const [showMembersPanel, setShowMembersPanel] = useState(false);

  useEffect(() => {
    const currentProject = projects.find(p => p.id === id);
    setProject(currentProject);
  }, [id, projects]);

  // Load tasks from backend when authenticated, only once per project open
  const loadedProjectRef = useRef(null);
  useEffect(() => {
    if (!token) return;
    if (id && loadedProjectRef.current !== id) {
      loadedProjectRef.current = id;
      loadTasks(id);
    }
  }, [id, token, loadTasks]);

  // Open a task when coming from a notification
  useEffect(() => {
    const openTaskId = location.state && location.state.openTaskId;
    if (openTaskId) {
      const taskToOpen = tasks.find(t => t.id === openTaskId && t.projectId === id);
      if (taskToOpen) {
        setSelectedTask(taskToOpen);
        setScrollCommentsOnOpen(true);
      }
      // Clear the state to prevent reopening on page refresh/back
      navigate(location.pathname, { replace: true });
    }
  }, [location.state, tasks, id]);

  const projectTasks = tasks.filter(task => task.projectId === id);

  const getFilteredTasks = (status) => {
    let filtered = projectTasks.filter(task => task.status === status);
    if (filterPriority !== 'all') {
      filtered = filtered.filter(task => task.priority === filterPriority);
    }
    return filtered;
  };

  const todoTasks = getFilteredTasks('todo');
  const inProgressTasks = getFilteredTasks('in-progress');
  const doneTasks = getFilteredTasks('done');

  const onDragEnd = (result) => {
    const { destination, source, draggableId } = result;

    if (!destination) return;
    if (destination.droppableId === source.droppableId && destination.index === source.index) return;

    const newStatus = destination.droppableId;
    // Only admins and owners can change task status via drag-and-drop
    if (!canManageTasks(id)) return;
    updateTask(draggableId, { status: newStatus });
  };

  if (!project) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-xl text-gray-600">Loading project...</p>
      </div>
    );
  }

  const ownerMember = project.members?.find((member) => member.role === 'owner');
  const adminMembers = (project.members || []).filter((member) => member.role === 'admin');
  const isOwner = ownerMember ? ownerMember.id === user?.id : getUserRoleInProject(id) === 'owner';

  return (
    <div className="min-h-screen" style={{ background: 'linear-gradient(135deg, #f0f4ff 0%, #fff5f7 100%)' }}>
      <Navbar />
      <div className="container mx-auto px-4 py-8 grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-6 items-start">
        {/* Left: Project area */}
        <div>
        {/* Header */}
        <div className="mb-8 fade-in">
          <Button 
            variant="ghost" 
            onClick={() => navigate('/')} 
            className="mb-4 text-purple-600 hover:text-purple-800 hover:bg-purple-50"
            data-testid="back-to-dashboard-button"
          >
            <ArrowLeft className="w-5 h-5 mr-2" />
            Back to Dashboard
          </Button>
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <h1 className="text-3xl md:text-4xl font-bold mb-2 bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent" data-testid="project-title">
                {project.title}
              </h1>
              <p className="text-gray-600" data-testid="project-description">{project.description}</p>
              {(ownerMember || adminMembers.length > 0) && (
                <div className="mt-4 flex flex-col gap-3 text-sm text-gray-600">
                  {ownerMember && (
                    <div className="flex items-center gap-3">
                      <div className="flex items-center gap-2 font-medium text-purple-700">
                        <Crown className="w-4 h-4" /> Owner
                      </div>
                      <div className="flex items-center gap-2">
                        <Avatar className="w-8 h-8 border border-purple-200">
                          <AvatarImage src={ownerMember.avatar} alt={ownerMember.name} />
                          <AvatarFallback className="bg-gradient-to-br from-purple-400 to-pink-400 text-white text-xs">
                            {ownerMember.name?.charAt(0) || '?' }
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-medium text-sm leading-5">{ownerMember.name}</p>
                          <p className="text-xs text-gray-400 leading-4">{ownerMember.email}</p>
                        </div>
                      </div>
                    </div>
                  )}
                  {adminMembers.length > 0 && (
                    <div>
                      <div className="flex items-center gap-2 font-medium text-blue-700">
                        <Shield className="w-4 h-4" /> Admin{adminMembers.length > 1 ? 's' : ''}
                      </div>
                      <div className="mt-2 flex flex-col gap-2">
                        {adminMembers.map((admin) => (
                          <div key={admin.id} className="flex items-center gap-2">
                            <Avatar className="w-8 h-8 border border-blue-200">
                              <AvatarImage src={admin.avatar} alt={admin.name} />
                              <AvatarFallback className="bg-gradient-to-br from-blue-400 to-cyan-400 text-white text-xs">
                                {admin.name?.charAt(0) || '?'}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <p className="font-medium text-sm leading-5">{admin.name}</p>
                              <p className="text-xs text-gray-400 leading-4">{admin.email}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
            <div className="flex flex-wrap gap-3">
              <select
                value={filterPriority}
                onChange={(e) => setFilterPriority(e.target.value)}
                className="px-4 py-2 border border-purple-200 rounded-lg bg-white focus:outline-none focus:border-purple-400"
                data-testid="filter-priority-select"
              >
                <option value="all">All Priorities</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
              <Button
                variant="outline"
                onClick={() => setShowMembersPanel(!showMembersPanel)}
                className="border-purple-200"
                data-testid="toggle-members-panel-button"
              >
                <Users className="w-5 h-5 mr-2" />
                {showMembersPanel ? 'Hide Members' : 'Show Members'}
              </Button>
              {canManageMembers(id) && (
                <Button 
                  onClick={() => setIsAddMemberModalOpen(true)}
                  className="bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600"
                  data-testid="invite-member-button"
                >
                  <Users className="w-5 h-5 mr-2" />
                  Add Members
                </Button>
              )}
              {canManageTasks(id) && (
                <Button 
                  onClick={() => setIsCreateTaskModalOpen(true)}
                  className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
                  data-testid="create-task-button"
                >
                  <Plus className="w-5 h-5 mr-2" />
                  Add Task
                </Button>
              )}
              {(isOwner || canDeleteProject(project.id)) && (
                <Button
                  variant="outline"
                  onClick={() => {
                    if (window.confirm(`Are you sure you want to delete the project "${project.title}"? This will remove all associated tasks.`)) {
                      deleteProject(project.id)
                        .then(() => {
                          navigate('/');
                        })
                        .catch(() => {
                          // deleteProject already surfaces errors via toast/logging
                        });
                    }
                  }}
                  className="border-red-200 text-red-600 hover:text-red-700 hover:bg-red-50"
                >
                  Delete Project
                </Button>
              )}
            </div>
          </div>
        </div>

        {/* Members Panel */}
        {showMembersPanel && (
          <div className="mb-8">
            <ProjectMembersPanel 
              project={project}
              onAddMember={() => setIsAddMemberModalOpen(true)}
            />
          </div>
        )}

        {/* Kanban Board */}
        <DragDropContext onDragEnd={onDragEnd}>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6" data-testid="kanban-board">
            {/* To Do Column */}
            <Droppable droppableId="todo">
              {(provided, snapshot) => (
                <div
                  ref={provided.innerRef}
                  {...provided.droppableProps}
                  className={`p-4 rounded-xl glass ${snapshot.isDraggingOver ? 'bg-blue-50 border-2 border-blue-300' : ''}`}
                  data-testid="todo-column"
                >
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-semibold text-lg flex items-center gap-2">
                      <span className="w-3 h-3 rounded-full bg-blue-500"></span>
                      To Do
                      <span className="text-sm text-gray-500" data-testid="todo-count">({todoTasks.length})</span>
                    </h3>
                  </div>
                  <div className="space-y-3">
                    {todoTasks.map((task, index) => (
                      <Draggable key={task.id} draggableId={task.id} index={index}>
                        {(provided, snapshot) => (
                          <div
                            ref={provided.innerRef}
                            {...provided.draggableProps}
                            {...provided.dragHandleProps}
                            style={provided.draggableProps.style}
                            onClick={() => setSelectedTask(task)}
                          >
                            <TaskCard task={task} isDragging={snapshot.isDragging} />
                          </div>
                        )}
                      </Draggable>
                    ))}
                    {provided.placeholder}
                    {todoTasks.length === 0 && (
                      <p className="text-center text-gray-400 py-8" data-testid="todo-empty">No tasks</p>
                    )}
                  </div>
                </div>
              )}
            </Droppable>

            {/* In Progress Column */}
            <Droppable droppableId="in-progress">
              {(provided, snapshot) => (
                <div
                  ref={provided.innerRef}
                  {...provided.droppableProps}
                  className={`p-4 rounded-xl glass ${snapshot.isDraggingOver ? 'bg-orange-50 border-2 border-orange-300' : ''}`}
                  data-testid="in-progress-column"
                >
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-semibold text-lg flex items-center gap-2">
                      <span className="w-3 h-3 rounded-full bg-orange-500"></span>
                      In Progress
                      <span className="text-sm text-gray-500" data-testid="in-progress-count">({inProgressTasks.length})</span>
                    </h3>
                  </div>
                  <div className="space-y-3">
                    {inProgressTasks.map((task, index) => (
                      <Draggable key={task.id} draggableId={task.id} index={index}>
                        {(provided, snapshot) => (
                          <div
                            ref={provided.innerRef}
                            {...provided.draggableProps}
                            {...provided.dragHandleProps}
                            style={provided.draggableProps.style}
                            onClick={() => setSelectedTask(task)}
                          >
                            <TaskCard task={task} isDragging={snapshot.isDragging} />
                          </div>
                        )}
                      </Draggable>
                    ))}
                    {provided.placeholder}
                    {inProgressTasks.length === 0 && (
                      <p className="text-center text-gray-400 py-8" data-testid="in-progress-empty">No tasks</p>
                    )}
                  </div>
                </div>
              )}
            </Droppable>

            {/* Done Column */}
            <Droppable droppableId="done">
              {(provided, snapshot) => (
                <div
                  ref={provided.innerRef}
                  {...provided.droppableProps}
                  className={`p-4 rounded-xl glass ${snapshot.isDraggingOver ? 'bg-green-50 border-2 border-green-300' : ''}`}
                  data-testid="done-column"
                >
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-semibold text-lg flex items-center gap-2">
                      <span className="w-3 h-3 rounded-full bg-green-500"></span>
                      Done
                      <span className="text-sm text-gray-500" data-testid="done-count">({doneTasks.length})</span>
                    </h3>
                  </div>
                  <div className="space-y-3">
                    {doneTasks.map((task, index) => (
                      <Draggable key={task.id} draggableId={task.id} index={index}>
                        {(provided, snapshot) => (
                          <div
                            ref={provided.innerRef}
                            {...provided.draggableProps}
                            {...provided.dragHandleProps}
                            style={provided.draggableProps.style}
                            onClick={() => setSelectedTask(task)}
                          >
                            <TaskCard task={task} isDragging={snapshot.isDragging} />
                          </div>
                        )}
                      </Draggable>
                    ))}
                    {provided.placeholder}
                    {doneTasks.length === 0 && (
                      <p className="text-center text-gray-400 py-8" data-testid="done-empty">No tasks</p>
                    )}
                  </div>
                </div>
              )}
            </Droppable>
          </div>
        </DragDropContext>
      </div>

      {/* Right: Chat panel */}
      <div className="sticky top-20 h-[calc(100vh-6rem)] hidden lg:block">
        <ProjectChatPanel projectId={id} />
      </div>
      </div>

      <CreateTaskModal 
        isOpen={isCreateTaskModalOpen} 
        onClose={() => setIsCreateTaskModalOpen(false)}
        projectId={id}
      />

      <AddMemberModal 
        isOpen={isAddMemberModalOpen}
        onClose={() => setIsAddMemberModalOpen(false)}
        projectId={id}
      />

      {selectedTask && (
        <TaskModal 
          task={selectedTask} 
          scrollToComments={scrollCommentsOnOpen}
          onClose={() => { setSelectedTask(null); setScrollCommentsOnOpen(false); }} 
        />
      )}
    </div>
  );
}
