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
} from '../controllers/contactController.js';
import noteRoutes from './noteRoutes.js';
import { validateContact } from '../middleware/validateContact.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

// Enforce authentication on all contact routes
router.use(protect);

// Pre-flight duplicate check endpoint (placed before /:id)
router.get('/check-duplicate', checkDuplicateContact);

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

export default router;
