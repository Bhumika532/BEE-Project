import express from 'express';
import {
  getContactNotes,
  createContactNote,
  updateContactNote,
  deleteContactNote,
} from '../controllers/noteController.js';
import { protect } from '../middleware/authMiddleware.js';

// Merge params allows accessing :contactId from parent router
const router = express.Router({ mergeParams: true });

router.use(protect);

router
  .route('/')
  .get(getContactNotes)
  .post(createContactNote);

router
  .route('/:noteId')
  .put(updateContactNote)
  .delete(deleteContactNote);

export default router;
