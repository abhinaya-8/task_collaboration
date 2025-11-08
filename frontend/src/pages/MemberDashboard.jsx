import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '@/components/Navbar';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import FileUpload from '@/components/FileUpload';
import CalendarModal from '@/components/CalendarModal';
import { useApp } from '@/context/AppContext';
import { FolderKanban, UploadCloud, CheckCircle, Calendar as CalendarIcon } from 'lucide-react';

export default function MemberDashboard() {
  const { projects, tasks, loadTasks, getUserRoleInProject, user, refreshTask } = useApp();
  const navigate = useNavigate();
  const [showCalendar, setShowCalendar] = useState(false);
  const loadedProjectsRef = useRef(new Set());

  const myProjects = useMemo(() => {
    return projects.filter((project) => project.members?.some((member) => member.id === user?.id));
  }, [projects, user]);

  useEffect(() => {
    myProjects.forEach((project) => {
      if (!loadedProjectsRef.current.has(project.id)) {
        loadTasks(project.id);
        loadedProjectsRef.current.add(project.id);
      }
    });
  }, [myProjects, loadTasks]);

  const myTasks = useMemo(() => {
    return tasks.filter((task) => {
      const isAssigned = (task.assignees || []).some((assignee) => assignee.id === user?.id) || task.assignee?.id === user?.id;
      const role = getUserRoleInProject(task.projectId);
      return isAssigned || role === 'owner' || role === 'admin';
    });
  }, [tasks, user, getUserRoleInProject]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/40 to-purple-50/40">
      <Navbar />
      <div className="container mx-auto px-4 py-8">
        <div className="space-y-6">
          <header className="space-y-2">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div>
                <h1 className="text-3xl md:text-4xl font-bold bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent">
                  Welcome, {user?.name?.split(' ')[0] || 'Teammate'}
                </h1>
                <p className="text-gray-600">Stay on top of your projects, deliverables, and shared updates.</p>
              </div>
              <Button
                onClick={() => setShowCalendar(true)}
                variant="outline"
                className="border-purple-300 text-purple-600 hover:bg-purple-50"
                title="View project deadlines"
              >
                <CalendarIcon className="w-4 h-4 mr-2" /> Calendar
              </Button>
            </div>
          </header>

          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <Card className="glass border border-purple-100 rounded-2xl p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">Projects</p>
                  <p className="text-3xl font-bold">{myProjects.length}</p>
                </div>
                <FolderKanban className="w-10 h-10 text-purple-500" />
              </div>
            </Card>
            <Card className="glass border border-purple-100 rounded-2xl p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">Active Tasks</p>
                  <p className="text-3xl font-bold">{myTasks.filter((task) => task.status !== 'done').length}</p>
                </div>
                <UploadCloud className="w-10 h-10 text-purple-500" />
              </div>
            </Card>
            <Card className="glass border border-purple-100 rounded-2xl p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">Completed</p>
                  <p className="text-3xl font-bold">{myTasks.filter((task) => task.status === 'done').length}</p>
                </div>
                <CheckCircle className="w-10 h-10 text-purple-500" />
              </div>
            </Card>
          </section>

          <section className="glass border border-purple-100 rounded-3xl p-6 space-y-4">
            <div>
              <h2 className="text-2xl font-semibold">Your Projects</h2>
              <p className="text-sm text-gray-500">Access the boards where you collaborate.</p>
            </div>
            {myProjects.length === 0 ? (
              <div className="border border-dashed border-purple-200 rounded-2xl p-10 text-center text-gray-500">
                You are not part of any projects yet. Ask your admin to add you.
              </div>
            ) : (
              <div className="grid gap-4">
                {myProjects.map((project) => (
                  <Card key={project.id} className="border border-purple-100 rounded-2xl p-5 shadow-sm">
                    <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                      <div>
                        <h3 className="text-xl font-semibold">{project.title}</h3>
                        <p className="text-sm text-gray-500">{project.description || 'No description yet.'}</p>
                        <p className="text-xs text-gray-400 mt-2">Team size: {project.members?.length || 0}</p>
                      </div>
                      <Button
                        className="bg-gradient-to-r from-purple-500 to-pink-500"
                        onClick={() => navigate(`/project/${project.id}`)}
                      >
                        Open Board
                      </Button>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </section>

          <section className="glass border border-purple-100 rounded-3xl p-6 space-y-6">
            <div>
              <h2 className="text-2xl font-semibold">Deliverables & Uploads</h2>
              <p className="text-sm text-gray-500">Submit your work and keep your admins informed.</p>
            </div>
            {myTasks.length === 0 ? (
              <div className="border border-dashed border-purple-200 rounded-2xl p-10 text-center text-gray-500">
                Tasks assigned to you will appear here. You’re all caught up!
              </div>
            ) : (
              <div className="space-y-5">
                {myTasks.map((task) => (
                  <Card key={task.id} className="border border-purple-100 rounded-2xl p-5 space-y-4">
                    <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
                      <div>
                        <h3 className="text-lg font-semibold">{task.title}</h3>
                        <p className="text-sm text-gray-500">{task.description || 'No description provided.'}</p>
                        <p className="text-xs text-gray-400 mt-2">
                          Project: {projects.find((project) => project.id === task.projectId)?.title || 'Unknown'}
                        </p>
                      </div>
                      <div className="flex gap-3">
                        <Button
                          variant="outline"
                          className="border-purple-200"
                          onClick={() => navigate(`/project/${task.projectId}`)}
                        >
                          View Board
                        </Button>
                      </div>
                    </div>
                    <FileUpload
                      taskId={task.id}
                      existingFiles={task.attachments || []}
                      canUpload
                      onUploadComplete={() => refreshTask(task.id)}
                    />
                  </Card>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
      <CalendarModal
        isOpen={showCalendar}
        onClose={() => setShowCalendar(false)}
        roleFilter={null}
      />
    </div>
  );
}

