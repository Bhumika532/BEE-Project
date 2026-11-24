import Contact from '../models/Contact.js';

/**
 * Normalizes phone numbers by extracting only digit characters.
 * @param {string} phone
 * @returns {string}
 */
export const normalizePhoneDigits = (phone) => {
  if (!phone) return '';
  return phone.replace(/\D/g, '');
};

/**
 * Detects if a contact already exists with the same email or phone for a given user.
 * Avoids false matches on phone numbers by requiring at least 7 digits.
 *
 * @param {Object} params
 * @param {string} params.userId - Authenticated user's ObjectId
 * @param {string} [params.email] - Email address to check
 * @param {string} [params.phone] - Phone number to check
 * @param {string} [params.excludeId] - Optional contact ID to exclude (e.g. during edit)
 * @returns {Promise<{ isDuplicate: boolean, matchField?: 'email' | 'phone' | 'both', duplicateContact?: Object }>}
 */
export const findDuplicateContact = async ({ userId, email, phone, excludeId = null }) => {
  if (!email && !phone) {
    return { isDuplicate: false };
  }

  const query = { user: userId };
  if (excludeId) {
    query._id = { $ne: excludeId };
  }

  const userContacts = await Contact.find(query).select('firstName lastName email phone company');

  const normalizedInputEmail = email ? email.trim().toLowerCase() : '';
  const normalizedInputPhoneDigits = normalizePhoneDigits(phone);

  for (const existing of userContacts) {
    const existingEmail = existing.email ? existing.email.trim().toLowerCase() : '';
    const existingPhoneDigits = normalizePhoneDigits(existing.phone);

    let emailMatches = false;
    let phoneMatches = false;

    // Email check (normalized trim + lowercase)
    if (normalizedInputEmail && existingEmail && normalizedInputEmail === existingEmail) {
      emailMatches = true;
    }

    // Phone check (careful comparison to avoid false positives)
    if (normalizedInputPhoneDigits.length >= 7 && existingPhoneDigits.length >= 7) {
      if (normalizedInputPhoneDigits === existingPhoneDigits) {
        phoneMatches = true;
      } else if (normalizedInputPhoneDigits.length >= 10 && existingPhoneDigits.length >= 10) {
        // Handle common national vs international prefix variations (e.g. +91 9876543210 vs 9876543210)
        const inputLast10 = normalizedInputPhoneDigits.slice(-10);
        const existingLast10 = existingPhoneDigits.slice(-10);
        if (inputLast10 === existingLast10) {
          phoneMatches = true;
        }
      }
    }

    if (emailMatches || phoneMatches) {
      return {
        isDuplicate: true,
        matchField: emailMatches && phoneMatches ? 'both' : emailMatches ? 'email' : 'phone',
        duplicateContact: {
          _id: existing._id,
          firstName: existing.firstName,
          lastName: existing.lastName || '',
          email: existing.email,
          phone: existing.phone,
          company: existing.company || '',
        },
      };
    }
  }

  return { isDuplicate: false };
};
