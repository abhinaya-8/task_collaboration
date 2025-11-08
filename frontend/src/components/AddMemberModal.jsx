import React, { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useApp } from '@/context/AppContext';
import { toast } from 'sonner';
import { UserPlus, Mail, Shield, User } from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

export default function AddMemberModal({ isOpen, onClose, projectId }) {
  const { addMemberToProject, isProjectOwner } = useApp();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    role: 'member'
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.name.trim() || !formData.email.trim()) {
      toast.error('Please enter both name and email');
      return;
    }

    const member = {
      id: Date.now().toString(),
      name: formData.name,
      email: formData.email,
      avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${formData.email}`
    };

    try {
      setIsSubmitting(true);
      await addMemberToProject(projectId, member, formData.role);
      toast.success(`${formData.name} added as ${formData.role}! 👥`);
      setFormData({ name: '', email: '', role: 'member' });
      onClose();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to add member';
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md" data-testid="add-member-modal">
        <DialogHeader>
          <div className="flex items-center gap-3 mb-2">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center">
              <UserPlus className="w-6 h-6 text-white" />
            </div>
            <div>
              <DialogTitle className="text-2xl">Add Team Member</DialogTitle>
              <DialogDescription>Invite a team member to collaborate</DialogDescription>
            </div>
          </div>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="member-name" className="text-sm font-medium">Full Name</Label>
            <Input
              id="member-name"
              placeholder="John Doe"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="h-11"
              data-testid="member-name-input"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="member-email" className="text-sm font-medium flex items-center gap-2">
              <Mail className="w-4 h-4" />
              Email Address
            </Label>
            <Input
              id="member-email"
              type="email"
              placeholder="john@company.com"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              className="h-11"
              data-testid="member-email-input"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="member-role" className="text-sm font-medium">Role</Label>
            <Select
              value={formData.role}
              onValueChange={(role) => setFormData({ ...formData, role })}
            >
              <SelectTrigger className="h-11" data-testid="member-role-select">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {isProjectOwner(projectId) && (
                  <SelectItem value="admin">
                    <div className="flex items-center gap-2">
                      <Shield className="w-4 h-4 text-blue-500" />
                      <div>
                        <div className="font-medium">Admin</div>
                        <div className="text-xs text-gray-500">Can manage tasks and members</div>
                      </div>
                    </div>
                  </SelectItem>
                )}
                <SelectItem value="member">
                  <div className="flex items-center gap-2">
                    <User className="w-4 h-4 text-gray-500" />
                    <div>
                      <div className="font-medium">Member</div>
                      <div className="text-xs text-gray-500">Can view and update assigned tasks</div>
                    </div>
                  </div>
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex gap-3 pt-4">
            <Button 
              type="button" 
              variant="outline" 
              onClick={onClose}
              className="flex-1"
              data-testid="cancel-member-button"
            >
              Cancel
            </Button>
            <Button 
              type="submit"
              className="flex-1 bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600"
              data-testid="submit-member-button"
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Adding...' : 'Add Member'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
