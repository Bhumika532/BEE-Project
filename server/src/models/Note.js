import mongoose from 'mongoose';

const noteSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Note must belong to a user'],
      index: true,
    },
    contact: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Contact',
      required: [true, 'Note must be linked to a contact'],
      index: true,
    },
    content: {
      type: String,
      required: [true, 'Note content is required'],
      trim: true,
      maxlength: [1000, 'Note cannot exceed 1000 characters'],
    },
  },
  {
    timestamps: true,
  }
);

// Compound index for fast retrieval of notes by contact and user
noteSchema.index({ user: 1, contact: 1, createdAt: -1 });

const Note = mongoose.model('Note', noteSchema);

export default Note;
