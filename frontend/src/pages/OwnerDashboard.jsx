import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '@/components/Navbar';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import AddMemberModal from '@/components/AddMemberModal';
import CreateTaskModal from '@/components/CreateTaskModal';
import CreateProjectModal from '@/components/CreateProjectModal';
import CalendarModal from '@/components/CalendarModal';
import { useApp } from '@/context/AppContext';
import { Users, FolderKanban, CheckCircle, Plus, BarChart2, Calendar as CalendarIcon } from 'lucide-react';

const metricCardClasses = 'glass border border-purple-100 shadow-lg rounded-2xl p-5 hover:shadow-xl transition-all';

export default function OwnerDashboard() {
  const { projects, tasks, loadTasks, user } = useApp();
  const navigate = useNavigate();
  const [selectedProjectId, setSelectedProjectId] = useState(projects[0]?.id || null);
  const [showAddMember, setShowAddMember] = useState(false);
  const [showCreateTask, setShowCreateTask] = useState(false);
  const [showCreateProject, setShowCreateProject] = useState(false);
  const [showCalendar, setShowCalendar] = useState(false);
  const loadedProjectsRef = useRef(new Set());

  useEffect(() => {
    projects.forEach((project) => {
      if (!loadedProjectsRef.current.has(project.id)) {
        loadTasks(project.id);
        loadedProjectsRef.current.add(project.id);
      }
    });
  }, [projects, loadTasks]);

  useEffect(() => {
    if (!selectedProjectId && projects.length > 0) {
      setSelectedProjectId(projects[0].id);
    }
  }, [projects, selectedProjectId]);

  const projectSummaries = useMemo(() => {
    return projects.map((project) => {
      const projectTasks = tasks.filter((task) => task.projectId === project.id);
      const completed = projectTasks.filter((task) => task.status === 'done').length;
      const inProgress = projectTasks.filter((task) => task.status === 'in-progress').length;
      const total = projectTasks.length;
      const progress = total > 0 ? Math.round((completed / total) * 100) : 0;
      return {
        project,
        total,
        completed,
        inProgress,
        progress,
      };
    });
  }, [projects, tasks]);

  const totalProjects = projects.length;
  const totalMembers = projects.reduce((sum, project) => sum + (project.members?.length || 0), 0);
  const totalTasks = tasks.length;
  const totalCompletedTasks = tasks.filter((task) => task.status === 'done').length;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-purple-50/30 to-pink-50/30">
      <Navbar />
      <div className="container mx-auto px-4 py-8">
        <div className="space-y-6">
          <header className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <h1 className="text-3xl md:text-4xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
                Welcome back, {user?.name?.split(' ')[0] || 'Owner'}
              </h1>
              <p className="text-gray-600 mt-1">Lead your organisation, monitor progress, and empower your team.</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button
                onClick={() => setShowCreateProject(true)}
                className="bg-gradient-to-r from-purple-500 to-pink-500"
              >
                <Plus className="w-4 h-4 mr-2" /> New Project
              </Button>
              <Button
                onClick={() => setShowCalendar(true)}
                variant="outline"
                className="border-purple-300 text-purple-600 hover:bg-purple-50"
                title="View project deadlines"
              >
                <CalendarIcon className="w-4 h-4 mr-2" /> Calendar
              </Button>
              {projects.length > 0 && (
                <>
                  <Button
                    onClick={() => {
                      setSelectedProjectId(projects[0].id);
                      setShowAddMember(true);
                    }}
                    variant="outline"
                    className="border-purple-300 text-purple-600"
                  >
                    <Users className="w-4 h-4 mr-2" /> Invite Member
                  </Button>
                </>
              )}
            </div>
          </header>

          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Card className={metricCardClasses}>
              <CardContent className="p-0 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500">Active Projects</p>
                    <p className="text-3xl font-bold">{totalProjects}</p>
                  </div>
                  <FolderKanban className="w-10 h-10 text-purple-500" />
                </div>
                <p className="text-xs text-gray-500">Across all teams</p>
              </CardContent>
            </Card>
            <Card className={metricCardClasses}>
              <CardContent className="p-0 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500">Team Members</p>
                    <p className="text-3xl font-bold">{totalMembers}</p>
                  </div>
                  <Users className="w-10 h-10 text-purple-500" />
                </div>
                <p className="text-xs text-gray-500">Collaborators across projects</p>
              </CardContent>
            </Card>
            <Card className={metricCardClasses}>
              <CardContent className="p-0 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500">Total Tasks</p>
                    <p className="text-3xl font-bold">{totalTasks}</p>
                  </div>
                  <BarChart2 className="w-10 h-10 text-purple-500" />
                </div>
                <p className="text-xs text-gray-500">Overview of team workload</p>
              </CardContent>
            </Card>
            <Card className={metricCardClasses}>
              <CardContent className="p-0 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500">Completed</p>
                    <p className="text-3xl font-bold">{totalCompletedTasks}</p>
                  </div>
                  <CheckCircle className="w-10 h-10 text-purple-500" />
                </div>
                <p className="text-xs text-gray-500">Tasks marked as done</p>
              </CardContent>
            </Card>
          </section>

          <section className="glass border border-purple-100 rounded-3xl p-6 space-y-6">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
              <div>
                <h2 className="text-2xl font-semibold">Portfolio Overview</h2>
                <p className="text-sm text-gray-500">Inspect progress, members, and quick actions per project.</p>
              </div>
              {projects.length > 0 && (
                <select
                  value={selectedProjectId || ''}
                  onChange={(event) => setSelectedProjectId(event.target.value)}
                  className="px-4 py-2 border border-purple-200 rounded-xl bg-white text-sm"
                >
                  {projects.map((project) => (
                    <option key={project.id} value={project.id}>
                      {project.title}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="grid gap-4">
              {projectSummaries.length === 0 ? (
                <div className="border border-dashed border-purple-200 rounded-2xl p-10 text-center text-gray-500">
                  Create your first project to unlock the owner workspace.
                </div>
              ) : (
                projectSummaries.map(({ project, total, completed, inProgress, progress }) => (
                  <Card key={project.id} className="border border-purple-100 rounded-2xl p-5 shadow-sm hover:shadow-md transition">
                    <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                      <div>
                        <h3 className="text-xl font-semibold">{project.title}</h3>
                        <p className="text-sm text-gray-500 max-w-2xl">{project.description || 'No description provided.'}</p>
                        <div className="flex flex-wrap gap-4 mt-4 text-xs text-gray-500">
                          <span className="px-3 py-1 bg-purple-50 text-purple-600 rounded-full">Members: {project.members?.length || 0}</span>
                          <span className="px-3 py-1 bg-pink-50 text-pink-600 rounded-full">Tasks: {total}</span>
                          <span className="px-3 py-1 bg-emerald-50 text-emerald-600 rounded-full">Completed: {completed}</span>
                          <span className="px-3 py-1 bg-amber-50 text-amber-600 rounded-full">In Progress: {inProgress}</span>
                          <span className="px-3 py-1 bg-slate-100 text-slate-600 rounded-full">Progress: {progress}%</span>
                        </div>
                      </div>
                      <div className="flex flex-col gap-3 min-w-[220px]">
                        <Button
                          variant="outline"
                          className="border-purple-200"
                          onClick={() => {
                            setSelectedProjectId(project.id);
                            setShowAddMember(true);
                          }}
                        >
                          <Users className="w-4 h-4 mr-2" /> Add Member
                        </Button>
                        <Button
                          variant="outline"
                          className="border-purple-200"
                          onClick={() => {
                            setSelectedProjectId(project.id);
                            setShowCreateTask(true);
                          }}
                        >
                          <Plus className="w-4 h-4 mr-2" /> Assign Task
                        </Button>
                        <Button
                          className="bg-gradient-to-r from-purple-500 to-pink-500"
                          onClick={() => navigate(`/project/${project.id}`)}
                        >
                          View Project Board
                        </Button>
                      </div>
                    </div>
                  </Card>
                ))
              )}
            </div>
          </section>
        </div>
      </div>

      <AddMemberModal
        projectId={selectedProjectId}
        isOpen={showAddMember}
        onClose={() => setShowAddMember(false)}
      />
      <CreateTaskModal
        projectId={selectedProjectId}
        isOpen={showCreateTask}
        onClose={() => setShowCreateTask(false)}
      />
      <CreateProjectModal
        isOpen={showCreateProject}
        onClose={() => setShowCreateProject(false)}
      />
      <CalendarModal
        isOpen={showCalendar}
        onClose={() => setShowCalendar(false)}
        roleFilter="owner"
      />
    </div>
  );
}

