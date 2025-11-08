import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { useApp } from '@/context/AppContext';
import { MoreVertical, Trash2, Users, CheckSquare } from 'lucide-react';
import { toast } from 'sonner';

export default function ProjectCard({ project }) {
  const navigate = useNavigate();
  const { deleteProject, tasks, canDeleteProject } = useApp();

  const projectTasks = tasks.filter(t => t.projectId === project.id);
  const completedTasks = projectTasks.filter(t => t.status === 'done').length;
  const totalTasks = projectTasks.length;
  
  // Filter out creator from members display
  const allMembers = project.members || [];
  const displayMembers = allMembers.filter(member => member.id !== project.ownerId);

  const handleDelete = (e) => {
    e.stopPropagation();
    if (window.confirm(`Are you sure you want to delete "${project.title}"?`)) {
      deleteProject(project.id);
      toast.success('Project deleted successfully');
    }
  };

  const colors = [
    'from-purple-400 to-pink-400',
    'from-blue-400 to-cyan-400',
    'from-green-400 to-teal-400',
    'from-orange-400 to-red-400',
    'from-yellow-400 to-orange-400',
  ];
  const colorIndex = parseInt(project.id) % colors.length;

  return (
    <Card 
      className="card-hover cursor-pointer glass border-0 shadow-lg group overflow-hidden"
      onClick={() => navigate(`/project/${project.id}`)}
      data-testid="project-card"
    >
      {/* Gradient Header */}
      <div className={`h-3 bg-gradient-to-r ${colors[colorIndex]}`}></div>
      
      <CardHeader className="pb-3">
        <div className="flex justify-between items-start">
          <CardTitle className="text-xl font-bold text-gray-800" data-testid="project-card-title">
            {project.title}
          </CardTitle>
          {canDeleteProject(project.id) && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                <Button variant="ghost" size="icon" className="opacity-0 group-hover:opacity-100 transition-opacity" data-testid="project-menu-trigger">
                  <MoreVertical className="w-4 h-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={handleDelete} className="text-red-600" data-testid="delete-project-item">
                  <Trash2 className="w-4 h-4 mr-2" />
                  Delete Project
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        <p className="text-gray-600 line-clamp-2" data-testid="project-card-description">
          {project.description || 'No description provided'}
        </p>

        {/* Stats */}
        <div className="flex items-center gap-4 text-sm">
          <div className="flex items-center gap-2">
            <CheckSquare className="w-4 h-4 text-purple-500" />
            <span className="text-gray-600" data-testid="project-tasks-count">
              {completedTasks}/{totalTasks} tasks
            </span>
          </div>
          {displayMembers.length > 0 && (
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-pink-500" />
              <span className="text-gray-600">{displayMembers.length} members</span>
            </div>
          )}
        </div>

        {/* Progress Bar */}
        {totalTasks > 0 && (
          <div className="space-y-1">
            <div className="flex justify-between text-xs text-gray-500">
              <span>Progress</span>
              <span data-testid="project-progress-percentage">{Math.round((completedTasks / totalTasks) * 100)}%</span>
            </div>
            <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
              <div 
                className={`h-full bg-gradient-to-r ${colors[colorIndex]} transition-all duration-500`}
                style={{ width: `${(completedTasks / totalTasks) * 100}%` }}
              ></div>
            </div>
          </div>
        )}

        {/* Members Avatars (excluding creator) */}
        {displayMembers.length > 0 && (
          <div className="flex -space-x-2">
            {displayMembers.slice(0, 4).map((member, index) => (
              <Avatar key={index} className="w-8 h-8 border-2 border-white">
                <AvatarImage src={member.avatar} alt={member.name} />
                <AvatarFallback className="bg-gradient-to-br from-purple-400 to-pink-400 text-white text-xs">
                  {member.name?.charAt(0)}
                </AvatarFallback>
              </Avatar>
            ))}
            {displayMembers.length > 4 && (
              <div className="w-8 h-8 rounded-full bg-gray-200 border-2 border-white flex items-center justify-center text-xs font-medium">
                +{displayMembers.length - 4}
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
