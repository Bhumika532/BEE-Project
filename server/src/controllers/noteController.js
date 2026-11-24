import Note from '../models/Note.js';
import Contact from '../models/Contact.js';

/**
 * Helper to verify that a contact exists and is owned by the authenticated user.
 */
const verifyContactOwnership = async (contactId, userId) => {
  return await Contact.findOne({ _id: contactId, user: userId });
};

/**
 * @desc   Get all notes for a specific contact
 * @route  GET /api/contacts/:contactId/notes
 * @access Private
 */
export const getContactNotes = async (req, res, next) => {
  try {
    const { contactId } = req.params;

    const contact = await verifyContactOwnership(contactId, req.user._id);
    if (!contact) {
      return res.status(404).json({
        success: false,
        message: 'Contact not found or you do not have permission to view its notes.',
      });
    }

    const notes = await Note.find({
      contact: contactId,
      user: req.user._id,
    }).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: notes.length,
      data: notes,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc   Add a new note to a contact
 * @route  POST /api/contacts/:contactId/notes
 * @access Private
 */
export const createContactNote = async (req, res, next) => {
  try {
    const { contactId } = req.params;
    const { content } = req.body;

    if (!content || !content.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Note content cannot be empty.',
      });
    }

    const contact = await verifyContactOwnership(contactId, req.user._id);
    if (!contact) {
      return res.status(404).json({
        success: false,
        message: 'Contact not found or you do not have permission to add notes to it.',
      });
    }

    const newNote = await Note.create({
      user: req.user._id,
      contact: contactId,
      content: content.trim(),
    });

    res.status(201).json({
      success: true,
      message: 'Note added successfully',
      data: newNote,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc   Update a contact note
 * @route  PUT /api/contacts/:contactId/notes/:noteId
 * @access Private
 */
export const updateContactNote = async (req, res, next) => {
  try {
    const { contactId, noteId } = req.params;
    const { content } = req.body;

    if (!content || !content.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Note content cannot be empty.',
      });
    }

    const note = await Note.findOne({
      _id: noteId,
      contact: contactId,
      user: req.user._id,
    });

    if (!note) {
      return res.status(404).json({
        success: false,
        message: 'Note not found or you do not have permission to edit it.',
      });
    }

    note.content = content.trim();
    const updatedNote = await note.save();

    res.status(200).json({
      success: true,
      message: 'Note updated successfully',
      data: updatedNote,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc   Delete a contact note
 * @route  DELETE /api/contacts/:contactId/notes/:noteId
 * @access Private
 */
export const deleteContactNote = async (req, res, next) => {
  try {
    const { contactId, noteId } = req.params;

    const note = await Note.findOneAndDelete({
      _id: noteId,
      contact: contactId,
      user: req.user._id,
    });

    if (!note) {
      return res.status(404).json({
        success: false,
        message: 'Note not found or you do not have permission to delete it.',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Note deleted successfully',
      data: {},
    });
  } catch (error) {
    next(error);
  }
};
