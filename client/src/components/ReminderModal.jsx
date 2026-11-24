import React, { useState, useEffect } from 'react';
import { X, CalendarClock, AlertCircle } from 'lucide-react';
import contactService from '../api/contactService';

export const ReminderModal = ({
  isOpen,
  onClose,
  onSubmitReminder,
  initialData = null,
  preselectedContactId = null,
  isSubmitting = false,
}) => {
  const [contacts, setContacts] = useState([]);
  const [contactId, setContactId] = useState('');
  const [title, setTitle] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [status, setStatus] = useState('Pending');
  const [error, setError] = useState(null);

  const isEditMode = Boolean(initialData);

  // Fetch contacts for dropdown selection
  useEffect(() => {
    if (!isOpen) return;

    const loadContacts = async () => {
      try {
        const res = await contactService.getAll();
        setContacts(res.data || []);
      } catch (err) {
        console.error('Failed to load contacts for reminder modal:', err);
      }
    };

    loadContacts();
  }, [isOpen]);

  // Helper to format ISO date to input format YYYY-MM-DDTHH:mm
  const toLocalDatetimeInput = (dateObj) => {
    const pad = (n) => String(n).padStart(2, '0');
    const yyyy = dateObj.getFullYear();
    const mm = pad(dateObj.getMonth() + 1);
    const dd = pad(dateObj.getDate());
    const hh = pad(dateObj.getHours());
    const min = pad(dateObj.getMinutes());
    return `${yyyy}-${mm}-${dd}T${hh}:${min}`;
  };

  // Populate or reset form values
  useEffect(() => {
    setError(null);
    if (initialData) {
      setContactId(initialData.contact?._id || initialData.contact || '');
      setTitle(initialData.title || '');
      setStatus(initialData.status || 'Pending');
      if (initialData.dueDate) {
        setDueDate(toLocalDatetimeInput(new Date(initialData.dueDate)));
      }
    } else {
      setContactId(preselectedContactId || '');
      setTitle('');
      setStatus('Pending');
      // Default due date to tomorrow at 10:00 AM
      const defaultDate = new Date();
      defaultDate.setDate(defaultDate.getDate() + 1);
      defaultDate.setHours(10, 0, 0, 0);
      setDueDate(toLocalDatetimeInput(defaultDate));
    }
  }, [initialData, preselectedContactId, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    setError(null);

    if (!contactId) {
      setError('Please select an associated contact from your directory.');
      return;
    }

    if (!title.trim() || title.trim().length < 2) {
      setError('Please enter a reminder title (minimum 2 characters).');
      return;
    }

    if (!dueDate) {
      setError('Please select a due date and time.');
      return;
    }

    const parsedDate = new Date(dueDate);
    if (isNaN(parsedDate.getTime())) {
      setError('Invalid date format.');
      return;
    }

    onSubmitReminder({
      contact: contactId,
      title: title.trim(),
      dueDate: parsedDate.toISOString(),
      status,
    });
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-lg w-full p-6 sm:p-7 shadow-2xl border border-slate-100 transform transition-all animate-in fade-in duration-150">
        {/* Header */}
        <div className="flex items-center justify-between pb-3.5 border-b border-slate-100">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <CalendarClock className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900">
                {isEditMode ? 'Edit Follow-up Reminder' : 'Schedule Follow-up Reminder'}
              </h2>
              <p className="text-xs text-slate-500">
                {isEditMode ? 'Update reminder details and status' : 'Set a prompt to check in with your contact'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mt-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 pt-4">
          {/* Contact Selector */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
              Associated Contact <span className="text-rose-500">*</span>
            </label>
            <select
              value={contactId}
              onChange={(e) => setContactId(e.target.value)}
              className="w-full px-3.5 py-2.5 border border-slate-200 bg-slate-50/70 focus:bg-white rounded-xl text-xs sm:text-sm font-medium transition focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
            >
              <option value="">-- Choose a contact --</option>
              {contacts.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.firstName} {c.lastName} {c.company ? `(${c.company})` : ''}
                </option>
              ))}
            </select>
          </div>

          {/* Reminder Title / Description */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
              Reminder Description <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Call to discuss project scope review"
              className="w-full px-3.5 py-2.5 border border-slate-200 bg-slate-50/70 focus:bg-white rounded-xl text-xs sm:text-sm text-slate-900 transition focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
            />
          </div>

          {/* Due Date & Time */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
              Due Date & Time <span className="text-rose-500">*</span>
            </label>
            <input
              type="datetime-local"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="w-full px-3.5 py-2.5 border border-slate-200 bg-slate-50/70 focus:bg-white rounded-xl text-xs sm:text-sm text-slate-900 transition focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
            />
          </div>

          {/* Status Selector */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
              Status
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setStatus('Pending')}
                className={`py-2 text-xs font-semibold rounded-xl border transition ${
                  status === 'Pending'
                    ? 'bg-amber-50 border-amber-300 text-amber-800 shadow-2xs'
                    : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                }`}
              >
                Pending
              </button>
              <button
                type="button"
                onClick={() => setStatus('Completed')}
                className={`py-2 text-xs font-semibold rounded-xl border transition ${
                  status === 'Completed'
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-800 shadow-2xs'
                    : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                }`}
              >
                Completed
              </button>
            </div>
          </div>

          {/* Modal Actions */}
          <div className="flex items-center justify-end space-x-2.5 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center space-x-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition shadow-sm disabled:opacity-50"
            >
              <span>{isSubmitting ? 'Saving...' : isEditMode ? 'Update Reminder' : 'Save Reminder'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ReminderModal;
