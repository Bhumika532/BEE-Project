/**
 * Validation and sanitization middleware for Contact creation & update
 */
export const validateContact = (req, res, next) => {
  const { firstName, email, phone, category } = req.body;
  const errors = [];
  const isUpdate = req.method === 'PUT';

  // Trim string inputs
  if (req.body.firstName) req.body.firstName = req.body.firstName.trim();
  if (req.body.lastName) req.body.lastName = req.body.lastName.trim();
  if (req.body.email) req.body.email = req.body.email.trim().toLowerCase();
  if (req.body.phone) req.body.phone = req.body.phone.trim();
  if (req.body.company) req.body.company = req.body.company.trim();
  if (req.body.jobTitle) req.body.jobTitle = req.body.jobTitle.trim();
  if (req.body.notes) req.body.notes = req.body.notes.trim();

  // Validate required fields (on POST or when explicitly present in PUT)
  if (!isUpdate || firstName !== undefined) {
    if (!firstName || firstName.length < 2) {
      errors.push('First name is required and must be at least 2 characters.');
    }
  }

  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  if (!isUpdate || email !== undefined) {
    if (!email || !emailRegex.test(email)) {
      errors.push('A valid email address is required (e.g., name@domain.com).');
    }
  }

  if (!isUpdate || phone !== undefined) {
    if (!phone || phone.length < 7) {
      errors.push('Phone number is required and must be at least 7 characters.');
    }
  }

  const validCategories = ['Work', 'Personal', 'Client', 'Other'];
  if (category && !validCategories.includes(category)) {
    errors.push(`Category must be one of: ${validCategories.join(', ')}.`);
  }

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors,
    });
  }

  next();
};
