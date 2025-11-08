import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '@/components/Navbar';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import AddMemberModal from '@/components/AddMemberModal';
import CreateTaskModal from '@/components/CreateTaskModal';
import CalendarModal from '@/components/CalendarModal';
import { useApp } from '@/context/AppContext';
import { Users, ClipboardList, CheckCircle2, Paperclip, Calendar as CalendarIcon } from 'lucide-react';

const metricCardClasses = 'glass border border-blue-100 shadow-lg rounded-2xl p-5 hover:shadow-xl transition-all';

export default function AdminDashboard() {
  const { projects, tasks, loadTasks, getUserRoleInProject, user } = useApp();
  const navigate = useNavigate();
  const [activeProjectId, setActiveProjectId] = useState(null);
  const [showAddMember, setShowAddMember] = useState(false);
  const [showCreateTask, setShowCreateTask] = useState(false);
  const [showCalendar, setShowCalendar] = useState(false);
  const loadedRef = useRef(new Set());

  const adminProjects = useMemo(() => {
    return projects.filter((project) => {
      const role = getUserRoleInProject(project.id);
      return role === 'admin' || role === 'owner';
    });
  }, [projects, getUserRoleInProject]);

  useEffect(() => {
    adminProjects.forEach((project) => {
      if (!loadedRef.current.has(project.id)) {
        loadTasks(project.id);
        loadedRef.current.add(project.id);
      }
    });
  }, [adminProjects, loadTasks]);

  useEffect(() => {
    if (!activeProjectId && adminProjects.length > 0) {
      setActiveProjectId(adminProjects[0].id);
    }
  }, [adminProjects, activeProjectId]);

  const { totalTasks, completedTasks, submissions } = useMemo(() => {
    const relevantTasks = tasks.filter((task) => adminProjects.some((project) => project.id === task.projectId));
    const completed = relevantTasks.filter((task) => task.status === 'done').length;
    const submitted = relevantTasks
      .filter((task) => (task.attachments?.length || 0) > 0)
      .slice(0, 10);
    return {
      totalTasks: relevantTasks.length,
      completedTasks: completed,
      submissions: submitted,
    };
  }, [tasks, adminProjects]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-purple-50/20 to-pink-50/40">
      <Navbar />
      <div className="container mx-auto px-4 py-8">
        <div className="space-y-6">
          <header className="space-y-2">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div>
                <h1 className="text-3xl md:text-4xl font-bold bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 bg-clip-text text-transparent">
                  Hi {user?.name?.split(' ')[0] || 'Admin'}, keep the momentum going
                </h1>
                <p className="text-gray-600">Manage members, keep tasks flowing, and monitor project submissions.</p>
              </div>
              <Button
                onClick={() => setShowCalendar(true)}
                variant="outline"
                className="border-blue-300 text-blue-600 hover:bg-blue-50"
                title="View project deadlines"
              >
                <CalendarIcon className="w-4 h-4 mr-2" /> Calendar
              </Button>
            </div>
          </header>

          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <Card className={metricCardClasses}>
              <CardContent className="p-0 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500">Projects You Manage</p>
                    <p className="text-3xl font-bold">{adminProjects.length}</p>
                  </div>
                  <ClipboardList className="w-10 h-10 text-blue-500" />
                </div>
                <p className="text-xs text-gray-500">Direct access to your boards</p>
              </CardContent>
            </Card>
            <Card className={metricCardClasses}>
              <CardContent className="p-0 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500">Assigned Tasks</p>
                    <p className="text-3xl font-bold">{totalTasks}</p>
                  </div>
                  <Users className="w-10 h-10 text-blue-500" />
                </div>
                <p className="text-xs text-gray-500">Total tasks across your projects</p>
              </CardContent>
            </Card>
            <Card className={metricCardClasses}>
              <CardContent className="p-0 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500">Completed</p>
                    <p className="text-3xl font-bold">{completedTasks}</p>
                  </div>
                  <CheckCircle2 className="w-10 h-10 text-blue-500" />
                </div>
                <p className="text-xs text-gray-500">Shout-outs for your team</p>
              </CardContent>
            </Card>
          </section>

          <section className="glass border border-blue-100 rounded-3xl p-6 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
              <div>
                <h2 className="text-2xl font-semibold">Your Project Boards</h2>
                <p className="text-sm text-gray-500">Invite teammates, assign work, or jump into the Kanban view.</p>
              </div>
              {adminProjects.length > 0 && (
                <select
                  value={activeProjectId || ''}
                  onChange={(event) => setActiveProjectId(event.target.value)}
                  className="px-4 py-2 border border-blue-200 rounded-xl bg-white text-sm"
                >
                  {adminProjects.map((project) => (
                    <option key={project.id} value={project.id}>
                      {project.title}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="grid gap-4">
              {adminProjects.length === 0 ? (
                <div className="border border-dashed border-blue-200 rounded-2xl p-10 text-center text-gray-500">
                  You are not assigned as an admin on any projects yet.
                </div>
              ) : (
                adminProjects.map((project) => {
                  const projectTasks = tasks.filter((task) => task.projectId === project.id);
                  const completed = projectTasks.filter((task) => task.status === 'done').length;
                  const total = projectTasks.length;
                  const pending = projectTasks.filter((task) => task.status !== 'done').length;
                  const ownerMember = project.members?.find((member) => member.role === 'owner');
                  const adminMembers = (project.members || []).filter((member) => member.role === 'admin');
                  return (
                    <Card key={project.id} className="border border-blue-100 rounded-2xl p-5 shadow-sm">
                      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                        <div>
                          <h3 className="text-xl font-semibold">{project.title}</h3>
                          <p className="text-sm text-gray-500 max-w-2xl">{project.description || 'No description provided.'}</p>
                          <div className="flex flex-wrap gap-3 mt-4 text-xs text-gray-500">
                            <span className="px-3 py-1 bg-blue-50 text-blue-600 rounded-full">Members: {project.members?.length || 0}</span>
                            <span className="px-3 py-1 bg-purple-50 text-purple-600 rounded-full">Tasks: {total}</span>
                            <span className="px-3 py-1 bg-emerald-50 text-emerald-600 rounded-full">Completed: {completed}</span>
                            <span className="px-3 py-1 bg-amber-50 text-amber-600 rounded-full">Open: {pending}</span>
                          </div>
                          {ownerMember && (
                            <div className="mt-4 text-sm text-gray-600 flex items-center gap-2">
                              <span className="font-medium text-gray-700">Owner:</span>
                              <div className="flex items-center gap-2">
                                <Avatar className="w-7 h-7 border border-blue-200">
                                  <AvatarImage src={ownerMember.avatar} alt={ownerMember.name} />
                                  <AvatarFallback className="bg-gradient-to-br from-blue-400 to-purple-400 text-white text-xs">
                                    {ownerMember.name?.charAt(0)}
                                  </AvatarFallback>
                                </Avatar>
                                <div>
                                  <p className="text-sm leading-5">{ownerMember.name}</p>
                                  <p className="text-xs text-gray-400">{ownerMember.email}</p>
                                </div>
                              </div>
                            </div>
                          )}
                          {adminMembers.length > 0 && (
                            <div className="mt-4 text-sm text-gray-600">
                              <span className="font-medium text-gray-700">Admins:</span>
                              <div className="mt-2 flex flex-col gap-2">
                                {adminMembers.map((admin) => (
                                  <div key={admin.id} className="flex items-center gap-2">
                                    <Avatar className="w-7 h-7 border border-blue-200">
                                      <AvatarImage src={admin.avatar} alt={admin.name} />
                                      <AvatarFallback className="bg-gradient-to-br from-indigo-400 to-blue-400 text-white text-xs">
                                        {admin.name?.charAt(0)}
                                      </AvatarFallback>
                                    </Avatar>
                                    <div>
                                      <p className="text-sm leading-5">{admin.name}</p>
                                      <p className="text-xs text-gray-400">{admin.email}</p>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                        <div className="flex flex-col gap-3 min-w-[220px]">
                          <Button
                            variant="outline"
                            className="border-blue-200"
                            onClick={() => {
                              setActiveProjectId(project.id);
                              setShowAddMember(true);
                            }}
                          >
                            <Users className="w-4 h-4 mr-2" /> Add Member
                          </Button>
                          <Button
                            variant="outline"
                            className="border-blue-200"
                            onClick={() => {
                              setActiveProjectId(project.id);
                              setShowCreateTask(true);
                            }}
                          >
                            Assign Task
                          </Button>
                          <Button
                            className="bg-gradient-to-r from-blue-500 to-purple-500"
                            onClick={() => navigate(`/project/${project.id}`)}
                          >
                            Open Project Board
                          </Button>
                        </div>
                      </div>
                    </Card>
                  );
                })
              )}
            </div>
          </section>

          <section className="glass border border-blue-100 rounded-3xl p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Paperclip className="w-5 h-5 text-blue-500" />
              <h2 className="text-xl font-semibold">Recent Submissions</h2>
            </div>
            {submissions.length === 0 ? (
              <div className="text-sm text-gray-500 bg-white/60 border border-dashed border-blue-200 rounded-xl p-6 text-center">
                No attachments uploaded yet. Encourage your teammates to share their deliverables here.
              </div>
            ) : (
              <div className="space-y-3">
                {submissions.map((task) => (
                  <Card key={task.id} className="border border-blue-100 rounded-2xl p-4">
                    <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold">{task.title}</p>
                        <p className="text-xs text-gray-500">Attachments: {task.attachments.length}</p>
                        <p className="text-xs text-gray-400 mt-1">Project: {adminProjects.find((proj) => proj.id === task.projectId)?.title || 'Unknown'}</p>
                      </div>
                      <Button
                        variant="outline"
                        className="border-blue-200"
                        onClick={() => navigate(`/project/${task.projectId}`)}
                      >
                        Review Files
                      </Button>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>

      <AddMemberModal
        projectId={activeProjectId}
        isOpen={showAddMember}
        onClose={() => setShowAddMember(false)}
      />
      <CreateTaskModal
        projectId={activeProjectId}
        isOpen={showCreateTask}
        onClose={() => setShowCreateTask(false)}
      />
      <CalendarModal
        isOpen={showCalendar}
        onClose={() => setShowCalendar(false)}
        roleFilter="admin"
      />
    </div>
  );
}

