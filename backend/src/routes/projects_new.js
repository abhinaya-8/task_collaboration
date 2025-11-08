import { Router } from 'express';
import { z } from 'zod';
import { authRequired } from '../middleware/auth.js';
import { Project } from '../models/Project.js';
import { User } from '../models/User.js';
import { Task } from '../models/Task.js';
import { notifyProjectMemberAdded } from '../services/notificationService.js';
import { 
  checkPermission, 
  checkTaskAccess, 
  checkTaskStatusAccess, 
  checkMemberManagement, 
  checkProjectSettingsAccess, 
  checkProjectDeletion 
} from '../middleware/rbac_new.js';

const router = Router();

// Apply authentication to all routes
router.use(authRequired);

// Helper function to format project response
function mapProject(p) {
  const members = (p.members || []).map((m) => ({
    id: String(m.user?._id || m.user),
    name: m.user?.name,
    email: m.user?.email,
    avatar: m.user?.avatar,
    role: m.role,
  }));
  const owner = (p.members || []).find((m) => m.role === 'owner');
  const ownerId = owner ? String(owner.user?._id || owner.user) : null;
  return { 
    id: String(p._id), 
    title: p.title, 
    description: p.description, 
    members, 
    ownerId, 
    createdAt: p.createdAt, 
    updatedAt: p.updatedAt 
  };
}

// List my projects
router.get('/', async (req, res) => {
  try {
    const userId = req.user.id;
    const projects = await Project.find({ 'members.user': userId })
      .populate('members.user', 'name email avatar')
      .sort({ createdAt: -1 })
      .exec();
    const { role: roleFilter } = req.query;
    const filtered = roleFilter
      ? projects.filter((project) =>
          (project.members || []).some((member) =>
            String(member.user?._id || member.user) === String(userId) && member.role === roleFilter
          )
        )
      : projects;
    res.json(filtered.map(mapProject));
  } catch (error) {
    console.error('Error fetching projects:', error);
    res.status(500).json({ error: 'Failed to fetch projects' });
  }
});

// Create project (creator becomes owner)
router.post('/', async (req, res) => {
  const schema = z.object({ 
    title: z.string().min(1, 'Title is required'), 
    description: z.string().optional() 
  });
  
  try {
    const { title, description } = schema.parse(req.body);
    const project = await Project.create({
      title,
      description,
      members: [{ user: req.user.id, role: 'owner' }],
    });
    
    const populated = await Project.findById(project._id)
      .populate('members.user', 'name email')
      .exec();
      
    res.status(201).json(mapProject(populated));
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ 
        error: 'Validation error', 
        details: error.errors 
      });
    }
    console.error('Error creating project:', error);
    res.status(500).json({ error: 'Failed to create project' });
  }
});

// Get project by id
router.get('/:id', checkPermission('viewProject'), async (req, res) => {
  try {
    const project = await Project.findById(req.params.id)
      .populate('members.user', 'name email')
      .exec();
      
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }
    
    res.json(mapProject(project));
  } catch (error) {
    console.error('Error fetching project:', error);
    res.status(500).json({ error: 'Failed to fetch project' });
  }
});

// Update project (admin or owner only)
router.patch('/:id', checkPermission('editProject'), async (req, res) => {
  const schema = z.object({
    title: z.string().min(1, 'Title is required').optional(),
    description: z.string().optional(),
  });
  
  try {
    const updates = schema.parse(req.body);
    const project = await Project.findByIdAndUpdate(
      req.params.id,
      { $set: updates },
      { new: true, runValidators: true }
    )
    .populate('members.user', 'name email avatar')
    .exec();
    
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }
    
    res.json(mapProject(project));
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ 
        error: 'Validation error', 
        details: error.errors 
      });
    }
    console.error('Error updating project:', error);
    res.status(500).json({ error: 'Failed to update project' });
  }
});

// Delete project (owner only)
router.delete('/:id', checkProjectDeletion, async (req, res) => {
  try {
    const project = await Project.findByIdAndDelete(req.params.id);
    
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }
    
    // Delete all tasks associated with this project
    await Task.deleteMany({ project: project._id });
    
    res.json({ message: 'Project deleted successfully' });
  } catch (error) {
    console.error('Error deleting project:', error);
    res.status(500).json({ error: 'Failed to delete project' });
  }
});

