import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { X, UserPlus, UserCheck, AlertCircle, AlertTriangle, ExternalLink } from 'lucide-react';
import contactService from '../api/contactService';

export const ContactFormModal = ({
  isOpen,
  onClose,
  onSubmitContact,
  initialData = null,
  isSubmitting = false,
}) => {
  const isEditMode = Boolean(initialData);
  const [duplicateWarning, setDuplicateWarning] = useState(null);
  const [isCheckingDuplicate, setIsCheckingDuplicate] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm({
    defaultValues: {
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      company: '',
      jobTitle: '',
      category: 'Work',
      city: '',
      state: '',
      country: '',
      tags: '',
      notes: '',
    },
  });

  // Populate or reset form values when modal opens or initialData changes
  useEffect(() => {
    setDuplicateWarning(null);
    if (initialData) {
      reset({
        firstName: initialData.firstName || '',
        lastName: initialData.lastName || '',
        email: initialData.email || '',
        phone: initialData.phone || '',
        company: initialData.company || '',
        jobTitle: initialData.jobTitle || '',
        category: initialData.category || 'Work',
        city: initialData.address?.city || '',
        state: initialData.address?.state || '',
        country: initialData.address?.country || '',
        tags: Array.isArray(initialData.tags) ? initialData.tags.join(', ') : '',
        notes: initialData.notes || '',
      });
    } else {
      reset({
        firstName: '',
        lastName: '',
        email: '',
        phone: '',
        company: '',
        jobTitle: '',
        category: 'Work',
        city: '',
        state: '',
        country: '',
        tags: '',
        notes: '',
      });
    }
  }, [initialData, reset, isOpen]);

  if (!isOpen) return null;

  const onFormSubmit = async (data) => {
    // If already confirmed to bypass or no duplicate, proceed
    if (duplicateWarning) {
      return;
    }

    try {
      setIsCheckingDuplicate(true);
      // Pre-flight check for duplicate email or phone for this user
      const checkRes = await contactService.checkDuplicate({
        email: data.email,
        phone: data.phone,
        excludeId: initialData?._id || undefined,
      });

      if (checkRes.isDuplicate) {
        setDuplicateWarning({
          matchField: checkRes.matchField,
          duplicateContact: checkRes.duplicateContact,
          pendingData: data,
        });
        setIsCheckingDuplicate(false);
        return;
      }
    } catch (err) {
      console.warn('Pre-flight duplicate check bypassed due to network error:', err);
    } finally {
      setIsCheckingDuplicate(false);
    }

    // Build formatted payload including CE-2 embedded address & tags
    const payload = {
      ...data,
      address: {
        city: data.city?.trim() || '',
        state: data.state?.trim() || '',
        country: data.country?.trim() || '',
      },
      tags: data.tags
        ? data.tags.split(',').map((t) => t.trim()).filter(Boolean)
        : [],
    };

    // Direct submit
    onSubmitContact(payload);
  };

  const handleForceSave = () => {
    if (!duplicateWarning) return;
    const rawData = duplicateWarning.pendingData;
    const payload = {
      ...rawData,
      address: {
        city: rawData.city?.trim() || '',
        state: rawData.state?.trim() || '',
        country: rawData.country?.trim() || '',
      },
      tags: rawData.tags
        ? rawData.tags.split(',').map((t) => t.trim()).filter(Boolean)
        : [],
      allowDuplicate: true,
    };
    setDuplicateWarning(null);
    onSubmitContact(payload);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-slate-100 transform transition-all animate-in fade-in duration-150">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              {isEditMode ? <UserCheck className="w-5 h-5" /> : <UserPlus className="w-5 h-5" />}
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                {isEditMode ? 'Edit Contact' : 'Add New Contact'}
              </h2>
              <p className="text-xs text-slate-500">
                {isEditMode ? 'Update existing contact details' : 'Store a new contact in MongoDB'}
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              setDuplicateWarning(null);
              onClose();
            }}
            className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Duplicate Contact Warning Banner */}
        {duplicateWarning && (
          <div className="mt-4 p-4 rounded-xl bg-amber-50 border border-amber-300 text-xs text-amber-900 space-y-3 animate-in fade-in">
            <div className="flex items-start space-x-2.5">
              <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-slate-900">
                  Potential Duplicate Contact Detected
                </p>
                <p className="mt-1 text-slate-700 leading-relaxed">
                  Another contact with this <span className="font-semibold">{duplicateWarning.matchField}</span> already exists in your directory:{' '}
                  <span className="font-bold text-slate-900">
                    {duplicateWarning.duplicateContact.firstName} {duplicateWarning.duplicateContact.lastName}
                  </span>{' '}
                  {duplicateWarning.duplicateContact.company && (
                    <span>({duplicateWarning.duplicateContact.company})</span>
                  )}
                  .
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-amber-200">
              <a
                href={`/contacts/${duplicateWarning.duplicateContact._id}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-white border border-amber-300 hover:bg-amber-100/50 text-slate-800 rounded-lg text-xs font-semibold transition"
              >
                <span>Review Existing Contact</span>
                <ExternalLink className="w-3 h-3 text-slate-500" />
              </a>
              <button
                type="button"
                onClick={handleForceSave}
                className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-semibold transition cursor-pointer shadow-2xs"
              >
                Save Anyway
              </button>
              <button
                type="button"
                onClick={() => setDuplicateWarning(null)}
                className="px-2.5 py-1.5 text-slate-600 hover:text-slate-900 text-xs font-medium cursor-pointer"
              >
                Change Details
              </button>
            </div>
          </div>
        )}

        {/* Form Body */}
        <form onSubmit={handleSubmit(onFormSubmit)} className="space-y-4 pt-4">
          {/* Name Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                First Name <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                {...register('firstName', {
                  required: 'First name is required',
                  minLength: { value: 2, message: 'Minimum 2 characters' },
                  maxLength: { value: 50, message: 'Maximum 50 characters' },
                })}
                placeholder="e.g. Aarav"
                className={`w-full px-3.5 py-2 border rounded-xl text-xs sm:text-sm transition focus:outline-none focus:ring-2 ${
                  errors.firstName
                    ? 'border-rose-400 bg-rose-50/50 focus:ring-rose-200'
                    : 'border-slate-200 bg-slate-50/70 focus:bg-white focus:ring-blue-500/20 focus:border-blue-500'
                }`}
              />
              {errors.firstName && (
                <p className="text-[11px] text-rose-500 mt-1 flex items-center space-x-1">
                  <AlertCircle className="w-3 h-3" />
                  <span>{errors.firstName.message}</span>
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Last Name
              </label>
              <input
                type="text"
                {...register('lastName', {
                  maxLength: { value: 50, message: 'Maximum 50 characters' },
                })}
                placeholder="e.g. Sharma"
                className="w-full px-3.5 py-2 border border-slate-200 bg-slate-50/70 focus:bg-white rounded-xl text-xs sm:text-sm transition focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              />
            </div>
          </div>

          {/* Email & Phone */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Email Address <span className="text-rose-500">*</span>
              </label>
              <input
                type="email"
                {...register('email', {
                  required: 'Email address is required',
                  pattern: {
                    value: /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/,
                    message: 'Enter a valid email (e.g. name@domain.com)',
                  },
                })}
                placeholder="name@example.com"
                className={`w-full px-3.5 py-2 border rounded-xl text-xs sm:text-sm font-mono transition focus:outline-none focus:ring-2 ${
                  errors.email
                    ? 'border-rose-400 bg-rose-50/50 focus:ring-rose-200'
                    : 'border-slate-200 bg-slate-50/70 focus:bg-white focus:ring-blue-500/20 focus:border-blue-500'
                }`}
              />
              {errors.email && (
                <p className="text-[11px] text-rose-500 mt-1 flex items-center space-x-1">
                  <AlertCircle className="w-3 h-3" />
                  <span>{errors.email.message}</span>
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Phone Number <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                {...register('phone', {
                  required: 'Phone number is required',
                  minLength: { value: 7, message: 'Minimum 7 digits' },
                  maxLength: { value: 20, message: 'Maximum 20 digits' },
                })}
                placeholder="+91 98765 43210"
                className={`w-full px-3.5 py-2 border rounded-xl text-xs sm:text-sm font-mono transition focus:outline-none focus:ring-2 ${
                  errors.phone
                    ? 'border-rose-400 bg-rose-50/50 focus:ring-rose-200'
                    : 'border-slate-200 bg-slate-50/70 focus:bg-white focus:ring-blue-500/20 focus:border-blue-500'
                }`}
              />
              {errors.phone && (
                <p className="text-[11px] text-rose-500 mt-1 flex items-center space-x-1">
                  <AlertCircle className="w-3 h-3" />
                  <span>{errors.phone.message}</span>
                </p>
              )}
            </div>
          </div>

          {/* Company & Job Title */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Company / Organization
              </label>
              <input
                type="text"
                {...register('company')}
                placeholder="e.g. TechCorp Solutions"
                className="w-full px-3.5 py-2 border border-slate-200 bg-slate-50/70 focus:bg-white rounded-xl text-xs sm:text-sm transition focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Job Title
              </label>
              <input
                type="text"
                {...register('jobTitle')}
                placeholder="e.g. Senior Software Engineer"
                className="w-full px-3.5 py-2 border border-slate-200 bg-slate-50/70 focus:bg-white rounded-xl text-xs sm:text-sm transition focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              />
            </div>
          </div>

          {/* Category Dropdown */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Category
              </label>
              <select
                {...register('category')}
                className="w-full px-3.5 py-2 border border-slate-200 bg-slate-50/70 focus:bg-white rounded-xl text-xs sm:text-sm font-medium transition focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              >
                <option value="Work">Work</option>
                <option value="Personal">Personal</option>
                <option value="Client">Client</option>
                <option value="Other">Other</option>
              </select>
            </div>

            {/* Tags (comma separated) */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Tags <span className="text-slate-400 font-normal">(comma-separated)</span>
              </label>
              <input
                type="text"
                {...register('tags')}
                placeholder="e.g. Lead, VIP, Partner"
                className="w-full px-3.5 py-2 border border-slate-200 bg-slate-50/70 focus:bg-white rounded-xl text-xs sm:text-sm transition focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              />
            </div>
          </div>

          {/* Location Fields (Embedded Subdocument) */}
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                City
              </label>
              <input
                type="text"
                {...register('city')}
                placeholder="e.g. Mumbai"
                className="w-full px-3 py-1.5 border border-slate-200 bg-slate-50/70 focus:bg-white rounded-xl text-xs transition focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                State
              </label>
              <input
                type="text"
                {...register('state')}
                placeholder="e.g. MH"
                className="w-full px-3 py-1.5 border border-slate-200 bg-slate-50/70 focus:bg-white rounded-xl text-xs transition focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Country
              </label>
              <input
                type="text"
                {...register('country')}
                placeholder="e.g. India"
                className="w-full px-3 py-1.5 border border-slate-200 bg-slate-50/70 focus:bg-white rounded-xl text-xs transition focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              />
            </div>
          </div>

          {/* Summary Notes */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
              Summary Notes
            </label>
            <textarea
              {...register('notes')}
              rows="3"
              placeholder="Add summary notes or background context..."
              className="w-full px-3.5 py-2 border border-slate-200 bg-slate-50/70 focus:bg-white rounded-xl text-xs sm:text-sm transition focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 resize-none"
            />
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end space-x-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => {
                setDuplicateWarning(null);
                onClose();
              }}
              disabled={isSubmitting || isCheckingDuplicate}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || isCheckingDuplicate}
              className="inline-flex items-center space-x-2 px-5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition shadow-sm hover:shadow disabled:opacity-50 cursor-pointer"
            >
              <span>
                {isCheckingDuplicate
                  ? 'Checking duplicates...'
                  : isSubmitting
                  ? 'Saving to MongoDB...'
                  : isEditMode
                  ? 'Update Contact'
                  : 'Save Contact'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ContactFormModal;
