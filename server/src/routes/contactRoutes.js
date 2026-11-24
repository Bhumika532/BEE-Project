import express from 'express';
import {
  getContacts,
  getContactById,
  createContact,
  updateContact,
  deleteContact,
  toggleFavorite,
  claimLegacyContacts,
  checkDuplicateContact,
  uploadContactAvatar,
  removeContactAvatar,
  exportContactsCsv,
  importContactsCsv,
} from '../controllers/contactController.js';
import noteRoutes from './noteRoutes.js';
import { validateContact } from '../middleware/validators.js';
import { protect } from '../middleware/authMiddleware.js';
import { uploadAvatar, uploadCsv } from '../middleware/uploadMiddleware.js';

const router = express.Router();

// Enforce authentication on all contact routes
router.use(protect);

// Pre-flight duplicate check endpoint (placed before /:id)
router.get('/check-duplicate', checkDuplicateContact);

// CE-2: CSV Export & Import endpoints (placed before /:id)
router.get('/export/csv', exportContactsCsv);
router.post('/import/csv', uploadCsv.single('file'), importContactsCsv);

// Mount contact notes sub-resource router
router.use('/:contactId/notes', noteRoutes);

// Base collection routes
router
  .route('/')
  .get(getContacts)
  .post(validateContact, createContact);

// Legacy contact migration route (only claims on explicit request)
router.post('/claim-legacy', claimLegacyContacts);

// Individual resource routes (enforces ownership)
router
  .route('/:id')
  .get(getContactById)
  .put(validateContact, updateContact)
  .delete(deleteContact);

// Quick action route: Toggle favorite
router.patch('/:id/favorite', toggleFavorite);

// CE-2: Contact profile picture upload & delete routes
router
  .route('/:id/avatar')
  .post(uploadAvatar.single('avatar'), uploadContactAvatar)
  .delete(removeContactAvatar);

export default router;
