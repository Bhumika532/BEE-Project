import mongoose from 'mongoose';

const reminderSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Reminder must belong to a user'],
      index: true,
    },
    contact: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Contact',
      required: [true, 'Reminder must be linked to a contact'],
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Reminder title or description is required'],
      trim: true,
      minlength: [2, 'Title must be at least 2 characters long'],
      maxlength: [200, 'Title cannot exceed 200 characters'],
    },
    dueDate: {
      type: Date,
      required: [true, 'Due date is required'],
      index: true,
    },
    status: {
      type: String,
      enum: {
        values: ['Pending', 'Completed'],
        message: '{VALUE} is not a valid reminder status',
      },
      default: 'Pending',
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

// Compound index for fast queries: user + status + dueDate
reminderSchema.index({ user: 1, status: 1, dueDate: 1 });

const Reminder = mongoose.model('Reminder', reminderSchema);

export default Reminder;
