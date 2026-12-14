import mongoose from 'mongoose';
import Contact from '../models/Contact.js';
import Reminder from '../models/Reminder.js';
import {
  getCache,
  setCache,
  getDashboardCacheKey,
} from '../config/redis.js';

/**
 * @desc   Get comprehensive real dashboard statistics and metrics for authenticated user
 *         (Real-time MongoDB Aggregation Pipeline with $facet, $group, $sort + optional Redis cache)
 * @route  GET /api/dashboard/stats
 * @access Private
 */
export const getDashboardStats = async (req, res, next) => {
  try {
    const cacheKey = getDashboardCacheKey(req.user._id);
    const cachedStats = await getCache(cacheKey);
    if (cachedStats) {
      res.set('X-Cache', 'HIT');
      return res.status(200).json({
        success: true,
        cached: true,
        data: cachedStats,
      });
    }

    const userId = new mongoose.Types.ObjectId(req.user._id);
    const now = new Date();

    // 1. Comprehensive MongoDB Aggregation Pipeline on Contacts
    const [contactAggregationResult] = await Contact.aggregate([
      { $match: { user: userId } },
      {
        $facet: {
          total: [{ $count: 'count' }],
          favorites: [{ $match: { isFavorite: true } }, { $count: 'count' }],
          categoryStats: [
            {
              $group: {
                _id: '$category',
                count: { $sum: 1 },
              },
            },
            { $sort: { count: -1 } },
          ],
          recent: [{ $sort: { createdAt: -1 } }, { $limit: 5 }],
          monthlyActivity: [
            {
              $group: {
                _id: {
                  month: { $month: '$createdAt' },
                  year: { $year: '$createdAt' },
                },
                count: { $sum: 1 },
              },
            },
            { $sort: { '_id.year': 1, '_id.month': 1 } },
            { $limit: 6 },
          ],
        },
      },
    ]);

    const totalContacts = contactAggregationResult?.total?.[0]?.count || 0;
    const favoriteContacts = contactAggregationResult?.favorites?.[0]?.count || 0;
    const rawCategories = contactAggregationResult?.categoryStats || [];
    const recentContacts = contactAggregationResult?.recent || [];
    const monthlyActivity = contactAggregationResult?.monthlyActivity || [];

    // Ensure all 4 categories are represented even if 0
    const categoriesList = ['Work', 'Personal', 'Client', 'Other'];
    const categoryStats = categoriesList.map((cat) => {
      const match = rawCategories.find((c) => c._id === cat);
      const count = match ? match.count : 0;
      const percentage = totalContacts > 0 ? Math.round((count / totalContacts) * 100) : 0;
      return { category: cat, count, percentage };
    });

    // 2. Reminder metrics
    const upcomingCountPromise = Reminder.countDocuments({
      user: userId,
      status: 'Pending',
      dueDate: { $gte: now },
    });

    const overdueCountPromise = Reminder.countDocuments({
      user: userId,
      status: 'Pending',
      dueDate: { $lt: now },
    });

    const pendingRemindersPromise = Reminder.find({
      user: userId,
      status: 'Pending',
    })
      .populate('contact', 'firstName lastName email phone company category avatar')
      .sort({ dueDate: 1 })
      .limit(6);

    const [upcomingFollowUps, overdueFollowUps, pendingReminders] = await Promise.all([
      upcomingCountPromise,
      overdueCountPromise,
      pendingRemindersPromise,
    ]);

    const payload = {
      summary: {
        totalContacts,
        favoriteContacts,
        upcomingFollowUps,
        overdueFollowUps,
      },
      categoryStats,
      monthlyActivity,
      recentContacts,
      pendingReminders,
    };

    await setCache(cacheKey, payload, 60);
    res.set('X-Cache', 'MISS');

    res.status(200).json({
      success: true,
      cached: false,
      data: payload,
    });
  } catch (error) {
    next(error);
  }
};
