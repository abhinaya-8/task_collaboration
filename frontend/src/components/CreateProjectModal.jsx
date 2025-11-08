import React, { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useApp } from '@/context/AppContext';
import { toast } from 'sonner';
import { FolderPlus } from 'lucide-react';
import { Switch } from '@/components/ui/switch';

export default function CreateProjectModal({ isOpen, onClose }) {
  const { addProject, addMemberToProject } = useApp();
  const createEmptyProject = () => ({ title: '', description: '', members: [] });
  const createEmptyAdmin = () => ({ name: '', email: '' });

  const [formData, setFormData] = useState(createEmptyProject);
  const [inviteAdmin, setInviteAdmin] = useState(false);
  const [adminDetails, setAdminDetails] = useState(createEmptyAdmin);
  const [deadline, setDeadline] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const closeAndReset = () => {
    setFormData(createEmptyProject());
    setAdminDetails(createEmptyAdmin());
    setInviteAdmin(false);
    setDeadline('');
    onClose();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.title.trim()) {
      toast.error('Please enter a project title');
      return;
    }

    if (inviteAdmin && !adminDetails.email.trim()) {
      toast.error('Please provide an email for the admin you want to invite');
      return;
    }

    try {
      setIsSubmitting(true);
      const projectData = {
        ...formData,
        ...(deadline ? { deadline } : {}),
      };
      const project = await addProject(projectData);
      toast.success('Project created successfully! 🎉');

      if (inviteAdmin && adminDetails.email.trim()) {
        const adminMember = {
          id: Date.now().toString(),
          name: adminDetails.name.trim() || adminDetails.email.trim(),
          email: adminDetails.email.trim(),
          avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${adminDetails.email.trim()}`,
        };

        try {
          await addMemberToProject(project.id, adminMember, 'admin');
          toast.success(`${adminMember.name} invited as project admin`);
        } catch (error) {
          const message = error instanceof Error ? error.message : 'Failed to invite admin. Please ensure the user has signed up.';
          toast.error(message);
        }
      }

      closeAndReset();
    } catch (error) {
      console.error('Project creation failed', error);
      const errorMessage = error instanceof Error ? error.message : 'Failed to create project';
      toast.error(`Failed to create project: ${errorMessage}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => {
      if (!open) {
        closeAndReset();
      }
    }}>
      <DialogContent className="sm:max-w-lg" data-testid="create-project-modal">
        <DialogHeader>
          <div className="flex items-center gap-3 mb-2">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
              <FolderPlus className="w-6 h-6 text-white" />
            </div>
            <div>
              <DialogTitle className="text-2xl">Create New Project</DialogTitle>
              <DialogDescription>Start a new project and collaborate with your team</DialogDescription>
            </div>
          </div>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="title" className="text-sm font-medium">Project Title *</Label>
            <Input
              id="title"
              placeholder="Enter project name..."
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              className="h-11"
              data-testid="project-title-input"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="description" className="text-sm font-medium">Description</Label>
            <Textarea
              id="description"
              placeholder="What is this project about?"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="min-h-[100px] resize-none"
              data-testid="project-description-input"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="deadline" className="text-sm font-medium">Project Deadline (Optional)</Label>
            <Input
              id="deadline"
              type="date"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              className="h-11"
              min={new Date().toISOString().split('T')[0]}
            />
            <p className="text-xs text-gray-500">Set a deadline for this project to track it on the calendar</p>
          </div>
          <div className="rounded-2xl border border-purple-100 bg-purple-50/40 p-4 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-medium">Designate an Admin (optional)</p>
                <p className="text-xs text-gray-500">Invite a teammate to help manage members and tasks right away.</p>
              </div>
              <Switch checked={inviteAdmin} onCheckedChange={setInviteAdmin} />
            </div>
            {inviteAdmin && (
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="admin-name" className="text-sm font-medium">Admin Name</Label>
                  <Input
                    id="admin-name"
                    placeholder="Optional"
                    value={adminDetails.name}
                    onChange={(e) => setAdminDetails({ ...adminDetails, name: e.target.value })}
                    className="h-11"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="admin-email" className="text-sm font-medium">Admin Email</Label>
                  <Input
                    id="admin-email"
                    type="email"
                    placeholder="admin@company.com"
                    value={adminDetails.email}
                    onChange={(e) => setAdminDetails({ ...adminDetails, email: e.target.value })}
                    className="h-11"
                    required={inviteAdmin}
                  />
                </div>
              </div>
            )}
          </div>
          <div className="flex gap-3 pt-4">
            <Button 
              type="button" 
              variant="outline" 
              onClick={closeAndReset}
              className="flex-1"
              data-testid="cancel-project-button"
            >
              Cancel
            </Button>
            <Button 
              type="submit"
              className="flex-1 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
              data-testid="submit-project-button"
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Creating...' : 'Create Project'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
