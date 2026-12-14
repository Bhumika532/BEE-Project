import Reminder from '../models/Reminder.js';
import Contact from '../models/Contact.js';
import { invalidateDashboardCache } from '../config/redis.js';

/**
 * @desc   Get all reminders for authenticated user
 * @route  GET /api/reminders
 * @access Private
 */
export const getReminders = async (req, res, next) => {
  try {
    const { status, contactId, timeframe } = req.query;

    const query = { user: req.user._id };

    if (status && status !== 'All') {
      query.status = status;
    }

    if (contactId) {
      query.contact = contactId;
    }

    const now = new Date();
    if (timeframe === 'overdue') {
      query.dueDate = { $lt: now };
      if (!status) query.status = 'Pending';
    } else if (timeframe === 'upcoming') {
      query.dueDate = { $gte: now };
      if (!status) query.status = 'Pending';
    }

    const reminders = await Reminder.find(query)
      .populate('contact', 'firstName lastName email phone company category')
      .sort({ dueDate: 1 });

    res.status(200).json({
      success: true,
      count: reminders.length,
      data: reminders,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc   Get single reminder by ID
 * @route  GET /api/reminders/:id
 * @access Private
 */
export const getReminderById = async (req, res, next) => {
  try {
    const reminder = await Reminder.findOne({
      _id: req.params.id,
      user: req.user._id,
    }).populate('contact', 'firstName lastName email phone company category');

    if (!reminder) {
      return res.status(404).json({
        success: false,
        message: 'Reminder not found or you do not have permission to view it.',
      });
    }

    res.status(200).json({
      success: true,
      data: reminder,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc   Create a new reminder
 * @route  POST /api/reminders
 * @access Private
 */
export const createReminder = async (req, res, next) => {
  try {
    const contactId = req.body.contact || req.body.contactId;
    const { title, dueDate, status } = req.body;

    if (!contactId) {
      return res.status(400).json({
        success: false,
        message: 'Please associate this reminder with a contact.',
      });
    }

    if (!title || title.trim().length < 2) {
      return res.status(400).json({
        success: false,
        message: 'Reminder title must be at least 2 characters long.',
      });
    }

    if (!dueDate || isNaN(new Date(dueDate).getTime())) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid due date.',
      });
    }

    // Verify contact belongs to this user
    const contactExists = await Contact.findOne({
      _id: contactId,
      user: req.user._id,
    });

    if (!contactExists) {
      return res.status(404).json({
        success: false,
        message: 'Selected contact not found in your directory.',
      });
    }

    const newReminder = await Reminder.create({
      user: req.user._id,
      contact: contactId,
      title: title.trim(),
      dueDate: new Date(dueDate),
      status: status || 'Pending',
    });

    // Populate contact info for instant display
    await newReminder.populate('contact', 'firstName lastName email phone company category');
    await invalidateDashboardCache(req.user._id);

    res.status(201).json({
      success: true,
      message: 'Reminder scheduled successfully',
      data: newReminder,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc   Update a reminder
 * @route  PUT /api/reminders/:id
 * @access Private
 */
export const updateReminder = async (req, res, next) => {
  try {
    const contactId = req.body.contact || req.body.contactId;
    const { title, dueDate, status } = req.body;

    const reminder = await Reminder.findOne({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!reminder) {
      return res.status(404).json({
        success: false,
        message: 'Reminder not found or you do not have permission to modify it.',
      });
    }

    if (contactId && contactId !== String(reminder.contact)) {
      const contactExists = await Contact.findOne({
        _id: contactId,
        user: req.user._id,
      });
      if (!contactExists) {
        return res.status(404).json({
          success: false,
          message: 'Selected contact not found in your directory.',
        });
      }
      reminder.contact = contactId;
    }

    if (title !== undefined) {
      if (!title.trim() || title.trim().length < 2) {
        return res.status(400).json({
          success: false,
          message: 'Reminder title must be at least 2 characters long.',
        });
      }
      reminder.title = title.trim();
    }

    if (dueDate !== undefined) {
      if (isNaN(new Date(dueDate).getTime())) {
        return res.status(400).json({
          success: false,
          message: 'Please provide a valid due date.',
        });
      }
      reminder.dueDate = new Date(dueDate);
    }

    if (status !== undefined) {
      if (!['Pending', 'Completed'].includes(status)) {
        return res.status(400).json({
          success: false,
          message: 'Status must be Pending or Completed.',
        });
      }
      reminder.status = status;
    }

    const updated = await reminder.save();
    await updated.populate('contact', 'firstName lastName email phone company category');
    await invalidateDashboardCache(req.user._id);

    res.status(200).json({
      success: true,
      message: 'Reminder updated successfully',
      data: updated,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc   Toggle status of a reminder (Pending <-> Completed)
 * @route  PATCH /api/reminders/:id/status
 * @access Private
 */
export const toggleReminderStatus = async (req, res, next) => {
  try {
    const reminder = await Reminder.findOne({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!reminder) {
      return res.status(404).json({
        success: false,
        message: 'Reminder not found or you do not have permission to update it.',
      });
    }

    if (req.body.status) {
      reminder.status = req.body.status;
    } else {
      reminder.status = reminder.status === 'Pending' ? 'Completed' : 'Pending';
    }

    const updated = await reminder.save();
    await updated.populate('contact', 'firstName lastName email phone company category');
    await invalidateDashboardCache(req.user._id);

    res.status(200).json({
      success: true,
      message: `Reminder marked as ${updated.status}`,
      data: updated,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc   Delete a reminder
 * @route  DELETE /api/reminders/:id
 * @access Private
 */
export const deleteReminder = async (req, res, next) => {
  try {
    const reminder = await Reminder.findOneAndDelete({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!reminder) {
      return res.status(404).json({
        success: false,
        message: 'Reminder not found or you do not have permission to delete it.',
      });
    }

    await invalidateDashboardCache(req.user._id);

    res.status(200).json({
      success: true,
      message: 'Reminder deleted successfully',
      data: {},
    });
  } catch (error) {
    next(error);
  }
};
