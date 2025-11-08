import { Router } from 'express';
import { z } from 'zod';
import { authRequired } from '../middleware/auth.js';
import { Project } from '../models/Project.js';
import { User } from '../models/User.js';
import { Task } from '../models/Task.js';
import { requireProjectLead, requireProjectMember, requireProjectOwner, requireProjectAdmin, canChangeRoles } from '../utils/permissions.js';
import { notifyProjectMemberAdded } from '../services/notificationService.js';

const router = Router();

router.use(authRequired);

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
    deadline: p.deadline,
    members, 
    ownerId, 
    createdAt: p.createdAt, 
    updatedAt: p.updatedAt 
  };
}

// List my projects
router.get('/', async (req, res) => {
  const userId = req.user.id;
  const projects = await Project.find({ 'members.user': userId }).populate('members.user', 'name email avatar').exec();
  const { role: roleFilter } = req.query;

  const filtered = roleFilter
    ? projects.filter((project) =>
        (project.members || []).some((member) =>
          String(member.user?._id || member.user) === String(userId) && member.role === roleFilter
        )
      )
    : projects;

  res.json(filtered.map(mapProject));
});

// Create project (creator is owner)
router.post('/', async (req, res) => {
  const schema = z.object({ 
    title: z.string().min(1), 
    description: z.string().optional(),
    deadline: z.string().optional().transform((val) => val ? new Date(val) : undefined)
  });
  try {
    console.log('[CREATE PROJECT] Request body:', req.body);
    console.log('[CREATE PROJECT] User ID:', req.user.id);
    
    const { title, description, deadline } = schema.parse(req.body);
    console.log('[CREATE PROJECT] Parsed data:', { title, description, deadline });
    
    const projectData = {
      title,
      description,
      deadline,
      members: [{ user: req.user.id, role: 'owner' }],
    };
    console.log('[CREATE PROJECT] Project data to save:', projectData);
    
    const project = await Project.create(projectData);
    console.log('[CREATE PROJECT] Project created in DB:', project._id);
    
    const reloaded = await Project.findById(project._id).populate('members.user', 'name email avatar').exec();
    console.log('[CREATE PROJECT] Project reloaded:', reloaded);
    
    const mapped = mapProject(reloaded);
    console.log('[CREATE PROJECT] Mapped project:', mapped);
    
    res.status(201).json(mapped);
  } catch (e) {
    console.error('[CREATE PROJECT] Error creating project:', e);
    console.error('[CREATE PROJECT] Error details:', {
      name: e.name,
      message: e.message,
      stack: e.stack,
      errors: e.errors || e.issues || 'none'
    });
    
    if (e instanceof z.ZodError) {
      return res.status(400).json({ error: 'Invalid project data', details: e.errors });
    }
    
    res.status(400).json({ error: 'Invalid project data', message: e.message });
  }
});

// Get projects with deadlines for calendar view
// IMPORTANT: This route must come BEFORE /:id route to avoid route conflicts
// Returns projects based on user's role (owner/admin/member)
router.get('/deadlines', async (req, res) => {
  try {
    const userId = req.user.id;
    console.log(`[DEADLINES API] Fetching deadlines for user: ${userId}`);
    
    // Get all projects where user is a member
    const allProjects = await Project.find({ 'members.user': userId })
      .populate('members.user', 'name email avatar')
      .lean();
    
    console.log(`[DEADLINES API] Found ${allProjects.length} total projects for user`);
    
    // Log all projects to see their deadline status
    allProjects.forEach((project, index) => {
      const member = project.members.find((m) => 
        String(m.user?._id || m.user) === String(userId)
      );
      console.log(`[DEADLINES API] Project ${index + 1}:`, {
        id: String(project._id),
        title: project.title,
        hasDeadline: !!project.deadline,
        deadline: project.deadline,
        deadlineType: project.deadline ? typeof project.deadline : 'none',
        userRole: member?.role || 'not found',
        memberCount: project.members?.length || 0
      });
    });
    
    // Filter projects based on user's role in each project
    const projectsWithDeadlines = allProjects
      .filter((project) => {
        const member = project.members.find((m) => 
          String(m.user?._id || m.user) === String(userId)
        );
        // Only include projects with valid deadlines
        if (!member) {
          console.log(`[DEADLINES API] Project "${project.title}" - user is not a member`);
          return false;
        }
        if (!project.deadline) {
          console.log(`[DEADLINES API] Project "${project.title}" - no deadline set`);
          return false;
        }
        // Check if deadline is a valid date
        const deadlineDate = new Date(project.deadline);
        const isValid = !isNaN(deadlineDate.getTime());
        if (!isValid) {
          console.log(`[DEADLINES API] Project "${project.title}" - invalid deadline date:`, project.deadline);
          return false;
        }
        console.log(`[DEADLINES API] Project "${project.title}" - valid deadline:`, deadlineDate.toISOString());
        return true;
      })
      .map((project) => {
        const member = project.members.find((m) => 
          String(m.user?._id || m.user) === String(userId)
        );
        // Ensure deadline is properly formatted as ISO string
        const deadlineDate = new Date(project.deadline);
        const result = {
          id: String(project._id),
          title: project.title,
          description: project.description,
          deadline: deadlineDate.toISOString(), // Convert to ISO string for frontend
          role: member.role,
          ownerId: project.members.find((m) => m.role === 'owner') 
            ? String(project.members.find((m) => m.role === 'owner').user?._id || project.members.find((m) => m.role === 'owner').user)
            : null,
        };
        console.log(`[DEADLINES API] Returning project:`, result);
        return result;
      });
    
    console.log(`[DEADLINES API] Found ${projectsWithDeadlines.length} projects with deadlines for user ${userId}`);
    res.json(projectsWithDeadlines);
  } catch (e) {
    console.error('[DEADLINES API] Error fetching project deadlines:', e);
    res.status(500).json({ error: 'Failed to fetch project deadlines' });
  }
});

