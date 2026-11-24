import Contact from '../models/Contact.js';
import Reminder from '../models/Reminder.js';

/**
 * @desc   Get comprehensive real dashboard statistics and recent records for authenticated user
 * @route  GET /api/dashboard/stats
 * @access Private
 */
export const getDashboardStats = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const now = new Date();

    // 1. Total Contacts count
    const totalContactsPromise = Contact.countDocuments({ user: userId });

    // 2. Favorites count
    const favoriteContactsPromise = Contact.countDocuments({ user: userId, isFavorite: true });

    // 3. Upcoming Follow-ups count (Pending & due in the future)
    const upcomingCountPromise = Reminder.countDocuments({
      user: userId,
      status: 'Pending',
      dueDate: { $gte: now },
    });

    // 4. Overdue Follow-ups count (Pending & due in the past)
    const overdueCountPromise = Reminder.countDocuments({
      user: userId,
      status: 'Pending',
      dueDate: { $lt: now },
    });

    // 5. Five most recently added contacts
    const recentContactsPromise = Contact.find({ user: userId })
      .sort({ createdAt: -1 })
      .limit(5);

    // 6. Upcoming / Pending Reminders list (sorted by nearest due date)
    const pendingRemindersPromise = Reminder.find({
      user: userId,
      status: 'Pending',
    })
      .populate('contact', 'firstName lastName email phone company category')
      .sort({ dueDate: 1 })
      .limit(6);

    const [
      totalContacts,
      favoriteContacts,
      upcomingFollowUps,
      overdueFollowUps,
      recentContacts,
      pendingReminders,
    ] = await Promise.all([
      totalContactsPromise,
      favoriteContactsPromise,
      upcomingCountPromise,
      overdueCountPromise,
      recentContactsPromise,
      pendingRemindersPromise,
    ]);

    res.status(200).json({
      success: true,
      data: {
        summary: {
          totalContacts,
          favoriteContacts,
          upcomingFollowUps,
          overdueFollowUps,
        },
        recentContacts,
        pendingReminders,
      },
    });
  } catch (error) {
    next(error);
  }
};
