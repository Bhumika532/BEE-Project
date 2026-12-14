import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Mail,
  Phone,
  Building2,
  Briefcase,
  Calendar,
  Star,
  Edit2,
  Trash2,
  FileText,
  AlertTriangle,
  RotateCcw,
  CalendarClock,
  Plus,
  CheckCircle2,
  Clock,
  MessageSquare,
  Check,
  X,
  Camera,
  MapPin,
  Tag,
} from 'lucide-react';
import contactService from '../api/contactService';
import ContactFormModal from '../components/ContactFormModal';
import AvatarUploadModal from '../components/AvatarUploadModal';
import ReminderModal from '../components/ReminderModal';
import ConfirmModal from '../components/ConfirmModal';
import Toast from '../components/Toast';

const API_SERVER = import.meta.env.VITE_API_BASE_URL
  ? import.meta.env.VITE_API_BASE_URL.replace(/\/api\/?$/, '')
  : 'http://localhost:5000';

const categoryColorMap = {
  Work: 'bg-blue-50 text-blue-700 border-blue-200/80 ring-1 ring-blue-500/10',
  Personal: 'bg-emerald-50 text-emerald-700 border-emerald-200/80 ring-1 ring-emerald-500/10',
  Client: 'bg-purple-50 text-purple-700 border-purple-200/80 ring-1 ring-purple-500/10',
  Other: 'bg-slate-100 text-slate-700 border-slate-200 ring-1 ring-slate-400/10',
};