// Add member to project (admin or owner only)
router.post('/:id/members', checkMemberManagement, async (req, res) => {
  const schema = z.object({ 
    email: z.string().email('Invalid email format'),
    role: z.enum(['admin', 'member']).optional().default('member')
  });
  
  try {
    const { email, role: newMemberRole } = schema.parse(req.body);
    const projectId = req.params.id;
    
    // Only owner can add admins
    if (newMemberRole === 'admin' && req.userRole !== 'owner') {
      return res.status(403).json({ 
        error: 'Only project owner can add admins' 
      });
    }
    
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    const project = await Project.findById(projectId);
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }
    
    // Check if user is already a member
    const isMember = project.members.some(m => 
      String(m.user) === String(user._id)
    );
    
    if (isMember) {
      return res.status(400).json({ error: 'User is already a member' });
    }
    
    // Add the new member
    project.members.push({ user: user._id, role: newMemberRole });
    await project.save();
    
    const populated = await Project.findById(project._id)
      .populate('members.user', 'name email avatar')
      .exec();
    
    // Send notification to the added member
    const io = req.app.get('io');
    await notifyProjectMemberAdded({
      userId: String(user._id),
      userEmail: user.email,
      userName: user.name,
      projectId: String(project._id),
      projectTitle: project.title,
      addedByName: req.user.name,
      io,
    });
    
    res.status(200).json(mapProject(populated));
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ 
        error: 'Validation error', 
        details: error.errors 
      });
    }
    console.error('Error adding member:', error);
    res.status(500).json({ error: 'Failed to add member' });
  }
});

// Remove member from project (admin or owner only, cannot remove owner)
router.delete('/:id/members/:userId', checkMemberManagement, async (req, res) => {
  try {
    const { id: projectId, userId } = req.params;
    
    // Prevent removing yourself
    if (String(userId) === String(req.user.id)) {
      return res.status(400).json({ 
        error: 'You cannot remove yourself from the project' 
      });
    }
    
    const project = await Project.findById(projectId);
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }
    
    // Find the member to remove
    const memberToRemove = project.members.find(m => 
      String(m.user) === userId
    );
    
    if (!memberToRemove) {
      return res.status(404).json({ error: 'Member not found in project' });
    }
    
    // Prevent removing the owner (only owner can transfer ownership first)
    if (memberToRemove.role === 'owner') {
      return res.status(403).json({ 
        error: 'Cannot remove project owner. Transfer ownership first.' 
      });
    }
    
    // Remove the member
    project.members = project.members.filter(m => 
      String(m.user) !== userId
    );
    
    await project.save();
    
    // Remove or reassign their tasks
    await Task.updateMany(
      { project: projectId, assignedTo: userId },
      { $unset: { assignedTo: '' } }
    );
    
    const populated = await Project.findById(project._id)
    .populate('members.user', 'name email avatar')
      .exec();
    
    res.json(mapProject(populated));
  } catch (error) {
    console.error('Error removing member:', error);
    res.status(500).json({ error: 'Failed to remove member' });
  }
});

// Update member role (owner only)
router.patch('/:id/members/:userId/role', checkMemberManagement, async (req, res) => {
  const schema = z.object({
    role: z.enum(['admin', 'member'])
  });
  
  try {
    const { role: newRole } = schema.parse(req.body);
    const { id: projectId, userId } = req.params;
    
    // Only owner can change roles
    if (req.userRole !== 'owner') {
      return res.status(403).json({ 
        error: 'Only project owner can change member roles' 
      });
    }
    
    const project = await Project.findById(projectId);
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }
    
    // Find the member to update
    const memberToUpdate = project.members.find(m => 
      String(m.user) === userId
    );
    
    if (!memberToUpdate) {
      return res.status(404).json({ error: 'Member not found in project' });
    }
    
    // Prevent changing owner's role
    if (memberToUpdate.role === 'owner') {
      return res.status(403).json({ 
        error: 'Cannot change role of project owner' 
      });
    }
    
    // Update the role
    memberToUpdate.role = newRole;
    await project.save();
    
    const populated = await Project.findById(project._id)
    .populate('members.user', 'name email avatar')
      .exec();
    
    res.json(mapProject(populated));
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ 
        error: 'Validation error', 
        details: error.errors 
      });
    }
    console.error('Error updating member role:', error);
    res.status(500).json({ error: 'Failed to update member role' });
  }
});

export default router;
