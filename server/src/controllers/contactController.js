import Contact from '../models/Contact.js';
import Note from '../models/Note.js';
import Reminder from '../models/Reminder.js';
import { findDuplicateContact } from '../utils/duplicateDetector.js';

/**
 * @desc   Get all contacts belonging to the authenticated user
 * @route  GET /api/contacts
 * @access Private
 */
export const getContacts = async (req, res, next) => {
  try {
    const { search, category, favorite } = req.query;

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
      const searchRegex = new RegExp(search.trim(), 'i');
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

    const contacts = await Contact.find(query).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: contacts.length,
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

    contact.isFavorite = !contact.isFavorite;
    await contact.save();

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
 * @desc   Optional: Claim unassigned legacy contacts into the current account
 * @route  POST /api/contacts/claim-legacy
 * @access Private
 */
export const claimLegacyContacts = async (req, res, next) => {
  try {
    // Find contacts with no user attached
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

    // Associate unassigned contacts with the requesting authenticated user
    const result = await Contact.updateMany(
      { $or: [{ user: null }, { user: { $exists: false } }] },
      { $set: { user: req.user._id } }
    );

    res.status(200).json({
      success: true,
      message: `Successfully migrated ${result.modifiedCount} legacy contacts into your account!`,
      count: result.modifiedCount,
    });
  } catch (error) {
    next(error);
  }
};