export const ContactDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [contact, setContact] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // Notes state
  const [notes, setNotes] = useState([]);
  const [isLoadingNotes, setIsLoadingNotes] = useState(false);
  const [newNoteContent, setNewNoteContent] = useState('');
  const [isAddingNote, setIsAddingNote] = useState(false);
  const [editingNoteId, setEditingNoteId] = useState(null);
  const [editingNoteText, setEditingNoteText] = useState('');

  // Reminders state
  const [contactReminders, setContactReminders] = useState([]);
  const [isLoadingReminders, setIsLoadingReminders] = useState(false);
  const [isReminderModalOpen, setIsReminderModalOpen] = useState(false);
  const [editingReminder, setEditingReminder] = useState(null);
  const [deletingReminder, setDeletingReminder] = useState(null);

  // Modals state
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isAvatarModalOpen, setIsAvatarModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Toast
  const [toast, setToast] = useState(null);

  const fetchContactDetails = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const res = await contactService.getById(id);
      setContact(res.data);
    } catch (err) {
      console.error('Failed to load contact details:', err);
      setError(err.response?.data?.message || 'Contact record could not be found');
    } finally {
      setIsLoading(false);
    }
  };

  const fetchNotes = async () => {
    try {
      setIsLoadingNotes(true);
      const res = await contactService.getNotes(id);
      setNotes(res.data || []);
    } catch (err) {
      console.error('Failed to load contact notes:', err);
    } finally {
      setIsLoadingNotes(false);
    }
  };

  const fetchContactReminders = async () => {
    try {
      setIsLoadingReminders(true);
      const res = await contactService.getReminders({ contactId: id });
      setContactReminders(res.data || []);
    } catch (err) {
      console.error('Failed to load contact reminders:', err);
    } finally {
      setIsLoadingReminders(false);
    }
  };

  useEffect(() => {
    fetchContactDetails();
    fetchNotes();
    fetchContactReminders();
  }, [id]);

  const handleToggleFavorite = async () => {
    if (!contact) return;
    try {
      const res = await contactService.toggleFavorite(contact._id);
      setContact((prev) => ({ ...prev, isFavorite: !prev.isFavorite }));
      setToast({
        message: res.message || 'Favorite status updated',
        type: 'success',
      });
      window.dispatchEvent(new CustomEvent('contact-updated'));
    } catch (err) {
      setToast({ message: 'Failed to update favorite', type: 'error' });
    }
  };

  const handleUpdateContact = async (formData) => {
    try {
      setIsSubmitting(true);
      const res = await contactService.update(contact._id, formData);
      setContact(res.data);
      setIsEditModalOpen(false);
      setToast({ message: 'Contact updated successfully!', type: 'success' });
      window.dispatchEvent(new CustomEvent('contact-updated'));
    } catch (err) {
      setToast({
        message: err.response?.data?.message || 'Failed to update contact',
        type: 'error',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteContact = async () => {
    try {
      setIsDeleting(true);
      await contactService.delete(contact._id);
      setIsDeleteModalOpen(false);
      window.dispatchEvent(new CustomEvent('contact-updated'));
      navigate('/contacts', { replace: true });
    } catch (err) {
      setToast({
        message: err.response?.data?.message || 'Failed to delete contact',
        type: 'error',
      });
      setIsDeleting(false);
    }
  };

  // --- Note Handlers ---
  const handleAddNote = async (e) => {
    e.preventDefault();
    if (!newNoteContent.trim()) return;

    try {
      setIsAddingNote(true);
      const res = await contactService.createNote(id, newNoteContent.trim());
      setNotes((prev) => [res.data, ...prev]);
      setNewNoteContent('');
      setToast({ message: 'Note added to contact', type: 'success' });
    } catch (err) {
      setToast({
        message: err.response?.data?.message || 'Failed to add note',
        type: 'error',
      });
    } finally {
      setIsAddingNote(false);
    }
  };

  const handleStartEditNote = (note) => {
    setEditingNoteId(note._id);
    setEditingNoteText(note.content);
  };

  const handleSaveEditNote = async (noteId) => {
    if (!editingNoteText.trim()) return;

    try {
      const res = await contactService.updateNote(id, noteId, editingNoteText.trim());
      setNotes((prev) =>
        prev.map((n) => (n._id === noteId ? res.data : n))
      );
      setEditingNoteId(null);
      setToast({ message: 'Note updated', type: 'success' });
    } catch (err) {
      setToast({
        message: err.response?.data?.message || 'Failed to update note',
        type: 'error',
      });
    }
  };

  const handleDeleteNote = async (noteId) => {
    try {
      await contactService.deleteNote(id, noteId);
      setNotes((prev) => prev.filter((n) => n._id !== noteId));
      setToast({ message: 'Note deleted', type: 'success' });
    } catch (err) {
      setToast({
        message: err.response?.data?.message || 'Failed to delete note',
        type: 'error',
      });
    }
  };

  // --- Reminder Handlers ---
  const handleToggleReminderStatus = async (reminderId, currentStatus) => {
    try {
      const nextStatus = currentStatus === 'Pending' ? 'Completed' : 'Pending';
      await contactService.toggleReminderStatus(reminderId, nextStatus);
      fetchContactReminders();
      setToast({ message: `Reminder marked as ${nextStatus.toLowerCase()}`, type: 'success' });
    } catch (err) {
      setToast({ message: 'Failed to update reminder', type: 'error' });
    }
  };

  const handleSaveReminder = async (formData) => {
    try {
      if (editingReminder) {
        await contactService.updateReminder(editingReminder._id, formData);
        setToast({ message: 'Reminder updated', type: 'success' });
      } else {
        await contactService.createReminder(formData);
        setToast({ message: 'Follow-up reminder scheduled', type: 'success' });
      }
      setIsReminderModalOpen(false);
      setEditingReminder(null);
      fetchContactReminders();
    } catch (err) {
      setToast({
        message: err.response?.data?.message || 'Failed to save reminder',
        type: 'error',
      });
    }
  };

  const handleConfirmDeleteReminder = async () => {
    if (!deletingReminder) return;
    try {
      await contactService.deleteReminder(deletingReminder._id);
      setToast({ message: 'Reminder deleted', type: 'success' });
      setDeletingReminder(null);
      fetchContactReminders();
    } catch (err) {
      setToast({ message: 'Failed to delete reminder', type: 'error' });
    }
  };

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center animate-pulse">
        <div className="w-16 h-16 bg-slate-200 rounded-2xl mx-auto mb-4" />
        <div className="h-6 w-48 bg-slate-200 rounded mx-auto mb-2" />
        <div className="h-4 w-32 bg-slate-100 rounded mx-auto" />
      </div>
    );
  }

  if (error || !contact) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center">
        <div className="w-14 h-14 bg-rose-50 text-rose-600 rounded-2xl flex items-center justify-center mx-auto mb-4 border border-rose-100">
          <AlertTriangle className="w-7 h-7" />
        </div>
        <h2 className="text-lg font-bold text-slate-900 mb-1">Contact Not Found</h2>
        <p className="text-xs text-slate-500 mb-6">{error || 'This contact does not exist or was removed.'}</p>
        <Link
          to="/contacts"
          className="inline-flex items-center space-x-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Return to Contacts</span>
        </Link>
      </div>
    );
  }

  const firstName = contact?.firstName || '';
  const lastName = contact?.lastName || '';
  const fullName = `${firstName} ${lastName}`.trim() || 'Unnamed Contact';
  const initials = ((firstName[0] || '') + (lastName[0] || '')).toUpperCase() || 'U';
  const categoryBadge = categoryColorMap[contact?.category] || categoryColorMap.Other;

  const createdDate = new Date(contact.createdAt).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
      {/* Navigation Breadcrumbs */}
      <div>
        <Link
          to="/contacts"
          className="inline-flex items-center space-x-2 text-xs font-semibold text-slate-500 hover:text-slate-800 transition group"
        >
          <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-0.5 transition-transform" />
          <span>Back to Contacts</span>
        </Link>
      </div>

      {/* 1. Main Profile Container */}
      <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-sm">
        {/* Soft Accent Banner */}
        <div className="h-20 bg-gradient-to-r from-slate-100 via-blue-50/60 to-slate-100 border-b border-slate-200/60" />

        {/* Profile Card Body */}
        <div className="px-6 sm:px-8 pb-8 relative">
          {/* Top Bar with Avatar & Actions */}
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between -mt-10 mb-6 gap-4">
            <div className="flex items-end space-x-4">
              <div className="relative group/avatar w-20 h-20 rounded-2xl bg-white p-1 shadow-md border border-slate-200/80 flex-shrink-0">
                {contact.avatar ? (
                  <img
                    src={
                      contact.avatar.startsWith('http')
                        ? contact.avatar
                        : `${API_SERVER}${contact.avatar}`
                    }
                    alt={fullName}
                    className="w-full h-full rounded-xl object-cover shadow-xs"
                  />
                ) : (
                  <div className="w-full h-full rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white font-bold text-2xl flex items-center justify-center shadow-xs">
                    {initials}
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => setIsAvatarModalOpen(true)}
                  className="absolute -bottom-1 -right-1 w-6 h-6 bg-white border border-slate-200 rounded-full flex items-center justify-center text-slate-600 hover:text-blue-600 shadow-sm cursor-pointer transition hover:scale-105"
                  title="Upload profile picture"
                >
                  <Camera className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="pt-2 min-w-0">
                <div className="flex items-center space-x-2">
                  <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight truncate">
                    {fullName}
                  </h1>
                  <button
                    onClick={handleToggleFavorite}
                    className="p-1 rounded-lg text-slate-300 hover:text-amber-500 transition-colors cursor-pointer"
                    title={contact.isFavorite ? 'Remove from favorites' : 'Mark as favorite'}
                  >
                    <Star
                      className={`w-4 h-4 active:scale-125 transition-transform ${
                        contact.isFavorite ? 'fill-amber-400 text-amber-500' : 'text-slate-300'
                      }`}
                    />
                  </button>
                </div>
                <div className="flex items-center space-x-2 mt-1">
                  <span
                    className={`inline-block text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${categoryBadge}`}
                  >
                    {contact.category}
                  </span>
                  {contact.company && (
                    <span className="text-xs text-slate-500 truncate">
                      {contact.jobTitle ? `${contact.jobTitle} • ` : ''}
                      <span className="font-medium text-slate-700">{contact.company}</span>
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Quick Profile Actions */}
            <div className="flex items-center space-x-2 pt-2">
              <button
                onClick={() => setIsEditModalOpen(true)}
                className="inline-flex items-center space-x-1.5 px-3.5 py-2 border border-slate-200/90 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-semibold transition shadow-xs cursor-pointer"
              >
                <Edit2 className="w-3.5 h-3.5 text-slate-500" />
                <span>Edit</span>
              </button>
              <button
                onClick={() => setIsDeleteModalOpen(true)}
                className="inline-flex items-center space-x-1.5 px-3.5 py-2 bg-rose-50 hover:bg-rose-100/80 text-rose-700 border border-rose-200/80 rounded-xl text-xs font-semibold transition shadow-xs cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                <span>Delete</span>
              </button>
            </div>
          </div>

          {/* Contact Details Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 pt-4 border-t border-slate-100">
            {/* Email */}
            <div className="flex items-center space-x-3.5 p-3.5 bg-slate-50/70 rounded-xl border border-slate-100">
              <div className="w-9 h-9 rounded-lg bg-blue-100/70 text-blue-600 flex items-center justify-center flex-shrink-0">
                <Mail className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                  Email Address
                </div>
                <a
                  href={`mailto:${contact.email}`}
                  className="text-xs sm:text-sm font-medium text-slate-800 hover:text-blue-600 font-mono truncate block mt-0.5"
                >
                  {contact.email}
                </a>
              </div>
            </div>

            {/* Phone */}
            <div className="flex items-center space-x-3.5 p-3.5 bg-slate-50/70 rounded-xl border border-slate-100">
              <div className="w-9 h-9 rounded-lg bg-emerald-100/70 text-emerald-600 flex items-center justify-center flex-shrink-0">
                <Phone className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                  Phone Number
                </div>
                <a
                  href={`tel:${contact.phone}`}
                  className="text-xs sm:text-sm font-medium text-slate-800 hover:text-blue-600 font-mono block mt-0.5"
                >
                  {contact.phone}
                </a>
              </div>
            </div>

            {/* Company & Role */}
            <div className="flex items-center space-x-3.5 p-3.5 bg-slate-50/70 rounded-xl border border-slate-100">
              <div className="w-9 h-9 rounded-lg bg-indigo-100/70 text-indigo-600 flex items-center justify-center flex-shrink-0">
                <Building2 className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                  Organization & Role
                </div>
                <div className="text-xs sm:text-sm font-medium text-slate-800 truncate mt-0.5">
                  {contact.company ? (
                    <span>
                      {contact.company}
                      {contact.jobTitle ? ` (${contact.jobTitle})` : ''}
                    </span>
                  ) : (
                    'Not specified'
                  )}
                </div>
              </div>
            </div>

            {/* Added Date */}
            <div className="flex items-center space-x-3.5 p-3.5 bg-slate-50/70 rounded-xl border border-slate-100">
              <div className="w-9 h-9 rounded-lg bg-amber-100/70 text-amber-600 flex items-center justify-center flex-shrink-0">
                <Calendar className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                  Record Created
                </div>
                <div className="text-xs sm:text-sm font-medium text-slate-800 mt-0.5">
                  {createdDate}
                </div>
              </div>
            </div>

            {/* Location (Embedded Subdocument) */}
            {(contact.address?.city || contact.address?.state || contact.address?.country) && (
              <div className="flex items-center space-x-3.5 p-3.5 bg-slate-50/70 rounded-xl border border-slate-100">
                <div className="w-9 h-9 rounded-lg bg-rose-100/70 text-rose-600 flex items-center justify-center flex-shrink-0">
                  <MapPin className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                    Location
                  </div>
                  <div className="text-xs sm:text-sm font-medium text-slate-800 truncate mt-0.5">
                    {[contact.address.city, contact.address.state, contact.address.country]
                      .filter(Boolean)
                      .join(', ')}
                  </div>
                </div>
              </div>
            )}

            {/* Tags (Array) */}
            {contact.tags && contact.tags.length > 0 && (
              <div className="flex items-center space-x-3.5 p-3.5 bg-slate-50/70 rounded-xl border border-slate-100">
                <div className="w-9 h-9 rounded-lg bg-teal-100/70 text-teal-600 flex items-center justify-center flex-shrink-0">
                  <Tag className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                    Tags
                  </div>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {contact.tags.map((t, i) => (
                      <span
                        key={i}
                        className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-white border border-slate-200 text-slate-700"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* General Summary Notes */}
          {contact.notes && (
            <div className="mt-5 pt-5 border-t border-slate-100">
              <div className="flex items-center space-x-2 mb-2 text-slate-800 font-semibold text-xs uppercase tracking-wider">
                <FileText className="w-3.5 h-3.5 text-slate-400" />
                <span>Summary Notes</span>
              </div>
              <div className="bg-slate-50/70 rounded-xl p-4 text-xs sm:text-sm text-slate-600 border border-slate-100 leading-relaxed whitespace-pre-wrap">
                {contact.notes}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 2. CONTACT NOTES SECTION */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 sm:p-7 shadow-sm space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center space-x-2">
            <MessageSquare className="w-4 h-4 text-blue-600" />
            <h2 className="text-base font-bold text-slate-900">Contact Notes</h2>
            <span className="text-xs font-semibold text-slate-400">({notes.length})</span>
          </div>
        </div>

        {/* Add Note Form */}
        <form onSubmit={handleAddNote} className="space-y-2.5">
          <textarea
            value={newNoteContent}
            onChange={(e) => setNewNoteContent(e.target.value)}
            rows="2"
            placeholder={`Add a quick note about ${contact.firstName}...`}
            className="w-full px-3.5 py-2.5 border border-slate-200 bg-slate-50/70 focus:bg-white rounded-xl text-xs sm:text-sm text-slate-900 transition focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 resize-none"
          />
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={isAddingNote || !newNoteContent.trim()}
              className="inline-flex items-center space-x-1.5 px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-xl text-xs font-semibold transition cursor-pointer shadow-2xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{isAddingNote ? 'Saving...' : 'Add Note'}</span>
            </button>
          </div>
        </form>

        {/* Notes List */}
        {isLoadingNotes ? (
          <div className="space-y-2 py-4">
            <div className="h-12 bg-slate-100 rounded-xl animate-pulse" />
            <div className="h-12 bg-slate-100 rounded-xl animate-pulse" />
          </div>
        ) : notes.length === 0 ? (
          <p className="text-xs text-slate-400 italic py-2">
            No notes added yet. Record conversation logs, preferences, or important details above.
          </p>
        ) : (
          <div className="space-y-2.5 pt-2">
            {notes.map((n) => {
              const noteDate = new Date(n.createdAt).toLocaleDateString(undefined, {
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              });

              const isEditing = editingNoteId === n._id;

              return (
                <div
                  key={n._id}
                  className="p-3.5 bg-slate-50/70 rounded-xl border border-slate-200/70 text-xs text-slate-700 transition"
                >
                  {isEditing ? (
                    <div className="space-y-2">
                      <textarea
                        value={editingNoteText}
                        onChange={(e) => setEditingNoteText(e.target.value)}
                        rows="2"
                        className="w-full px-3 py-2 border border-slate-300 bg-white rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                      />
                      <div className="flex items-center justify-end space-x-2">
                        <button
                          type="button"
                          onClick={() => setEditingNoteId(null)}
                          className="px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-200 rounded-lg transition"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSaveEditNote(n._id)}
                          className="inline-flex items-center space-x-1 px-3 py-1 text-[11px] font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition"
                        >
                          <Check className="w-3 h-3" />
                          <span>Save</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div>
                      <p className="whitespace-pre-wrap leading-relaxed">{n.content}</p>
                      <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-200/50 text-[10px] text-slate-400 font-mono">
                        <span>{noteDate}</span>
                        <div className="flex items-center space-x-2">
                          <button
                            onClick={() => handleStartEditNote(n)}
                            className="hover:text-slate-700 p-0.5 transition cursor-pointer"
                            title="Edit note"
                          >
                            <Edit2 className="w-3 h-3" />
                          </button>
                          <button
                            onClick={() => handleDeleteNote(n._id)}
                            className="hover:text-rose-600 p-0.5 transition cursor-pointer"
                            title="Delete note"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 3. CONTACT FOLLOW-UPS SECTION */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 sm:p-7 shadow-sm space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center space-x-2">
            <CalendarClock className="w-4 h-4 text-blue-600" />
            <h2 className="text-base font-bold text-slate-900">Follow-up Reminders</h2>
            <span className="text-xs font-semibold text-slate-400">({contactReminders.length})</span>
          </div>

          <button
            onClick={() => {
              setEditingReminder(null);
              setIsReminderModalOpen(true);
            }}
            className="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-blue-50 hover:bg-blue-100/80 text-blue-700 border border-blue-200/70 rounded-xl text-xs font-semibold transition cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Schedule Follow-up</span>
          </button>
        </div>

        {isLoadingReminders ? (
          <div className="space-y-2 py-4">
            <div className="h-12 bg-slate-100 rounded-xl animate-pulse" />
          </div>
        ) : contactReminders.length === 0 ? (
          <p className="text-xs text-slate-400 italic py-2">
            No follow-ups scheduled for this contact. Click "Schedule Follow-up" to set a reminder.
          </p>
        ) : (
          <div className="space-y-2.5">
            {contactReminders.map((r) => {
              const due = new Date(r.dueDate);
              const isOverdue = r.status === 'Pending' && due < new Date();
              const isCompleted = r.status === 'Completed';

              const formattedDue = due.toLocaleDateString(undefined, {
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              });

              return (
                <div
                  key={r._id}
                  className={`p-3 rounded-xl border transition flex items-center justify-between gap-3 ${
                    isCompleted
                      ? 'bg-slate-50/70 border-slate-200/70 opacity-75'
                      : isOverdue
                      ? 'bg-rose-50/40 border-rose-200'
                      : 'bg-slate-50/60 border-slate-200/80'
                  }`}
                >
                  <div className="flex items-center space-x-2.5 min-w-0">
                    <button
                      onClick={() => handleToggleReminderStatus(r._id, r.status)}
                      className={`w-4 h-4 rounded-md border flex items-center justify-center transition cursor-pointer flex-shrink-0 ${
                        isCompleted
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : isOverdue
                          ? 'border-rose-400 hover:bg-rose-100 text-transparent hover:text-rose-600'
                          : 'border-slate-300 hover:border-blue-500 hover:bg-blue-50 text-transparent hover:text-blue-600'
                      }`}
                    >
                      <CheckCircle2 className="w-3 h-3" />
                    </button>

                    <div className="min-w-0">
                      <p
                        className={`text-xs font-semibold truncate ${
                          isCompleted ? 'line-through text-slate-400' : 'text-slate-900'
                        }`}
                      >
                        {r.title}
                      </p>
                      <div className="flex items-center space-x-2 text-[10px] text-slate-400 font-mono mt-0.5">
                        <span className={isOverdue ? 'text-rose-600 font-bold' : ''}>
                          Due: {formattedDue}
                        </span>
                        {isOverdue && (
                          <span className="px-1.5 py-0.2 bg-rose-100 text-rose-700 font-bold uppercase rounded text-[9px]">
                            Overdue
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center space-x-1.5 flex-shrink-0">
                    <button
                      onClick={() => {
                        setEditingReminder(r);
                        setIsReminderModalOpen(true);
                      }}
                      className="p-1 text-slate-400 hover:text-slate-700 transition cursor-pointer"
                      title="Edit reminder"
                    >
                      <Edit2 className="w-3 h-3" />
                    </button>
                    <button
                      onClick={() => setDeletingReminder(r)}
                      className="p-1 text-slate-400 hover:text-rose-600 transition cursor-pointer"
                      title="Delete reminder"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Edit Contact Modal */}
      <ContactFormModal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        onSubmitContact={handleUpdateContact}
        initialData={contact}
        isSubmitting={isSubmitting}
      />

      {/* Schedule Reminder Modal */}
      <ReminderModal
        isOpen={isReminderModalOpen}
        onClose={() => {
          setIsReminderModalOpen(false);
          setEditingReminder(null);
        }}
        onSubmitReminder={handleSaveReminder}
        initialData={editingReminder}
        preselectedContactId={id}
      />

      {/* Delete Contact Confirmation Modal */}
      <ConfirmModal
        isOpen={isDeleteModalOpen}
        title="Delete Contact"
        message={`Are you sure you want to delete ${fullName}? This will permanently remove the record and any associated notes and reminders.`}
        onConfirm={handleDeleteContact}
        onCancel={() => setIsDeleteModalOpen(false)}
        isDeleting={isDeleting}
      />

      {/* Delete Reminder Confirmation Modal */}
      <ConfirmModal
        isOpen={Boolean(deletingReminder)}
        title="Delete Reminder"
        message={`Delete the reminder "${deletingReminder?.title}"?`}
        onConfirm={handleConfirmDeleteReminder}
        onCancel={() => setDeletingReminder(null)}
      />

      {/* Avatar Upload Modal (CE-2 Multer) */}
      <AvatarUploadModal
        isOpen={isAvatarModalOpen}
        onClose={() => setIsAvatarModalOpen(false)}
        contact={contact}
        onAvatarUpdated={() => {
          fetchContactDetails();
          setToast({ message: 'Profile photo updated successfully!', type: 'success' });
          window.dispatchEvent(new CustomEvent('contact-updated'));
        }}
      />

      {/* Notification Toast */}
      <Toast
        message={toast?.message}
        type={toast?.type}
        onClose={() => setToast(null)}
      />
    </div>
  );
};

export default ContactDetailPage;
