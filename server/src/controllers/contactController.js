import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { Parser } from 'json2csv';
import { parse } from 'csv-parse/sync';
import Contact from '../models/Contact.js';
import Note from '../models/Note.js';
import Reminder from '../models/Reminder.js';
import { findDuplicateContact } from '../utils/duplicateDetector.js';
import AppError from '../utils/AppError.js';
import { invalidateDashboardCache } from '../config/redis.js';
import { saveAvatarBuffer, deleteAvatarByPath } from '../utils/avatarStorage.js';

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * @desc   Get all contacts belonging to the authenticated user (with search, category, favorite filter & pagination)
 * @route  GET /api/contacts
 * @access Private
 */
export const getContacts = async (req, res, next) => {
  try {
    const { search, category, favorite, page, limit, sort } = req.query;

    // Enforce strict user ownership: only fetch contacts for logged-in user
    const query = { user: req.user._id };

    // Filter by category if provided and not 'All'
    if (category && category !== 'All') {
      query.category = category;
    }

    // Filter by favorite
    if (favorite === 'true') {
      query.isFavorite = true;
    }

    // Search keyword in firstName, lastName, email, phone, or company
    if (search && search.trim() !== '') {
      const searchRegex = new RegExp(escapeRegex(search.trim()), 'i');
      query.$and = [
        {
          $or: [
            { firstName: searchRegex },
            { lastName: searchRegex },
            { email: searchRegex },
            { phone: searchRegex },
            { company: searchRegex },
          ],
        },
      ];
    }

    // Sorting logic
    let sortOptions = { createdAt: -1 };
    if (sort) {
      switch (sort) {
        case 'name-asc':
          sortOptions = { firstName: 1, lastName: 1 };
          break;
        case 'name-desc':
          sortOptions = { firstName: -1, lastName: -1 };
          break;
        case 'company':
          sortOptions = { company: 1, firstName: 1 };
          break;
        case 'category':
          sortOptions = { category: 1, firstName: 1 };
          break;
        case 'newest':
        default:
          sortOptions = { createdAt: -1 };
          break;
      }
    }

    const total = await Contact.countDocuments(query);

    let queryBuilder = Contact.find(query).sort(sortOptions);

    // Optional server-side pagination (CE-2 requirement)
    const pageNum = parseInt(page, 10);
    const limitNum = parseInt(limit, 10);
    const isPaginated = !isNaN(pageNum) && pageNum > 0 && !isNaN(limitNum) && limitNum > 0;

    if (isPaginated) {
      const skip = (pageNum - 1) * limitNum;
      queryBuilder = queryBuilder.skip(skip).limit(limitNum);
    }

    const contacts = await queryBuilder;

    res.status(200).json({
      success: true,
      count: contacts.length,
      pagination: isPaginated
        ? {
            total,
            page: pageNum,
            limit: limitNum,
            totalPages: Math.ceil(total / limitNum),
            hasNextPage: pageNum * limitNum < total,
            hasPrevPage: pageNum > 1,
          }
        : undefined,
      data: contacts,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc   Get single contact by ID (with ownership check)
 * @route  GET /api/contacts/:id
 * @access Private
 */
export const getContactById = async (req, res, next) => {
  try {
    const contact = await Contact.findOne({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!contact) {
      return res.status(404).json({
        success: false,
        message: 'Contact not found or you do not have permission to access it.',
      });
    }

    res.status(200).json({
      success: true,
      data: contact,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc   Check if a contact with matching email or phone already exists
 * @route  GET /api/contacts/check-duplicate
 * @access Private
 */
export const checkDuplicateContact = async (req, res, next) => {
  try {
    const { email, phone, excludeId } = req.query;
    const result = await findDuplicateContact({
      userId: req.user._id,
      email,
      phone,
      excludeId: excludeId || null,
    });

    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc   Create a new contact owned by the authenticated user
 * @route  POST /api/contacts
 * @access Private
 */
export const createContact = async (req, res, next) => {
  try {
    // Check for duplicate email or phone if not explicitly bypassed
    if (!req.body.allowDuplicate) {
      const duplicate = await findDuplicateContact({
        userId: req.user._id,
        email: req.body.email,
        phone: req.body.phone,
      });

      if (duplicate.isDuplicate) {
        return res.status(409).json({
          success: false,
          isDuplicate: true,
          matchField: duplicate.matchField,
          duplicateContact: duplicate.duplicateContact,
          message: `A contact with this ${duplicate.matchField} already exists: ${duplicate.duplicateContact.firstName} ${duplicate.duplicateContact.lastName || ''}.`,
        });
      }
    }

    // Automatically bind the new contact to the authenticated user's ID
    req.body.user = req.user._id;

    const newContact = await Contact.create(req.body);
    await invalidateDashboardCache(req.user._id);

    res.status(201).json({
      success: true,
      message: 'Contact created successfully',
      data: newContact,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc   Update contact by ID (with ownership check)
 * @route  PUT /api/contacts/:id
 * @access Private
 */
export const updateContact = async (req, res, next) => {
  try {
    const contact = await Contact.findOne({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!contact) {
      return res.status(404).json({
        success: false,
        message: 'Contact not found or you do not have permission to update it.',
      });
    }

    // Check for duplicate on other contacts if not explicitly bypassed
    if (!req.body.allowDuplicate) {
      const duplicate = await findDuplicateContact({
        userId: req.user._id,
        email: req.body.email || contact.email,
        phone: req.body.phone || contact.phone,
        excludeId: req.params.id,
      });

      if (duplicate.isDuplicate) {
        return res.status(409).json({
          success: false,
          isDuplicate: true,
          matchField: duplicate.matchField,
          duplicateContact: duplicate.duplicateContact,
          message: `Another contact with this ${duplicate.matchField} already exists: ${duplicate.duplicateContact.firstName} ${duplicate.duplicateContact.lastName || ''}.`,
        });
      }
    }

    // Assign updated fields
    Object.assign(contact, req.body);
    // Ensure ownership cannot be transferred
    contact.user = req.user._id;

    const updatedContact = await contact.save();
    await invalidateDashboardCache(req.user._id);

    res.status(200).json({
      success: true,
      message: 'Contact updated successfully',
      data: updatedContact,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc   Delete contact by ID (with ownership check and cascade note/reminder cleanup)
 * @route  DELETE /api/contacts/:id
 * @access Private
 */
export const deleteContact = async (req, res, next) => {
  try {
    const contact = await Contact.findOneAndDelete({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!contact) {
      return res.status(404).json({
        success: false,
        message: 'Contact not found or you do not have permission to delete it.',
      });
    }

    // Cascade delete associated notes and reminders belonging to this user & contact
    await Note.deleteMany({ contact: req.params.id, user: req.user._id });
    await Reminder.deleteMany({ contact: req.params.id, user: req.user._id });

    // Clean up uploaded avatar image if exists (GridFS + local disk)
    await deleteAvatarByPath(contact.avatar);

    await invalidateDashboardCache(req.user._id);

    res.status(200).json({
      success: true,
      message: 'Contact deleted successfully',
      data: {},
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc   Toggle favorite status (with ownership check)
 * @route  PATCH /api/contacts/:id/favorite
 * @access Private
 */
export const toggleFavorite = async (req, res, next) => {
  try {
    const contact = await Contact.findOne({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!contact) {
      return res.status(404).json({
        success: false,
        message: 'Contact not found or you do not have permission to modify it.',
      });
    }

    await contact.toggleFavorite();
    await invalidateDashboardCache(req.user._id);

    res.status(200).json({
      success: true,
      message: `Contact ${contact.isFavorite ? 'marked as favorite' : 'removed from favorites'}`,
      data: contact,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc   Upload contact profile picture (CE-2 Multer Integration)
 * @route  POST /api/contacts/:id/avatar
 * @access Private
 */
export const uploadContactAvatar = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Please choose an image file to upload.',
      });
    }

    const contact = await Contact.findOne({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!contact) {
      return res.status(404).json({
        success: false,
        message: 'Contact not found.',
      });
    }

    // Remove old avatar file if present
    await deleteAvatarByPath(contact.avatar);

    // Store persistently in MongoDB GridFS (or disk fallback in offline tests)
    const avatarWebPath = await saveAvatarBuffer({
      buffer: req.file.buffer,
      mimetype: req.file.mimetype,
      originalname: req.file.originalname,
    });
    contact.avatar = avatarWebPath;
    await contact.save();
    await invalidateDashboardCache(req.user._id);

    res.status(200).json({
      success: true,
      message: 'Profile picture uploaded successfully',
      avatar: avatarWebPath,
      data: contact,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc   Remove contact profile picture
 * @route  DELETE /api/contacts/:id/avatar
 * @access Private
 */
export const removeContactAvatar = async (req, res, next) => {
  try {
    const contact = await Contact.findOne({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!contact) {
      return res.status(404).json({
        success: false,
        message: 'Contact not found.',
      });
    }

    await deleteAvatarByPath(contact.avatar);

    contact.avatar = '';
    await contact.save();
    await invalidateDashboardCache(req.user._id);

    res.status(200).json({
      success: true,
      message: 'Profile picture removed successfully',
      data: contact,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc   Export user's contacts to CSV (CE-2 json2csv)
 * @route  GET /api/contacts/export/csv
 * @access Private
 */
export const exportContactsCsv = async (req, res, next) => {
  try {
    const contacts = await Contact.find({ user: req.user._id }).sort({ firstName: 1 });

    const fields = [
      { label: 'First Name', value: 'firstName' },
      { label: 'Last Name', value: 'lastName' },
      { label: 'Email', value: 'email' },
      { label: 'Phone', value: 'phone' },
      { label: 'Company', value: 'company' },
      { label: 'Job Title', value: 'jobTitle' },
      { label: 'Category', value: 'category' },
      { label: 'Favorite', value: 'isFavorite' },
      { label: 'City', value: 'address.city' },
      { label: 'State', value: 'address.state' },
      { label: 'Country', value: 'address.country' },
      { label: 'Notes', value: 'notes' },
      { label: 'Created At', value: 'createdAt' },
    ];

    const json2csvParser = new Parser({ fields });
    const csvData = json2csvParser.parse(contacts);

    const filename = `contacts_export_${new Date().toISOString().split('T')[0]}.csv`;

    res.header('Content-Type', 'text/csv');
    res.attachment(filename);
    return res.send(csvData);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc   Import contacts from uploaded CSV file (CE-2 csv-parse)
 * @route  POST /api/contacts/import/csv
 * @access Private
 */
export const importContactsCsv = async (req, res, next) => {
  try {
    if (!req.file || !req.file.buffer) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid CSV file to import.',
      });
    }

    const csvContent = req.file.buffer.toString('utf-8');
    const records = parse(csvContent, {
      columns: true,
      skip_empty_lines: true,
      trim: true,
    });

    if (!records || records.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'The uploaded CSV file is empty or formatted incorrectly.',
      });
    }

    let importedCount = 0;
    let skippedCount = 0;
    const errors = [];

    for (let i = 0; i < records.length; i++) {
      const row = records[i];

      // Support common CSV header aliases
      const firstName = row['First Name'] || row.firstName || row.name || '';
      const lastName = row['Last Name'] || row.lastName || '';
      const email = (row['Email'] || row.email || '').toLowerCase().trim();
      const phone = row['Phone'] || row.phone || '';
      const company = row['Company'] || row.company || '';
      const jobTitle = row['Job Title'] || row.jobTitle || row['Role'] || '';
      const category = ['Work', 'Personal', 'Client', 'Other'].includes(row['Category'] || row.category)
        ? row['Category'] || row.category
        : 'Work';
      const isFavorite = row['Favorite'] === 'true' || row.isFavorite === 'true';
      const notes = row['Notes'] || row.notes || '';

      if (!firstName || !email || !phone) {
        skippedCount++;
        errors.push(`Row ${i + 1}: Missing required fields (Name, Email, or Phone)`);
        continue;
      }

      // Check if duplicate already exists for this user
      const existing = await Contact.findOne({
        user: req.user._id,
        $or: [{ email }, { phone }],
      });

      if (existing) {
        skippedCount++;
        continue;
      }

      await Contact.create({
        user: req.user._id,
        firstName,
        lastName,
        email,
        phone,
        company,
        jobTitle,
        category,
        isFavorite,
        notes,
      });

      importedCount++;
    }

    if (importedCount > 0) {
      await invalidateDashboardCache(req.user._id);
    }

    res.status(200).json({
      success: true,
      message: `Successfully imported ${importedCount} contacts (${skippedCount} duplicates or invalid rows skipped).`,
      importedCount,
      skippedCount,
      errors: errors.slice(0, 5), // return first 5 sample errors if any
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc   Optional: Claim unassigned legacy contacts into the current account
 * @route  POST /api/contacts/claim-legacy
 * @access Private
 */
export const claimLegacyContacts = async (req, res, next) => {
  try {
    const unassignedCount = await Contact.countDocuments({
      $or: [{ user: null }, { user: { $exists: false } }],
    });

    if (unassignedCount === 0) {
      return res.status(200).json({
        success: true,
        message: 'No unassigned legacy contacts found.',
        count: 0,
      });
    }

    const result = await Contact.updateMany(
      { $or: [{ user: null }, { user: { $exists: false } }] },
      { $set: { user: req.user._id } }
    );

    if (result.modifiedCount > 0) {
      await invalidateDashboardCache(req.user._id);
    }

    res.status(200).json({
      success: true,
      message: `Successfully migrated ${result.modifiedCount} legacy contacts into your account!`,
      count: result.modifiedCount,
    });
  } catch (error) {
    next(error);
  }
};
