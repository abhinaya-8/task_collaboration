import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '@/components/Navbar';
import ProjectCard from '@/components/ProjectCard';
import CreateProjectModal from '@/components/CreateProjectModal';
import { useApp } from '@/context/AppContext';
import { Button } from '@/components/ui/button';
import { Plus, Search, FolderKanban } from 'lucide-react';
import { Input } from '@/components/ui/input';

export default function Dashboard() {
  const { projects, selectedRole, user } = useApp();
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const navigate = useNavigate();

  const visibleProjects = useMemo(() => {
    return projects.filter((project) => {
      const membership = project.members?.find((member) => member.id === user?.id);
      if (!selectedRole || !membership) return selectedRole ? false : true;

      switch (selectedRole) {
        case 'owner':
          return membership.role === 'owner';
        case 'admin':
          return membership.role === 'admin';
        case 'member':
          return membership.role === 'member';
        default:
          return true;
      }
    });
  }, [projects, selectedRole, user?.id]);

  const filteredProjects = visibleProjects.filter(project => 
    project.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    project.description?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const isOwnerRole = selectedRole === 'owner';

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-purple-50/30 to-pink-50/30 dark:from-slate-950 dark:via-purple-950/30 dark:to-pink-950/30">
      <Navbar />
      <div className="container mx-auto px-4 py-8">
        {/* Hero Section */}
        <div className="mb-8 fade-in">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
            <div>
              <h1 className="text-4xl md:text-5xl font-bold mb-2 bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
                Your Projects
              </h1>
              <p className="text-gray-600 dark:text-gray-400 text-base md:text-lg font-medium">
                {isOwnerRole ? 'Manage all your team projects in one place' : 'Projects where you collaborate with your team'}
              </p>
            </div>
            {isOwnerRole && (
              <Button 
                onClick={() => setIsCreateModalOpen(true)}
                className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white px-6 py-6 text-base shadow-lg hover:shadow-xl hover:shadow-purple-500/30 transition-all duration-300"
                data-testid="create-project-button"
              >
                <Plus className="w-5 h-5 mr-2" />
                New Project
              </Button>
            )}
          </div>

          {/* Search Bar */}
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 dark:text-gray-500 w-5 h-5" />
            <Input
              type="text"
              placeholder="Search projects..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 h-12 bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm border-purple-200 dark:border-purple-800 focus:border-purple-400 dark:focus:border-purple-600 shadow-sm hover:shadow-md transition-shadow"
              data-testid="search-projects-input"
            />
          </div>
        </div>

        {/* Projects Grid */}
        {filteredProjects.length === 0 ? (
          <div className="text-center py-20 fade-in" data-testid="no-projects-message">
            <div className="inline-flex items-center justify-center w-24 h-24 rounded-full bg-gradient-to-br from-purple-100 to-pink-100 dark:from-purple-900/30 dark:to-pink-900/30 mb-6 shadow-lg">
              <FolderKanban className="w-12 h-12 text-purple-500 dark:text-purple-400" />
            </div>
            <h2 className="text-2xl font-semibold text-gray-800 dark:text-gray-200 mb-2">
              {searchQuery ? 'No projects found' : 'No projects yet'}
            </h2>
            <p className="text-gray-600 dark:text-gray-400 mb-6 font-medium">
              {searchQuery
                ? 'Try a different search term'
                : isOwnerRole
                ? 'Create your first project to get started'
                : 'No projects available for this role yet'}
            </p>
            {!searchQuery && isOwnerRole && (
              <Button 
                onClick={() => setIsCreateModalOpen(true)}
                className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 shadow-lg hover:shadow-xl hover:shadow-purple-500/30 transition-all duration-300"
                data-testid="empty-create-project-button"
              >
                <Plus className="w-5 h-5 mr-2" />
                Create Your First Project
              </Button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" data-testid="projects-grid">
            {filteredProjects.map((project, index) => (
              <div 
                key={project.id} 
                className="slide-in"
                style={{ animationDelay: `${index * 0.1}s` }}
              >
                <ProjectCard project={project} />
              </div>
            ))}
          </div>
        )}
      </div>

      {isOwnerRole && (
        <CreateProjectModal 
          isOpen={isCreateModalOpen} 
          onClose={() => setIsCreateModalOpen(false)} 
        />
      )}
    </div>
  );
}
