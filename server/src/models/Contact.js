import mongoose from 'mongoose';
import Note from './Note.js';
import Reminder from './Reminder.js';

/**
 * Address subdocument schema (Mongoose Embedded Document - CE-2 requirement)
 */
const addressSchema = new mongoose.Schema(
  {
    street: { type: String, trim: true, default: '', maxlength: 100 },
    city: { type: String, trim: true, default: '', maxlength: 50 },
    state: { type: String, trim: true, default: '', maxlength: 50 },
    zip: { type: String, trim: true, default: '', maxlength: 20 },
    country: { type: String, trim: true, default: '', maxlength: 50 },
  },
  { _id: false }
);

/**
 * Social Links subdocument schema (Mongoose Embedded Document)
 */
const socialLinksSchema = new mongoose.Schema(
  {
    linkedin: { type: String, trim: true, default: '' },
    twitter: { type: String, trim: true, default: '' },
    github: { type: String, trim: true, default: '' },
    website: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

/**
 * Contact Schema (CE-2 Specification: Schemas, Validation, Virtuals, Indexes, Middleware, Statics & Methods)
 */
const contactSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: false, // Optional for backward compatibility with legacy seed data
      index: true,
    },
    firstName: {
      type: String,
      required: [true, 'First name is required'],
      trim: true,
      minlength: [2, 'First name must be at least 2 characters long'],
      maxlength: [50, 'First name cannot exceed 50 characters'],
    },
    lastName: {
      type: String,
      trim: true,
      default: '',
      maxlength: [50, 'Last name cannot exceed 50 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email address is required'],
      trim: true,
      lowercase: true,
      match: [
        /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/,
        'Please provide a valid email address',
      ],
    },
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      trim: true,
      minlength: [7, 'Phone number must be at least 7 characters'],
      maxlength: [20, 'Phone number cannot exceed 20 characters'],
    },
    company: {
      type: String,
      trim: true,
      default: '',
      maxlength: [100, 'Company name cannot exceed 100 characters'],
    },
    jobTitle: {
      type: String,
      trim: true,
      default: '',
      maxlength: [100, 'Job title cannot exceed 100 characters'],
    },
    category: {
      type: String,
      enum: {
        values: ['Work', 'Personal', 'Client', 'Other'],
        message: '{VALUE} is not a supported category',
      },
      default: 'Work',
      index: true,
    },
    isFavorite: {
      type: Boolean,
      default: false,
      index: true,
    },
    avatar: {
      type: String,
      default: '', // Stores relative path: e.g. /uploads/avatars/contact-123.jpg
    },
    address: {
      type: addressSchema,
      default: () => ({}),
    },
    socialLinks: {
      type: socialLinksSchema,
      default: () => ({}),
    },
    tags: {
      type: [String],
      default: [],
    },
    notes: {
      type: String,
      trim: true,
      default: '',
      maxlength: [1000, 'Notes cannot exceed 1000 characters'],
    },
  },
  {
    timestamps: true, // Automatically manages createdAt and updatedAt
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// ----------------------------------------------------
// CE-2: Compound Indexes for Optimal Query Performance
// ----------------------------------------------------
contactSchema.index({ user: 1, email: 1 });
contactSchema.index({ user: 1, isFavorite: 1 });
contactSchema.index({ user: 1, category: 1 });
contactSchema.index({ user: 1, createdAt: -1 });
contactSchema.index({
  user: 1,
  firstName: 'text',
  lastName: 'text',
  company: 'text',
  email: 'text',
});

// ----------------------------------------------------
// CE-2: Mongoose Virtuals
// ----------------------------------------------------
// 1. Computed Virtual for full name
contactSchema.virtual('fullName').get(function () {
  const first = this.firstName || '';
  const last = this.lastName || '';
  return `${first} ${last}`.trim() || 'Unnamed Contact';
});

// 2. Virtual Populate for associated Notes
contactSchema.virtual('notesList', {
  ref: 'Note',
  localField: '_id',
  foreignField: 'contact',
});

// 3. Virtual Populate for associated Follow-Up Reminders
contactSchema.virtual('remindersList', {
  ref: 'Reminder',
  localField: '_id',
  foreignField: 'contact',
});

// ----------------------------------------------------
// CE-2: Mongoose Middleware (Hooks)
// ----------------------------------------------------
// Document Pre-Save Middleware: Clean and format data
contactSchema.pre('save', function (next) {
  if (this.tags && Array.isArray(this.tags)) {
    // Deduplicate and trim tags
    this.tags = [...new Set(this.tags.map((t) => t.trim()).filter(Boolean))];
  }
  next();
});

// Query Pre-Remove Middleware: Cascade delete related Notes & Reminders
contactSchema.pre('findOneAndDelete', async function (next) {
  try {
    const docToDel = await this.model.findOne(this.getQuery());
    if (docToDel) {
      await Promise.all([
        Note.deleteMany({ contact: docToDel._id }),
        Reminder.deleteMany({ contact: docToDel._id }),
      ]);
    }
    next();
  } catch (err) {
    next(err);
  }
});

// ----------------------------------------------------
// CE-2: Mongoose Static Methods
// ----------------------------------------------------
// Static method: Find contacts by category for a user
contactSchema.statics.findByCategory = function (userId, category) {
  return this.find({ user: userId, category }).sort({ createdAt: -1 });
};

// Static method: Aggregate category statistics using MongoDB aggregation
contactSchema.statics.getCategoryStats = function (userId) {
  return this.aggregate([
    { $match: { user: new mongoose.Types.ObjectId(userId) } },
    {
      $group: {
        _id: '$category',
        count: { $sum: 1 },
      },
    },
    { $sort: { count: -1 } },
  ]);
};

// ----------------------------------------------------
// CE-2: Mongoose Instance Methods
// ----------------------------------------------------
// Instance method: Toggle favorite status cleanly
contactSchema.methods.toggleFavorite = async function () {
  this.isFavorite = !this.isFavorite;
  return this.save();
};

const Contact = mongoose.model('Contact', contactSchema);

export default Contact;
