import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Star,
  Edit2,
  Trash2,
  ExternalLink,
  Users,
  SearchX,
  AlertTriangle,
  RotateCcw,
  UserPlus,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import ContactCard from './ContactCard';
import usePagination from '../hooks/usePagination';

const categoryColorMap = {
  Work: 'bg-blue-50 text-blue-700 border-blue-200/80 ring-1 ring-blue-500/10',
  Personal: 'bg-emerald-50 text-emerald-700 border-emerald-200/80 ring-1 ring-emerald-500/10',
  Client: 'bg-purple-50 text-purple-700 border-purple-200/80 ring-1 ring-purple-500/10',
  Other: 'bg-slate-100 text-slate-700 border-slate-200 ring-1 ring-slate-400/10',
};

export const ContactList = ({
  contacts,
  totalDatabaseCount = 0,
  isLoading,
  error,
  onRetry,
  onToggleFavorite,
  onEditContact,
  onDeleteContact,
  onClearFilters,
  onOpenAddModal,
  hasActiveFilters,
  viewMode = 'table',
}) => {
  const safeContacts = Array.isArray(contacts) ? contacts : [];
  const {
    pageIndex,
    pageSize,
    totalPages,
    canPreviousPage,
    canNextPage,
    setTotal,
    nextPage,
    prevPage,
  } = usePagination({ initialPageSize: 9, totalItems: safeContacts.length });

  useEffect(() => {
    setTotal(safeContacts.length);
  }, [safeContacts.length]);

  const paginatedContacts = safeContacts.slice(
    pageIndex * pageSize,
    (pageIndex + 1) * pageSize
  );
  // 1. Loading State (Polished Skeleton Rows)
  if (isLoading) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <div className="h-4 w-28 bg-slate-200 rounded animate-pulse" />
          <div className="h-4 w-16 bg-slate-100 rounded animate-pulse" />
        </div>
        <div className="divide-y divide-slate-100 p-6 space-y-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="flex items-center justify-between py-2 animate-pulse">
              <div className="flex items-center space-x-3.5">
                <div className="w-9 h-9 rounded-xl bg-slate-200" />
                <div className="space-y-1.5">
                  <div className="h-3.5 w-32 bg-slate-200 rounded" />
                  <div className="h-2.5 w-24 bg-slate-100 rounded" />
                </div>
              </div>
              <div className="h-3 w-40 bg-slate-100 rounded hidden md:block" />
              <div className="h-5 w-16 bg-slate-200 rounded-full" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  // 2. Error State with Retry Button
  if (error) {
    return (
      <div className="bg-white rounded-2xl border border-rose-200 p-8 sm:p-10 text-center shadow-sm">
        <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto mb-3.5 border border-rose-100">
          <AlertTriangle className="w-6 h-6" />
        </div>
        <h3 className="text-base font-bold text-slate-900">Failed to load contacts</h3>
        <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">{error}</p>
        {onRetry && (
          <button
            onClick={onRetry}
            className="mt-4 inline-flex items-center space-x-2 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold transition"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Retry Connection</span>
          </button>
        )}
      </div>
    );
  }

  // 3. Empty Directory State (0 Contacts in Database)
  if (!isLoading && totalDatabaseCount === 0 && !hasActiveFilters) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200/80 p-12 sm:p-16 text-center shadow-sm">
        <div className="w-14 h-14 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto mb-4 border border-blue-100 shadow-xs">
          <Users className="w-7 h-7" />
        </div>
        <h3 className="text-base font-bold text-slate-900">Your directory is empty</h3>
        <p className="text-xs text-slate-500 mt-1.5 max-w-sm mx-auto leading-relaxed">
          You haven't added any contacts yet. Get started by recording your first personal or professional contact.
        </p>
        <button
          onClick={onOpenAddModal}
          className="mt-5 inline-flex items-center space-x-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-xl text-xs font-semibold shadow-sm shadow-blue-500/20 transition-all"
        >
          <UserPlus className="w-4 h-4" />
          <span>Add Your First Contact</span>
        </button>
      </div>
    );
  }

  // 4. No Search/Filter Results State (Contacts exist, but filters returned 0)
  if (!isLoading && (!contacts || contacts.length === 0)) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200/80 p-12 text-center shadow-sm">
        <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3.5">
          <SearchX className="w-6 h-6" />
        </div>
        <h3 className="text-base font-bold text-slate-900">No matching contacts found</h3>
        <p className="text-xs text-slate-500 mt-1.5 max-w-sm mx-auto">
          No records match your active search terms or category filters.
        </p>
        <button
          onClick={onClearFilters}
          className="mt-4 inline-flex items-center space-x-1.5 px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset All Filters</span>
        </button>
      </div>
    );
  }

  // 5. Normal Directory Display (Table on Desktop, Cards on Mobile)
  return (
    <div className="space-y-4">
      {/* Section Header with Real Contact Count */}
      <div className="flex items-center justify-between px-1">
        <div className="flex items-center space-x-2.5">
          <h2 className="text-sm font-bold text-slate-900 tracking-tight">
            Contact Records
          </h2>
          <span className="text-[11px] font-semibold bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full border border-slate-200/80">
            {contacts.length} {contacts.length === 1 ? 'contact' : 'contacts'}
          </span>
        </div>
      </div>

      {/* Desktop Table View (hidden when Card Grid mode is selected) */}
      {viewMode !== 'cards' && (
        <div className="hidden md:block bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-sm">
          <table className="min-w-full divide-y divide-slate-100 text-left">
            <thead className="bg-slate-50/80 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
              <tr>
                <th scope="col" className="px-5 py-3 w-10 text-center">
                  <Star className="w-3.5 h-3.5 mx-auto text-slate-400" />
                </th>
                <th scope="col" className="px-5 py-3">
                  Name & Company
                </th>
                <th scope="col" className="px-5 py-3">
                  Email
                </th>
                <th scope="col" className="px-5 py-3">
                  Phone
                </th>
                <th scope="col" className="px-5 py-3">
                  Category
                </th>
                <th scope="col" className="px-5 py-3 text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs sm:text-sm bg-white">
              {paginatedContacts.map((contact) => {
                const firstName = contact?.firstName || '';
                const lastName = contact?.lastName || '';
                const fullName = `${firstName} ${lastName}`.trim() || 'Unnamed Contact';
                const categoryBadge = categoryColorMap[contact?.category] || categoryColorMap.Other;
                const initials = ((firstName[0] || '') + (lastName[0] || '')).toUpperCase() || 'U';

                return (
                  <tr
                    key={contact._id}
                    className="hover:bg-slate-50/70 transition-colors group"
                  >
                    {/* Favorite Toggle Button */}
                    <td className="px-5 py-4 text-center">
                      <button
                        onClick={() => onToggleFavorite(contact._id)}
                        className="p-1 rounded-md text-slate-300 hover:text-amber-500 transition-colors"
                        title={contact.isFavorite ? 'Remove from favorites' : 'Mark as favorite'}
                      >
                        <Star
                          className={`w-4 h-4 transition-transform active:scale-125 ${
                            contact.isFavorite ? 'fill-amber-400 text-amber-500' : 'text-slate-300'
                          }`}
                        />
                      </button>
                    </td>

                    {/* Name + Initials Avatar + Company */}
                    <td className="px-5 py-4">
                      <div className="flex items-center space-x-3">
                        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-50 to-indigo-100 text-blue-700 font-bold text-xs flex items-center justify-center flex-shrink-0 border border-blue-200/60 shadow-xs">
                          {initials}
                        </div>
                        <div className="min-w-0">
                          <Link
                            to={`/contacts/${contact._id}`}
                            className="font-semibold text-slate-900 hover:text-blue-600 transition flex items-center gap-1.5"
                          >
                            <span className="truncate">{fullName}</span>
                            <ExternalLink className="w-3 h-3 text-slate-300 opacity-0 group-hover:opacity-100 transition-opacity text-slate-400" />
                          </Link>
                          <div className="text-xs text-slate-500 truncate">
                            {contact.company ? (
                              <span>
                                {contact.company}
                                {contact.jobTitle ? ` • ${contact.jobTitle}` : ''}
                              </span>
                            ) : (
                              <span className="text-slate-400 italic">No organization</span>
                            )}
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Email */}
                    <td className="px-5 py-4 text-slate-600 font-mono text-xs">
                      <a
                        href={`mailto:${contact.email}`}
                        className="hover:text-blue-600 transition truncate block max-w-[200px]"
                      >
                        {contact.email}
                      </a>
                    </td>

                    {/* Phone */}
                    <td className="px-5 py-4 text-slate-600 font-mono text-xs">
                      <a href={`tel:${contact.phone}`} className="hover:text-blue-600 transition">
                        {contact.phone}
                      </a>
                    </td>

                    {/* Category Pill */}
                    <td className="px-5 py-4">
                      <span
                        className={`inline-block text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${categoryBadge}`}
                      >
                        {contact.category}
                      </span>
                    </td>

                    {/* Row Actions */}
                    <td className="px-5 py-4 text-right">
                      <div className="inline-flex items-center space-x-1">
                        <button
                          onClick={() => onEditContact(contact)}
                          className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50/80 rounded-lg transition"
                          title="Edit contact details"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => onDeleteContact(contact)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50/80 rounded-lg transition"
                          title="Delete contact"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Responsive Card Grid View (always visible on mobile, and on desktop in Cards mode) */}
      <div
        className={`${
          viewMode === 'cards'
            ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4'
            : 'md:hidden grid grid-cols-1 sm:grid-cols-2 gap-3.5'
        }`}
      >
        {paginatedContacts.map((contact) => (
          <ContactCard
            key={contact._id}
            contact={contact}
            onToggleFavorite={onToggleFavorite}
            onEditContact={onEditContact}
            onDeleteContact={onDeleteContact}
          />
        ))}
      </div>

      {/* Pagination Toolbar (powered by usePagination useReducer hook) */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between px-4 py-3 bg-white rounded-xl border border-slate-200/80 text-xs text-slate-600 shadow-2xs">
          <span>
            Page <strong className="text-slate-900">{pageIndex + 1}</strong> of{' '}
            <strong className="text-slate-900">{totalPages}</strong> ({safeContacts.length} total)
          </span>
          <div className="flex items-center space-x-1.5">
            <button
              type="button"
              onClick={prevPage}
              disabled={!canPreviousPage}
              className="inline-flex items-center space-x-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition font-medium"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Prev</span>
            </button>
            <button
              type="button"
              onClick={nextPage}
              disabled={!canNextPage}
              className="inline-flex items-center space-x-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition font-medium"
            >
              <span>Next</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default ContactList;
