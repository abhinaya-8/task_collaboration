import mongoose from 'mongoose';
import { handleUserProfileUpdate } from '../services/userUpdateService.js';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, index: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    avatar: { type: String },
    preferences: {
      theme: { type: String, enum: ['light', 'dark', 'system'], default: 'system' },
      notifications: { type: Boolean, default: true },
      emailNotifications: { type: Boolean, default: true },
      language: { type: String, default: 'en' },
    },
    lastLogin: { type: Date },
    lastActivity: { type: Date },
  },
  { timestamps: true }
);

// Update last activity on save
userSchema.pre('save', function(next) {
  this.lastActivity = new Date();
  next();
});

// Post-save hook: Triggered when user document is saved directly
userSchema.post('save', async function(doc) {
  // Determine which profile fields changed
  const updatedFields = {};
  if (doc.isModified('name')) updatedFields.name = doc.name;
  if (doc.isModified('avatar')) updatedFields.avatar = doc.avatar;
  if (doc.isModified('email')) updatedFields.email = doc.email;
  
  // Only process if profile-related fields changed (not just lastActivity, etc.)
  if (Object.keys(updatedFields).length > 0) {
    await handleUserProfileUpdate(String(doc._id), updatedFields);
  }
});

// Pre hook to capture update data before the update happens
// This allows us to detect exactly what changed
userSchema.pre(['findOneAndUpdate', 'findByIdAndUpdate'], function() {
  // Store the update operation in the query context for post-hook access
  this._updateData = this.getUpdate();
});

// Post hook for findOneAndUpdate/findByIdAndUpdate
// This fires after findByIdAndUpdate, findOneAndUpdate, etc.
userSchema.post(['findOneAndUpdate', 'findByIdAndUpdate'], async function(doc) {
  if (!doc) return;
  
  // Get the update data from pre-hook
  const updateData = this._updateData || {};
  const updatedFields = {};
  
  // Check $set operator (most common in findByIdAndUpdate)
  if (updateData.$set) {
    if ('name' in updateData.$set) updatedFields.name = updateData.$set.name;
    if ('avatar' in updateData.$set) updatedFields.avatar = updateData.$set.avatar;
    if ('email' in updateData.$set) updatedFields.email = updateData.$set.email;
  } else {
    // Direct update (less common but possible)
    if ('name' in updateData) updatedFields.name = updateData.name;
    if ('avatar' in updateData) updatedFields.avatar = updateData.avatar;
    if ('email' in updateData) updatedFields.email = updateData.email;
  }
  
  // Only process if profile-related fields changed
  if (Object.keys(updatedFields).length > 0) {
    await handleUserProfileUpdate(String(doc._id), updatedFields);
  }
});

// Post hook for updateOne and updateMany
// Note: These hooks receive the result object, not the document
userSchema.post(['updateOne', 'updateMany'], async function(result) {
  if (result.modifiedCount > 0) {
    // For updateOne/updateMany, we need to find the affected users
    // and process them. This is less efficient but handles bulk updates.
    const filter = this.getQuery();
    const updateData = this.getUpdate();
    const updatedFields = {};
    
    // Extract profile fields from update
    if (updateData.$set) {
      if ('name' in updateData.$set) updatedFields.name = updateData.$set.name;
      if ('avatar' in updateData.$set) updatedFields.avatar = updateData.$set.avatar;
      if ('email' in updateData.$set) updatedFields.email = updateData.$set.email;
    } else {
      if ('name' in updateData) updatedFields.name = updateData.name;
      if ('avatar' in updateData) updatedFields.avatar = updateData.avatar;
      if ('email' in updateData) updatedFields.email = updateData.email;
    }
    
    // Process each affected user
    if (Object.keys(updatedFields).length > 0) {
      const affectedUsers = await this.model.find(filter).select('_id').lean();
      for (const user of affectedUsers) {
        await handleUserProfileUpdate(String(user._id), updatedFields);
      }
    }
  }
});

export const User = mongoose.model('User', userSchema);
