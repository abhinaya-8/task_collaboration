import React, { useState } from 'react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useApp } from '@/context/AppContext';
import { UserPlus, X, Crown, Shield, User } from 'lucide-react';
import { toast } from 'sonner';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

export default function ProjectMembersPanel({ project, onAddMember }) {
  const { removeMemberFromProject, changeMemberRole, canChangeRoles, canManageMembers, isProjectOwner } = useApp();
  const [changingRole, setChangingRole] = useState(null);

  const handleRemoveMember = (member) => {
    if (member.role === 'owner') {
      toast.error('Cannot remove project owner');
      return;
    }
    if (window.confirm(`Remove ${member.name} from this project?\n\nNote: All tasks assigned to this member will also be deleted.`)) {
      removeMemberFromProject(project.id, member.id);
      toast.success('Member and their assigned tasks removed');
    }
  };

  const handleRoleChange = async (memberId, newRole) => {
    setChangingRole(memberId);
    try {
      await changeMemberRole(project.id, memberId, newRole);
      toast.success(`Role updated to ${newRole}`);
    } catch (error) {
      toast.error('Failed to update role');
    } finally {
      setChangingRole(null);
    }
  };

  const getRoleIcon = (role) => {
    switch (role) {
      case 'owner':
        return <Crown className="w-4 h-4 text-yellow-500" />;
      case 'admin':
        return <Shield className="w-4 h-4 text-blue-500" />;
      case 'member':
        return <User className="w-4 h-4 text-gray-500" />;
      default:
        return null;
    }
  };

  const getRoleBadgeColor = (role) => {
    switch (role) {
      case 'owner':
        return 'bg-yellow-100 text-yellow-800 border-yellow-300';
      case 'admin':
        return 'bg-blue-100 text-blue-800 border-blue-300';
      case 'member':
        return 'bg-gray-100 text-gray-800 border-gray-300';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-300';
    }
  };

  const allMembers = project.members || [];
  const owner = allMembers.find(m => m.role === 'owner');
  const otherMembers = allMembers.filter(m => m.role !== 'owner');
  const members = owner ? [owner, ...otherMembers] : allMembers;

  return (
    <Card className="glass border-0 shadow-lg" data-testid="members-panel">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg">Team Members ({members.length})</CardTitle>
          <Button 
            onClick={onAddMember}
            size="sm"
            className="bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600"
            data-testid="add-member-panel-button"
          >
            <UserPlus className="w-4 h-4 mr-2" />
            Add Member
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {members.length === 0 ? (
          <div className="text-center py-6 text-gray-500" data-testid="no-members-message">
            <UserPlus className="w-12 h-12 mx-auto mb-2 opacity-50" />
            <p className="text-sm">No team members yet</p>
            <p className="text-xs">Add members to start collaborating</p>
          </div>
        ) : (
          <div className="space-y-3">
            {members.map((member) => (
              <div 
                key={member.id} 
                className="flex items-center justify-between p-3 rounded-lg bg-white hover:bg-gray-50 transition-colors"
                data-testid="member-item"
              >
                <div className="flex items-center gap-3 flex-1">
                  <Avatar className="w-10 h-10 border-2 border-purple-200">
                    <AvatarImage src={member.avatar} alt={member.name} />
                    <AvatarFallback className="bg-gradient-to-br from-blue-400 to-cyan-400 text-white">
                      {member.name?.charAt(0)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1">
                    <p className="font-medium text-sm" data-testid="member-name">{member.name}</p>
                    <p className="text-xs text-gray-500" data-testid="member-email">{member.email}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    {canChangeRoles(project.id) && member.role !== 'owner' ? (
                      <Select
                        value={member.role}
                        onValueChange={(newRole) => handleRoleChange(member.id, newRole)}
                        disabled={changingRole === member.id}
                      >
                        <SelectTrigger className="w-32 h-8 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="admin">
                            <div className="flex items-center gap-2">
                              <Shield className="w-3 h-3" />
                              Admin
                            </div>
                          </SelectItem>
                          <SelectItem value="member">
                            <div className="flex items-center gap-2">
                              <User className="w-3 h-3" />
                              Member
                            </div>
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    ) : (
                      <div className={`flex items-center gap-1 px-2 py-1 rounded-md border text-xs font-medium ${getRoleBadgeColor(member.role)}`}>
                        {getRoleIcon(member.role)}
                        <span className="capitalize">{member.role}</span>
                      </div>
                    )}
                  </div>
                </div>
                {canManageMembers(project.id) && member.role !== 'owner' && (
                  <Button 
                    variant="ghost" 
                    size="icon"
                    onClick={() => handleRemoveMember(member)}
                    className="text-red-500 hover:text-red-700 hover:bg-red-50 ml-2"
                    data-testid="remove-member-button"
                  >
                    <X className="w-4 h-4" />
                  </Button>
                )}
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
