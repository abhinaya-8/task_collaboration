# User Profile Update Feature

## Overview

This feature ensures that when a user updates their profile (name, avatar, or email), the changes are automatically reflected everywhere that user's information is displayed across the application.

## Implementation Details

### Architecture

The application uses **Mongoose ObjectId references** with `populate()` for all user data across collections. This means:
- User data is stored once in the `User` collection
- Other collections (Project, Task, Comment, ChatMessage) store only the user's ObjectId
- When data is fetched, Mongoose `populate()` automatically retrieves the latest user information

### How It Works

1. **Mongoose Middleware Hooks**: The `User` model includes post-save and post-update hooks that trigger automatically when:
   - `User.save()` is called (direct document save)
   - `User.findByIdAndUpdate()` is called (used in profile update route)
   - `User.updateOne()` is called
   - `User.updateMany()` is called

2. **Change Detection**: The hooks detect which profile fields changed (name, avatar, email) and only process updates when these fields are modified.

3. **Service Layer**: The `userUpdateService.js` handles the update logic. Currently, since all models use references, no additional updates are needed - the populate() mechanism automatically reflects changes.

### Files Modified

1. **`backend/src/models/User.js`**
   - Added pre-hook to capture update data before `findByIdAndUpdate`
   - Added post-save hook for direct document saves
   - Added post-update hooks for `findByIdAndUpdate`, `updateOne`, and `updateMany`
   - All hooks call `handleUserProfileUpdate()` service

2. **`backend/src/services/userUpdateService.js`** (new file)
   - Service to handle user profile updates
   - Currently optimized for reference-based architecture (no denormalized data)
   - Ready for future extensibility (caching, events, denormalized data)

### Collections That Reference Users

- **Projects**: `members` array contains user references with roles
- **Tasks**: `assignee`, `assignees`, and `attachments.uploadedBy` reference users
- **Comments**: `author` and `recipients` reference users
- **ChatMessages**: `sender` references users
- **Notifications**: `user` references users

All of these use ObjectId references, so changes are automatically reflected via `populate()`.

### Testing

To test the feature:

1. **Update a user's profile** via the `/api/user/profile` endpoint:
   ```bash
   PATCH /api/user/profile
   {
     "name": "New Name",
     "avatar": "new-avatar-url"
   }
   ```

2. **Verify changes are reflected**:
   - Check project members list - should show new name/avatar
   - Check task assignees - should show new name/avatar
   - Check comments - should show new name/avatar
   - Check chat messages - should show new name
   - Check dashboard - should show updated user info

3. **Frontend**: After updating profile, reload or re-fetch data to see changes reflected everywhere.

### Performance Considerations

- **No Full Collection Scans**: Since we use ObjectId references with indexes, updates are efficient
- **Optimized Hooks**: Hooks only process when profile fields actually change
- **Future-Proof**: Service layer is ready for caching invalidation or denormalized data if needed

### Future Extensibility

The `userUpdateService.js` can be extended to:
- Invalidate Redis/cache entries for user-related data
- Emit Socket.IO events for real-time updates
- Update denormalized user data if added to collections in the future
- Send notifications about profile changes

### Example: Adding Denormalized Data Support

If you later add denormalized user data to collections, you can update `handleUserProfileUpdate()`:

```javascript
// Example: Update denormalized user data in projects
if (updatedFields.name || updatedFields.avatar) {
  await Project.updateMany(
    { 'members.user': userId },
    { 
      $set: {
        'members.$[elem].userName': updatedFields.name,
        'members.$[elem].userAvatar': updatedFields.avatar
      }
    },
    { arrayFilters: [{ 'elem.user': userId }] }
  );
}
```

## Summary

✅ **Automatic Updates**: Profile changes automatically trigger middleware hooks
✅ **Optimized**: Only processes when profile fields actually change
✅ **No Full Scans**: Uses indexed ObjectId references for efficiency
✅ **Future-Proof**: Service layer ready for extensibility
✅ **Consistent**: All collections automatically reflect changes via populate()

The feature is fully implemented and ready to use!

