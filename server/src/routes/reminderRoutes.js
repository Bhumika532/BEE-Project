import express from 'express';
import {
  getReminders,
  getReminderById,
  createReminder,
  updateReminder,
  toggleReminderStatus,
  deleteReminder,
} from '../controllers/reminderController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validateReminder } from '../middleware/validators.js';

const router = express.Router();

router.use(protect);

router
  .route('/')
  .get(getReminders)
  .post(validateReminder, createReminder);

router
  .route('/:id')
  .get(getReminderById)
  .put(updateReminder)
  .delete(deleteReminder);

router.patch('/:id/status', toggleReminderStatus);

export default router;