// Get project by id
router.get('/:id', async (req, res) => {
  const { project, error } = await requireProjectMember(req.params.id, req.user.id);
  if (error) return res.status(error === 'Project not found' ? 404 : 403).json({ error });
  const populated = await Project.findById(project._id).populate('members.user', 'name email avatar').exec();
  res.json(mapProject(populated));
});

// Add member (admin or owner only)
router.post('/:id/members', async (req, res) => {
  const { project, role, error } = await requireProjectAdmin(req.params.id, req.user.id);
  if (error) return res.status(403).json({ error });
  const schema = z.object({ 
    email: z.string().email(),
    role: z.enum(['admin', 'member']).optional().default('member')
  });
  try {
    const { email, role: newMemberRole } = schema.parse(req.body);
    
    // Only owner can add admins
    if (newMemberRole === 'admin' && role !== 'owner') {
      return res.status(403).json({ error: 'Only project owner can add admins' });
    }
    
    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ error: 'User not found' });
    const exists = project.members.some((m) => String(m.user) === String(user._id));
    if (exists) return res.status(400).json({ error: 'Already a member' });
    await Project.findByIdAndUpdate(project._id, { $push: { members: { user: user._id, role: newMemberRole } } });
    const populated = await Project.findById(project._id).populate('members.user', 'name email avatar').exec();
    
    // Send notification and email to the added member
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
  } catch (e) {
    res.status(400).json({ error: 'Invalid member data' });
  }
});

// Remove member (admin or owner only, cannot remove owner)
router.delete('/:id/members/:userId', async (req, res) => {
  const { project, role, error } = await requireProjectAdmin(req.params.id, req.user.id);
  if (error) return res.status(403).json({ error });
  
  // Find the member being removed
  const memberToRemove = project.members.find(m => String(m.user) === req.params.userId);
  if (!memberToRemove) {
    return res.status(404).json({ error: 'Member not found' });
  }
  
  // Cannot remove the owner
  if (memberToRemove.role === 'owner') {
    return res.status(403).json({ error: 'Cannot remove project owner' });
  }
  
  // Only owner can remove admins
  if (memberToRemove.role === 'admin' && role !== 'owner') {
    return res.status(403).json({ error: 'Only project owner can remove admins' });
  }
  
  // Remove member from project
  await Project.findByIdAndUpdate(req.params.id, { $pull: { members: { user: req.params.userId } } });

  // Unassign tasks owned by this member instead of deleting them
  await Task.updateMany(
    { project: req.params.id, assignee: req.params.userId },
    { $unset: { assignee: '' } }
  );

  await Task.updateMany(
    { project: req.params.id, assignees: req.params.userId },
    { $pull: { assignees: req.params.userId } }
  );
  
  const populated = await Project.findById(req.params.id).populate('members.user', 'name email avatar').exec();
  res.status(200).json(mapProject(populated));
});

// Change member role (owner only)
router.patch('/:id/members/:userId/role', async (req, res) => {
  const { project, role, error } = await requireProjectOwner(req.params.id, req.user.id);
  if (error) return res.status(403).json({ error });
  
  const schema = z.object({ 
    role: z.enum(['admin', 'member'])
  });
  
  try {
    const { role: newRole } = schema.parse(req.body);
    
    // Find the member
    const memberIndex = project.members.findIndex(m => String(m.user) === req.params.userId);
    if (memberIndex === -1) {
      return res.status(404).json({ error: 'Member not found' });
    }
    
    // Cannot change owner's role
    if (project.members[memberIndex].role === 'owner') {
      return res.status(403).json({ error: 'Cannot change owner role' });
    }
    
    // Update role
    await Project.findOneAndUpdate(
      { _id: req.params.id, 'members.user': req.params.userId },
      { $set: { 'members.$.role': newRole } }
    );
    
    const populated = await Project.findById(req.params.id).populate('members.user', 'name email avatar').exec();
    res.status(200).json(mapProject(populated));
  } catch (e) {
    res.status(400).json({ error: 'Invalid role data' });
  }
});

// Update project (admin or owner only)
router.patch('/:id', async (req, res) => {
  const { project, role, error } = await requireProjectAdmin(req.params.id, req.user.id);
  if (error) return res.status(403).json({ error });
  
  const schema = z.object({ 
    title: z.string().min(1).optional(),
    description: z.string().optional(),
    deadline: z.string().optional().transform((val) => val ? new Date(val) : undefined)
  });
  
  try {
    const data = schema.parse(req.body);
    
    // Update project
    await Project.findByIdAndUpdate(req.params.id, data);
    
    const populated = await Project.findById(req.params.id).populate('members.user', 'name email avatar').exec();
    res.status(200).json(mapProject(populated));
  } catch (e) {
    res.status(400).json({ error: 'Invalid project data' });
  }
});

// Delete project (owner only)
router.delete('/:id', async (req, res) => {
  const { project, error } = await requireProjectOwner(req.params.id, req.user.id);
  if (error) return res.status(403).json({ error });
  
  // Delete all tasks in this project
  await Task.deleteMany({ project: req.params.id });
  
  // Delete the project
  await Project.findByIdAndDelete(req.params.id);
  
  res.status(204).end();
});

export default router;
