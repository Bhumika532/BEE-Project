import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Star,
  Clock,
  AlertCircle,
  Plus,
  ArrowRight,
  CheckCircle2,
  Calendar,
  Building,
  RotateCcw,
  Sparkles,
  CalendarClock,
  ExternalLink,
  BarChart3,
  PieChart,
  Download,
  Briefcase,
} from 'lucide-react';
import contactService from '../api/contactService';
import { useAuth } from '../context/AuthContext';
import Toast from '../components/Toast';

const API_SERVER = import.meta.env.VITE_API_BASE_URL
  ? import.meta.env.VITE_API_BASE_URL.replace('/api', '')
  : 'http://localhost:5000';

const categoryColorMap = {
  Work: 'bg-blue-50 text-blue-700 border-blue-200/80',
  Personal: 'bg-emerald-50 text-emerald-700 border-emerald-200/80',
  Client: 'bg-purple-50 text-purple-700 border-purple-200/80',
  Other: 'bg-slate-100 text-slate-700 border-slate-200',
};

export const DashboardPage = ({ onOpenAddModal }) => {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [toast, setToast] = useState(null);

  const fetchDashboardData = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const res = await contactService.getDashboardStats();
      setData(res.data);
    } catch (err) {
      console.error('Failed to load dashboard data:', err);
      setError(err.response?.data?.message || 'Failed to load dashboard metrics.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();

    const handleContactUpdated = () => {
      fetchDashboardData();
    };

    window.addEventListener('contact-updated', handleContactUpdated);
    return () => window.removeEventListener('contact-updated', handleContactUpdated);
  }, []);

  const handleToggleReminder = async (reminderId) => {
    try {
      await contactService.toggleReminderStatus(reminderId, 'Completed');
      setToast({ message: 'Reminder marked as completed!', type: 'success' });
      fetchDashboardData();
    } catch (err) {
      setToast({ message: 'Failed to update reminder status', type: 'error' });
    }
  };

  // Helper to format due date and identify if overdue
  const formatReminderDate = (dueDateString) => {
    const due = new Date(dueDateString);
    const now = new Date();
    const isOverdue = due < now;

    const formatted = due.toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

    return { formatted, isOverdue };
  };

  const handleExportCsv = async () => {
    try {
      const blob = await contactService.exportCsv();
      const url = window.URL.createObjectURL(new Blob([blob]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute(
        'download',
        `BEE_Contacts_${new Date().toISOString().split('T')[0]}.csv`
      );
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setToast({ message: 'Contacts exported to CSV successfully!', type: 'success' });
    } catch (err) {
      setToast({ message: 'Failed to export contacts', type: 'error' });
    }
  };

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8 animate-pulse">
        <div className="h-20 bg-white rounded-2xl border border-slate-200/80 p-6" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 bg-white rounded-2xl border border-slate-200/80 p-5" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="h-72 bg-white rounded-2xl border border-slate-200/80 p-6" />
          <div className="h-72 bg-white rounded-2xl border border-slate-200/80 p-6" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <div className="bg-white rounded-2xl border border-rose-200 p-8 shadow-sm">
          <AlertCircle className="w-10 h-10 text-rose-500 mx-auto mb-3" />
          <h2 className="text-lg font-bold text-slate-900">Dashboard Unavailable</h2>
          <p className="text-xs text-slate-500 mt-1">{error}</p>
          <button
            onClick={fetchDashboardData}
            className="mt-4 inline-flex items-center space-x-2 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold transition"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Retry Loading</span>
          </button>
        </div>
      </div>
    );
  }

  const {
    summary,
    categoryStats = [],
    recentContacts = [],
    pendingReminders = [],
  } = data || {};

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
      {/* 1. Welcome Greeting Header */}
      <div className="bg-gradient-to-r from-blue-50/80 via-indigo-50/40 to-white p-6 sm:p-7 rounded-2xl border border-slate-200/80 shadow-2xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full bg-blue-100/70 border border-blue-200/80 text-blue-800 text-[11px] font-semibold mb-2">
            <Sparkles className="w-3 h-3 text-blue-600" />
            <span>BEE ContactFlow Overview • CE-2</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
            Welcome back, {user?.name}!
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Real-time MongoDB aggregated network statistics and upcoming follow-ups.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={onOpenAddModal}
            className="inline-flex items-center space-x-1.5 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white px-3.5 py-2 rounded-xl text-xs font-semibold transition shadow-sm shadow-blue-500/20 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Contact</span>
          </button>
          <button
            onClick={handleExportCsv}
            className="inline-flex items-center space-x-1.5 bg-white hover:bg-slate-50 text-slate-700 px-3.5 py-2 rounded-xl text-xs font-semibold border border-slate-200 transition shadow-2xs cursor-pointer"
            title="Download full contacts CSV"
          >
            <Download className="w-3.5 h-3.5 text-slate-500" />
            <span>Export CSV</span>
          </button>
          <Link
            to="/follow-ups"
            className="inline-flex items-center space-x-1.5 bg-white hover:bg-slate-50 text-slate-700 px-3.5 py-2 rounded-xl text-xs font-semibold border border-slate-200 transition shadow-2xs"
          >
            <CalendarClock className="w-3.5 h-3.5 text-slate-500" />
            <span>Follow-ups</span>
          </Link>
        </div>
      </div>

      {/* 2. Four Real-Data Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        {/* Total Contacts */}
        <Link
          to="/contacts"
          className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200/80 shadow-xs hover:border-slate-300 hover:shadow-sm transition-all group"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Total Contacts
            </span>
            <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center border border-blue-100 group-hover:scale-105 transition-transform">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            {summary?.totalContacts ?? 0}
          </div>
          <p className="text-[11px] text-slate-400 mt-1 font-medium">In your private directory</p>
        </Link>

        {/* Favorites */}
        <Link
          to="/contacts"
          className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200/80 shadow-xs hover:border-slate-300 hover:shadow-sm transition-all group"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Favorites
            </span>
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-500 flex items-center justify-center border border-amber-100 group-hover:scale-105 transition-transform">
              <Star className="w-4 h-4 fill-amber-400" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            {summary?.favoriteContacts ?? 0}
          </div>
          <p className="text-[11px] text-slate-400 mt-1 font-medium">Starred connections</p>
        </Link>

        {/* Upcoming Follow-ups */}
        <Link
          to="/follow-ups"
          className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200/80 shadow-xs hover:border-slate-300 hover:shadow-sm transition-all group"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Upcoming
            </span>
            <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center border border-indigo-100 group-hover:scale-105 transition-transform">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            {summary?.upcomingFollowUps ?? 0}
          </div>
          <p className="text-[11px] text-slate-400 mt-1 font-medium">Scheduled reminders</p>
        </Link>

        {/* Overdue Follow-ups */}
        <Link
          to="/follow-ups"
          className={`p-5 sm:p-6 rounded-2xl border shadow-xs transition-all group ${
            (summary?.overdueFollowUps ?? 0) > 0
              ? 'bg-rose-50/40 border-rose-200 hover:border-rose-300 hover:bg-rose-50/60'
              : 'bg-white border-slate-200/80 hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <span
              className={`text-xs font-semibold uppercase tracking-wider ${
                (summary?.overdueFollowUps ?? 0) > 0 ? 'text-rose-600' : 'text-slate-500'
              }`}
            >
              Overdue
            </span>
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center border group-hover:scale-105 transition-transform ${
                (summary?.overdueFollowUps ?? 0) > 0
                  ? 'bg-rose-100 text-rose-600 border-rose-200'
                  : 'bg-slate-100 text-slate-500 border-slate-200'
              }`}
            >
              <AlertCircle className="w-4 h-4" />
            </div>
          </div>
          <div
            className={`text-2xl sm:text-3xl font-bold tracking-tight ${
              (summary?.overdueFollowUps ?? 0) > 0 ? 'text-rose-700' : 'text-slate-900'
            }`}
          >
            {summary?.overdueFollowUps ?? 0}
          </div>
          <p
            className={`text-[11px] mt-1 font-medium ${
              (summary?.overdueFollowUps ?? 0) > 0 ? 'text-rose-500' : 'text-slate-400'
            }`}
          >
            {(summary?.overdueFollowUps ?? 0) > 0 ? 'Requires attention' : 'All caught up!'}
          </p>
        </Link>
      </div>

      {/* 2.5. Category Breakdown & Real Aggregation Analytics (CE-2 Specification) */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-3 border-b border-slate-100">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center border border-blue-100">
              <BarChart3 className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 tracking-tight">
                Category Distribution
              </h2>
              <p className="text-xs text-slate-400">
                MongoDB Aggregation Pipeline ($facet, $group)
              </p>
            </div>
          </div>
          <Link
            to="/contacts"
            className="text-xs font-semibold text-blue-600 hover:text-blue-700 inline-flex items-center space-x-1"
          >
            <span>View all directory</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {categoryStats.map((item) => {
            const color =
              item.category === 'Work'
                ? {
                    bg: 'bg-blue-600',
                    light: 'bg-blue-50',
                    text: 'text-blue-700',
                    border: 'border-blue-200/80',
                  }
                : item.category === 'Personal'
                ? {
                    bg: 'bg-emerald-600',
                    light: 'bg-emerald-50',
                    text: 'text-emerald-700',
                    border: 'border-emerald-200/80',
                  }
                : item.category === 'Client'
                ? {
                    bg: 'bg-purple-600',
                    light: 'bg-purple-50',
                    text: 'text-purple-700',
                    border: 'border-purple-200/80',
                  }
                : {
                    bg: 'bg-slate-500',
                    light: 'bg-slate-100',
                    text: 'text-slate-700',
                    border: 'border-slate-200',
                  };

            return (
              <div
                key={item.category}
                className="p-4 rounded-xl border border-slate-100 bg-slate-50/50 hover:bg-slate-50 transition"
              >
                <div className="flex items-center justify-between mb-2">
                  <span
                    className={`text-xs font-bold px-2 py-0.5 rounded-full ${color.light} ${color.text} border ${color.border}`}
                  >
                    {item.category}
                  </span>
                  <span className="text-xs font-bold text-slate-900">
                    {item.count} {item.count === 1 ? 'contact' : 'contacts'}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1.5 font-medium">
                  <span>Network share</span>
                  <span>{item.percentage}%</span>
                </div>
                <div className="w-full h-1.5 bg-slate-200/70 rounded-full overflow-hidden">
                  <div
                    className={`h-full ${color.bg} rounded-full transition-all duration-500`}
                    style={{ width: `${item.percentage}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3. Two-Column Working Section: Recent Contacts & Follow-ups */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8">
        {/* LEFT COLUMN: 5 Most Recently Added Contacts */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3.5 border-b border-slate-100 mb-4">
              <div>
                <h2 className="text-base font-bold text-slate-900 tracking-tight">
                  Recently Added Contacts
                </h2>
                <p className="text-xs text-slate-400">Latest people added to your network</p>
              </div>
              <Link
                to="/contacts"
                className="text-xs font-semibold text-blue-600 hover:text-blue-700 inline-flex items-center space-x-1"
              >
                <span>View all</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {recentContacts.length === 0 ? (
              <div className="text-center py-10 px-4 bg-slate-50/50 rounded-xl border border-dashed border-slate-200">
                <Users className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                <h3 className="text-xs font-bold text-slate-700">No contacts recorded yet</h3>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Start populating your CRM by creating your first contact.
                </p>
                <button
                  onClick={onOpenAddModal}
                  className="mt-3.5 inline-flex items-center space-x-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold transition cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add First Contact</span>
                </button>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {recentContacts.map((c) => {
                  const initials = `${c.firstName?.[0] || ''}${c.lastName?.[0] || ''}`.toUpperCase();
                  const badge = categoryColorMap[c.category] || categoryColorMap.Other;
                  const avatarUrl = c.avatar
                    ? c.avatar.startsWith('http')
                      ? c.avatar
                      : `${API_SERVER}${c.avatar}`
                    : null;

                  return (
                    <div
                      key={c._id}
                      className="py-3 flex items-center justify-between hover:bg-slate-50/70 px-2 rounded-xl transition-colors group"
                    >
                      <div className="flex items-center space-x-3 min-w-0">
                        {avatarUrl ? (
                          <img
                            src={avatarUrl}
                            alt={c.firstName}
                            className="w-9 h-9 rounded-xl object-cover border border-slate-200 shadow-2xs flex-shrink-0"
                          />
                        ) : (
                          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-50 to-indigo-100 text-blue-700 font-bold text-xs flex items-center justify-center border border-blue-200/60 shadow-2xs flex-shrink-0">
                            {initials}
                          </div>
                        )}
                        <div className="min-w-0">
                          <Link
                            to={`/contacts/${c._id}`}
                            className="text-xs sm:text-sm font-semibold text-slate-900 group-hover:text-blue-600 transition truncate block"
                          >
                            {c.firstName} {c.lastName}
                          </Link>
                          <div className="flex items-center space-x-2 text-[11px] text-slate-400 mt-0.5">
                            {c.company ? (
                              <span className="truncate max-w-[120px] text-slate-500 font-medium">
                                {c.company}
                              </span>
                            ) : null}
                            <span className={`px-2 py-0.2 rounded-full border text-[9px] font-semibold ${badge}`}>
                              {c.category}
                            </span>
                          </div>
                        </div>
                      </div>

                      <Link
                        to={`/contacts/${c._id}`}
                        className="text-slate-400 hover:text-blue-600 p-1.5 rounded-lg hover:bg-white transition"
                        title="View profile"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-slate-100 mt-3 text-right">
            <Link
              to="/contacts"
              className="text-xs font-medium text-slate-500 hover:text-slate-800 transition"
            >
              Go to Contacts Directory &rarr;
            </Link>
          </div>
        </div>

        {/* RIGHT COLUMN: Compact Upcoming & Overdue Follow-ups */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3.5 border-b border-slate-100 mb-4">
              <div>
                <h2 className="text-base font-bold text-slate-900 tracking-tight">
                  Follow-up Reminders
                </h2>
                <p className="text-xs text-slate-400">Calls, check-ins, and scheduled tasks</p>
              </div>
              <Link
                to="/follow-ups"
                className="text-xs font-semibold text-blue-600 hover:text-blue-700 inline-flex items-center space-x-1"
              >
                <span>View all</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {pendingReminders.length === 0 ? (
              <div className="text-center py-10 px-4 bg-slate-50/50 rounded-xl border border-dashed border-slate-200">
                <Clock className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                <h3 className="text-xs font-bold text-slate-700">No pending follow-ups</h3>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Schedule follow-ups with contacts to never miss a check-in.
                </p>
                <Link
                  to="/follow-ups"
                  className="mt-3.5 inline-flex items-center space-x-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold transition"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Create Reminder</span>
                </Link>
              </div>
            ) : (
              <div className="space-y-2.5">
                {pendingReminders.map((r) => {
                  const { formatted, isOverdue } = formatReminderDate(r.dueDate);
                  return (
                    <div
                      key={r._id}
                      className={`p-3 rounded-xl border transition-all flex items-start justify-between gap-3 ${
                        isOverdue
                          ? 'bg-rose-50/50 border-rose-200/90'
                          : 'bg-slate-50/60 hover:bg-slate-50 border-slate-200/70'
                      }`}
                    >
                      <div className="flex items-start space-x-2.5 min-w-0">
                        <button
                          onClick={() => handleToggleReminder(r._id)}
                          className={`mt-0.5 w-4 h-4 rounded-md border flex items-center justify-center transition cursor-pointer flex-shrink-0 ${
                            isOverdue
                              ? 'border-rose-400 hover:bg-rose-100 text-rose-600'
                              : 'border-slate-300 hover:border-blue-500 hover:bg-blue-50 text-transparent hover:text-blue-600'
                          }`}
                          title="Mark as completed"
                        >
                          <CheckCircle2 className="w-3 h-3" />
                        </button>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-slate-900 leading-snug">
                            {r.title}
                          </p>
                          <div className="flex items-center space-x-2 mt-1 text-[11px]">
                            {r.contact ? (
                              <Link
                                to={`/contacts/${r.contact._id}`}
                                className="font-medium text-blue-600 hover:underline truncate max-w-[140px]"
                              >
                                {r.contact.firstName} {r.contact.lastName}
                              </Link>
                            ) : (
                              <span className="text-slate-400 italic">No contact linked</span>
                            )}
                            <span className="text-slate-300">•</span>
                            <span
                              className={`font-mono text-[10px] ${
                                isOverdue ? 'text-rose-600 font-bold' : 'text-slate-500'
                              }`}
                            >
                              {formatted}
                            </span>
                          </div>
                        </div>
                      </div>

                      {isOverdue && (
                        <span className="px-2 py-0.5 bg-rose-100 text-rose-700 text-[9px] font-bold uppercase rounded-md tracking-wider flex-shrink-0">
                          Overdue
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-slate-100 mt-3 text-right">
            <Link
              to="/follow-ups"
              className="text-xs font-medium text-slate-500 hover:text-slate-800 transition"
            >
              Open Follow-ups Workspace &rarr;
            </Link>
          </div>
        </div>
      </div>

      {/* Floating Toast Notification */}
      <Toast
        message={toast?.message}
        type={toast?.type}
        onClose={() => setToast(null)}
      />
    </div>
  );
};

export default DashboardPage;
