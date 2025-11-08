import mongoose from 'mongoose';

const memberSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    role: { type: String, enum: ['owner', 'admin', 'member'], default: 'member' },
  },
  { _id: false }
);

const projectSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    description: { type: String },
    deadline: { type: Date },
    members: { type: [memberSchema], default: [] },
  },
  { timestamps: true }
);

// Virtual leadId convenience (owner is the lead)
projectSchema.virtual('leadId').get(function () {
  const owner = this.members.find((m) => m.role === 'owner');
  return owner ? String(owner.user) : null;
});

export const Project = mongoose.model('Project', projectSchema);
