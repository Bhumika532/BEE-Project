import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarClock,
  Plus,
  CheckCircle2,
  Clock,
  AlertCircle,
  Trash2,
  Edit2,
  RotateCcw,
  User,
  Filter,
} from 'lucide-react';
import contactService from '../api/contactService';
import ReminderModal from '../components/ReminderModal';
import ConfirmModal from '../components/ConfirmModal';
import Toast from '../components/Toast';

export const FollowUpsPage = () => {
  const [reminders, setReminders] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filterTab, setFilterTab] = useState('All'); // 'All' | 'Pending' | 'Overdue' | 'Completed'

  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingReminder, setEditingReminder] = useState(null);
  const [deletingReminder, setDeletingReminder] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Toast feedback
  const [toast, setToast] = useState(null);

  const fetchReminders = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const res = await contactService.getReminders();
      setReminders(res.data || []);
    } catch (err) {
      console.error('Failed to load reminders:', err);
      setError(err.response?.data?.message || 'Failed to load follow-up reminders.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchReminders();
  }, []);

  // Format date helper with overdue calculation
  const getReminderMeta = (dueDateString, status) => {
    const due = new Date(dueDateString);
    const now = new Date();
    const isOverdue = status === 'Pending' && due < now;

    const formattedDate = due.toLocaleDateString(undefined, {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });

    const formattedTime = due.toLocaleTimeString(undefined, {
      hour: '2-digit',
      minute: '2-digit',
    });

    return {
      due,
      isOverdue,
      formattedDate,
      formattedTime,
    };
  };

  // Filter reminders based on active tab
  const now = new Date();
  const filteredReminders = reminders.filter((r) => {
    const isDueOverdue = r.status === 'Pending' && new Date(r.dueDate) < now;
    if (filterTab === 'Pending') return r.status === 'Pending' && !isDueOverdue;
    if (filterTab === 'Overdue') return isDueOverdue;
    if (filterTab === 'Completed') return r.status === 'Completed';
    return true; // 'All'
  });

  // Calculate tab counters
  const overdueCount = reminders.filter(
    (r) => r.status === 'Pending' && new Date(r.dueDate) < now
  ).length;
  const pendingCount = reminders.filter(
    (r) => r.status === 'Pending' && new Date(r.dueDate) >= now
  ).length;
  const completedCount = reminders.filter((r) => r.status === 'Completed').length;

  // Toggle status
  const handleToggleStatus = async (reminderId, currentStatus) => {
    try {
      const nextStatus = currentStatus === 'Pending' ? 'Completed' : 'Pending';
      await contactService.toggleReminderStatus(reminderId, nextStatus);
      setToast({
        message: `Reminder marked as ${nextStatus.toLowerCase()}`,
        type: 'success',
      });
      fetchReminders();
    } catch (err) {
      setToast({ message: 'Failed to update reminder status', type: 'error' });
    }
  };

  // Create or Update handler
  const handleSaveReminder = async (formData) => {
    try {
      setIsSubmitting(true);
      if (editingReminder) {
        await contactService.updateReminder(editingReminder._id, formData);
        setToast({ message: 'Reminder updated successfully', type: 'success' });
      } else {
        await contactService.createReminder(formData);
        setToast({ message: 'Reminder scheduled successfully', type: 'success' });
      }
      setIsModalOpen(false);
      setEditingReminder(null);
      fetchReminders();
    } catch (err) {
      setToast({
        message: err.response?.data?.message || 'Failed to save reminder',
        type: 'error',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Delete handler
  const handleConfirmDelete = async () => {
    if (!deletingReminder) return;
    try {
      setIsDeleting(true);
      await contactService.deleteReminder(deletingReminder._id);
      setToast({ message: 'Reminder deleted', type: 'success' });
      setDeletingReminder(null);
      fetchReminders();
    } catch (err) {
      setToast({ message: 'Failed to delete reminder', type: 'error' });
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
      {/* 1. Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-4 border-b border-slate-200/70 gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight flex items-center space-x-2.5">
            <CalendarClock className="w-6 h-6 text-blue-600" />
            <span>Follow-up Reminders</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Keep track of scheduled calls, check-ins, and next steps with your contacts.
          </p>
        </div>

        <button
          onClick={() => {
            setEditingReminder(null);
            setIsModalOpen(true);
          }}
          className="inline-flex items-center space-x-1.5 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white px-4 py-2 rounded-xl text-xs font-semibold transition shadow-sm shadow-blue-500/20 cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>New Follow-up</span>
        </button>
      </div>

      {/* 2. Filter Tabs Toolbar */}
      <div className="flex items-center space-x-2 overflow-x-auto pb-1">
        <button
          onClick={() => setFilterTab('All')}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer flex items-center space-x-1.5 ${
            filterTab === 'All'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200/80'
          }`}
        >
          <span>All</span>
          <span className="text-[10px] opacity-80">({reminders.length})</span>
        </button>

        <button
          onClick={() => setFilterTab('Pending')}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer flex items-center space-x-1.5 ${
            filterTab === 'Pending'
              ? 'bg-blue-600 text-white shadow-xs'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200/80'
          }`}
        >
          <Clock className="w-3 h-3" />
          <span>Upcoming</span>
          <span className="text-[10px] opacity-80">({pendingCount})</span>
        </button>

        <button
          onClick={() => setFilterTab('Overdue')}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer flex items-center space-x-1.5 ${
            filterTab === 'Overdue'
              ? 'bg-rose-600 text-white shadow-xs'
              : overdueCount > 0
              ? 'bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200/80'
          }`}
        >
          <AlertCircle className="w-3 h-3" />
          <span>Overdue</span>
          <span className="text-[10px] font-bold">({overdueCount})</span>
        </button>

        <button
          onClick={() => setFilterTab('Completed')}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer flex items-center space-x-1.5 ${
            filterTab === 'Completed'
              ? 'bg-emerald-600 text-white shadow-xs'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200/80'
          }`}
        >
          <CheckCircle2 className="w-3 h-3" />
          <span>Completed</span>
          <span className="text-[10px] opacity-80">({completedCount})</span>
        </button>
      </div>

      {/* 3. Main Reminder List Container */}
      {isLoading ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-16 bg-slate-100/70 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : error ? (
        <div className="bg-white rounded-2xl border border-rose-200 p-8 text-center">
          <AlertCircle className="w-8 h-8 text-rose-500 mx-auto mb-2" />
          <h3 className="text-sm font-bold text-slate-900">Failed to load reminders</h3>
          <p className="text-xs text-slate-500 mt-1">{error}</p>
          <button
            onClick={fetchReminders}
            className="mt-3.5 inline-flex items-center space-x-1.5 px-3 py-1.5 bg-slate-900 text-white rounded-xl text-xs font-semibold"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Retry</span>
          </button>
        </div>
      ) : filteredReminders.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-12 text-center">
          <CalendarClock className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-800">
            {filterTab === 'Overdue'
              ? 'No overdue follow-ups'
              : filterTab === 'Completed'
              ? 'No completed reminders yet'
              : filterTab === 'Pending'
              ? 'No upcoming reminders'
              : 'No follow-up reminders found'}
          </h3>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            {filterTab === 'Overdue'
              ? 'Great work! You have no delayed follow-ups.'
              : 'Create prompts to keep in touch with key clients and connections.'}
          </p>
          <button
            onClick={() => {
              setEditingReminder(null);
              setIsModalOpen(true);
            }}
            className="mt-4 inline-flex items-center space-x-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold transition"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Schedule Follow-up</span>
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredReminders.map((r) => {
            const { isOverdue, formattedDate, formattedTime } = getReminderMeta(
              r.dueDate,
              r.status
            );
            const isCompleted = r.status === 'Completed';

            return (
              <div
                key={r._id}
                className={`p-4 sm:p-5 rounded-2xl border transition-all flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 ${
                  isCompleted
                    ? 'bg-slate-50/70 border-slate-200/70 opacity-75'
                    : isOverdue
                    ? 'bg-rose-50/40 border-rose-200 hover:bg-rose-50/60'
                    : 'bg-white border-slate-200/80 hover:border-slate-300 hover:shadow-xs'
                }`}
              >
                <div className="flex items-start space-x-3.5 min-w-0">
                  <button
                    onClick={() => handleToggleStatus(r._id, r.status)}
                    className={`mt-0.5 w-5 h-5 rounded-lg border flex items-center justify-center transition cursor-pointer flex-shrink-0 ${
                      isCompleted
                        ? 'bg-emerald-600 border-emerald-600 text-white'
                        : isOverdue
                        ? 'border-rose-400 hover:bg-rose-100 text-transparent hover:text-rose-600'
                        : 'border-slate-300 hover:border-blue-500 hover:bg-blue-50 text-transparent hover:text-blue-600'
                    }`}
                    title={isCompleted ? 'Mark as pending' : 'Mark as completed'}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  </button>

                  <div className="min-w-0">
                    <div className="flex items-center space-x-2">
                      <p
                        className={`text-sm font-semibold truncate ${
                          isCompleted
                            ? 'line-through text-slate-400'
                            : 'text-slate-900'
                        }`}
                      >
                        {r.title}
                      </p>
                      {isOverdue && (
                        <span className="px-2 py-0.5 bg-rose-100 text-rose-700 text-[9px] font-bold uppercase rounded-md tracking-wider flex-shrink-0">
                          Overdue
                        </span>
                      )}
                      {isCompleted && (
                        <span className="px-2 py-0.5 bg-emerald-100 text-emerald-700 text-[9px] font-bold uppercase rounded-md tracking-wider flex-shrink-0">
                          Done
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 mt-1">
                      {r.contact ? (
                        <Link
                          to={`/contacts/${r.contact._id}`}
                          className="font-medium text-blue-600 hover:underline inline-flex items-center space-x-1"
                        >
                          <User className="w-3 h-3 text-slate-400" />
                          <span>
                            {r.contact.firstName} {r.contact.lastName}
                          </span>
                        </Link>
                      ) : (
                        <span className="text-slate-400 italic">No contact</span>
                      )}

                      <span className="text-slate-300 hidden sm:inline">•</span>

                      <span
                        className={`font-mono text-[11px] ${
                          isOverdue ? 'text-rose-600 font-semibold' : 'text-slate-500'
                        }`}
                      >
                        {formattedDate} at {formattedTime}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Row Action Buttons */}
                <div className="flex items-center space-x-2 self-end sm:self-center pl-8 sm:pl-0">
                  <button
                    onClick={() => {
                      setEditingReminder(r);
                      setIsModalOpen(true);
                    }}
                    className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition"
                    title="Edit reminder"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => setDeletingReminder(r)}
                    className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                    title="Delete reminder"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Reminder Add/Edit Modal */}
      <ReminderModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingReminder(null);
        }}
        onSubmitReminder={handleSaveReminder}
        initialData={editingReminder}
        isSubmitting={isSubmitting}
      />

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={Boolean(deletingReminder)}
        title="Delete Reminder"
        message={`Are you sure you want to delete the reminder "${deletingReminder?.title}"?`}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeletingReminder(null)}
        isDeleting={isDeleting}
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

export default FollowUpsPage;
