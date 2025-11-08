/**
 * User Update Service
 * 
 * This service handles propagation of user profile updates across the application.
 * Since all models (Project, Task, Comment, ChatMessage) use ObjectId references
 * with Mongoose populate(), user data is automatically kept in sync.
 * 
 * This service is here for future extensibility (e.g., caching invalidation,
 * event emission, or handling denormalized data if added later).
 */

import { Project } from '../models/Project.js';
import { Task } from '../models/Task.js';
import { Comment } from '../models/Comment.js';
import { ChatMessage } from '../models/ChatMessage.js';

/**
 * Notify that a user's profile has been updated
 * This can be extended to:
 * - Invalidate caches
 * - Emit events for real-time updates
 * - Update any denormalized data (if added in future)
 * 
 * @param {string} userId - The user ID that was updated
 * @param {Object} updatedFields - Object containing the fields that changed (name, avatar, email)
 */
export async function handleUserProfileUpdate(userId, updatedFields = {}) {
  // Since all collections use ObjectId references with populate(),
  // changes are automatically reflected when data is fetched.
  // No action needed for current implementation.
  
  // Future extensibility:
  // - If caching is added, invalidate user-related cache entries
  // - If real-time updates are needed, emit socket events
  // - If denormalized data is added, update those documents here
  
  // Example for future: Update denormalized user data in projects
  // if (updatedFields.name || updatedFields.avatar) {
  //   await Project.updateMany(
  //     { 'members.user': userId },
  //     { 
  //       $set: {
  //         'members.$[elem].userName': updatedFields.name,
  //         'members.$[elem].userAvatar': updatedFields.avatar
  //       }
  //     },
  //     { arrayFilters: [{ 'elem.user': userId }] }
  //   );
  // }
  
  return {
    success: true,
    message: 'User profile update processed. All references will reflect changes via populate().'
  };
}

/**
 * Get all collections that reference a user
 * Useful for debugging or future bulk operations
 * 
 * @param {string} userId - The user ID to check
 * @returns {Object} Statistics about user references
 */
export async function getUserReferenceStats(userId) {
  const [projectCount, taskCount, commentCount, chatCount] = await Promise.all([
    Project.countDocuments({ 'members.user': userId }),
    Task.countDocuments({ 
      $or: [
        { assignee: userId },
        { assignees: userId },
        { 'attachments.uploadedBy': userId }
      ]
    }),
    Comment.countDocuments({ 
      $or: [
        { author: userId },
        { recipients: userId }
      ]
    }),
    ChatMessage.countDocuments({ sender: userId })
  ]);
  
  return {
    projects: projectCount,
    tasks: taskCount,
    comments: commentCount,
    chatMessages: chatCount,
    total: projectCount + taskCount + commentCount + chatCount
  };
}

