import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Star,
  Briefcase,
  Building,
  ArrowDown,
  Sparkles,
  Search,
  FileText,
  Lock,
  ArrowRight,
  UserPlus,
  Download,
  UploadCloud,
  LayoutGrid,
  Table,
} from 'lucide-react';
import contactService from '../api/contactService';
import { useAuth } from '../context/AuthContext';
import useDebounce from '../hooks/useDebounce';
import SearchFilter from '../components/SearchFilter';
import ContactList from '../components/ContactList';
import TanStackContactTable from '../components/TanStackContactTable';
import ContactFormModal from '../components/ContactFormModal';
import AvatarUploadModal from '../components/AvatarUploadModal';
import CsvImportModal from '../components/CsvImportModal';
import ConfirmModal from '../components/ConfirmModal';
import Toast from '../components/Toast';

export const ContactListPage = ({ isAddModalTriggered, onCloseAddTrigger }) => {
  const { isAuthenticated, user } = useAuth();
  const [contacts, setContacts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // View Mode: 'table' (CE-2 TanStack Table) or 'cards' (Grid view)
  const [viewMode, setViewMode] = useState('table');

  // Filters & Sorting state
  const [searchQuery, setSearchQuery] = useState('');
  const debouncedSearch = useDebounce(searchQuery, 250);
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [sortBy, setSortBy] = useState('newest');

  // Modals state
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [editingContact, setEditingContact] = useState(null);
  const [deletingContact, setDeletingContact] = useState(null);
  const [avatarContact, setAvatarContact] = useState(null);
  const [isCsvModalOpen, setIsCsvModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Toast feedback
  const [toast, setToast] = useState(null);

  // Fetch contacts belonging to the authenticated user
  const fetchContacts = useCallback(async () => {
    if (!isAuthenticated) {
      setIsLoading(false);
      setContacts([]);
      return;
    }

    try {
      setIsLoading(true);
      setError(null);
      const params = {};
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      if (categoryFilter !== 'All') params.category = categoryFilter;
      if (onlyFavorites) params.favorite = 'true';

      const response = await contactService.getAll(params);
      setContacts(Array.isArray(response.data) ? response.data : []);
    } catch (err) {
      console.error('Error fetching contacts:', err);
      setError(
        err.response?.data?.message ||
          'Failed to connect to backend API server. Please ensure you are logged in.'
      );
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated, debouncedSearch, categoryFilter, onlyFavorites]);

  // Fetch when debounced search or filter changes
  useEffect(() => {
    fetchContacts();
  }, [fetchContacts]);

  // Listen for global contact updates (e.g. contact added via global modal)
  useEffect(() => {
    const handleContactUpdated = () => {
      fetchContacts();
    };
    window.addEventListener('contact-updated', handleContactUpdated);
    return () => window.removeEventListener('contact-updated', handleContactUpdated);
  }, [fetchContacts]);

  // Client-side sorting for instant UI response in harmony with search/filters
  const sortedContacts = useMemo(() => {
    const list = Array.isArray(contacts) ? [...contacts] : [];
    switch (sortBy) {
      case 'name-asc':
        return list.sort((a, b) => {
          const nameA = `${a?.firstName || ''} ${a?.lastName || ''}`.trim();
          const nameB = `${b?.firstName || ''} ${b?.lastName || ''}`.trim();
          return nameA.localeCompare(nameB);
        });
      case 'name-desc':
        return list.sort((a, b) => {
          const nameA = `${a?.firstName || ''} ${a?.lastName || ''}`.trim();
          const nameB = `${b?.firstName || ''} ${b?.lastName || ''}`.trim();
          return nameB.localeCompare(nameA);
        });
      case 'company':
        return list.sort((a, b) => (a?.company || '').localeCompare(b?.company || ''));
      case 'category':
        return list.sort((a, b) => (a?.category || '').localeCompare(b?.category || ''));
      case 'newest':
      default:
        return list.sort((a, b) => new Date(b?.createdAt || 0) - new Date(a?.createdAt || 0));
    }
  }, [contacts, sortBy]);

  // Handle Create or Update submission
  const handleSaveContact = async (formData) => {
    try {
      setIsSubmitting(true);
      if (editingContact) {
        const res = await contactService.update(editingContact._id, formData);
        setToast({ message: 'Contact updated successfully!', type: 'success' });
        setContacts((prev) =>
          prev.map((c) => (c._id === editingContact._id ? res.data : c))
        );
      } else {
        const res = await contactService.create(formData);
        setToast({ message: 'New contact saved to your workspace!', type: 'success' });
        setContacts((prev) => [res.data, ...prev]);
      }
      window.dispatchEvent(new CustomEvent('contact-updated'));
      setIsFormModalOpen(false);
      setEditingContact(null);
    } catch (err) {
      const errorMsg =
        err.response?.data?.errors?.join(', ') ||
        err.response?.data?.message ||
        'Failed to save contact';
      setToast({ message: errorMsg, type: 'error' });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle Delete Confirmation
  const handleConfirmDelete = async () => {
    if (!deletingContact) return;
    try {
      setIsDeleting(true);
      await contactService.delete(deletingContact._id);
      setContacts((prev) => prev.filter((c) => c._id !== deletingContact._id));
      setToast({ message: 'Contact deleted successfully', type: 'success' });
      setDeletingContact(null);
      window.dispatchEvent(new CustomEvent('contact-updated'));
    } catch (err) {
      setToast({
        message: err.response?.data?.message || 'Failed to delete contact',
        type: 'error',
      });
    } finally {
      setIsDeleting(false);
    }
  };

  // Handle Toggle Favorite
  const handleToggleFavorite = async (contactId) => {
    try {
      const res = await contactService.toggleFavorite(contactId);
      setContacts((prev) =>
        prev.map((c) => (c._id === contactId ? res.data : c))
      );
      setToast({
        message: res.message || 'Favorite status updated',
        type: 'success',
      });
      window.dispatchEvent(new CustomEvent('contact-updated'));
    } catch (err) {
      setToast({ message: 'Failed to update favorite status', type: 'error' });
    }
  };

  // Handle CSV Export (CE-2 json2csv)
  const handleExportCsv = async () => {
    try {
      const blob = await contactService.exportCsv();
      const url = window.URL.createObjectURL(new Blob([blob]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute(
        'download',
        `contacts_export_${new Date().toISOString().split('T')[0]}.csv`
      );
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setToast({ message: 'Contacts exported to CSV successfully!', type: 'success' });
    } catch (err) {
      setToast({ message: 'Failed to export contacts to CSV', type: 'error' });
    }
  };

  // Edit contact trigger
  const handleOpenEdit = (contact) => {
    setEditingContact(contact);
    setIsFormModalOpen(true);
  };

  // Clear all filters handler
  const handleClearFilters = () => {
    setSearchQuery('');
    setCategoryFilter('All');
    setOnlyFavorites(false);
    setSortBy('newest');
  };

  const hasActiveFilters = Boolean(
    searchQuery.trim() !== '' || categoryFilter !== 'All' || onlyFavorites || sortBy !== 'newest'
  );

  // Compute summary metrics safely
  const totalCount = Array.isArray(contacts) ? contacts.length : 0;
  const favoriteCount = Array.isArray(contacts) ? contacts.filter((c) => c?.isFavorite).length : 0;
  const workCount = Array.isArray(contacts) ? contacts.filter((c) => c?.category === 'Work').length : 0;
  const clientCount = Array.isArray(contacts) ? contacts.filter((c) => c?.category === 'Client').length : 0;

  return (
    <div className="w-full">
      {/* 1. TOP INTRODUCTION / HERO SECTION WITH AMBIENT GLOW */}
      <section className="relative overflow-hidden bg-gradient-to-b from-blue-50/70 via-indigo-50/20 to-transparent border-b border-slate-200/60 py-14 sm:py-20">
        {/* Subtle Ambient Light Effect */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-48 bg-gradient-to-r from-blue-200/20 via-indigo-200/30 to-purple-200/20 blur-3xl pointer-events-none -z-10" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            {/* Visual Accent Pill */}
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-blue-100/70 border border-blue-200/80 text-blue-800 text-xs font-semibold mb-4 shadow-2xs">
              <Sparkles className="w-3.5 h-3.5 text-blue-600" />
              <span>Contact Management & Mini CRM</span>
            </div>

            {/* Main Headline */}
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-slate-900 tracking-tight leading-[1.15]">
              Every connection, <br className="hidden sm:inline" />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700">
                all in one place.
              </span>
            </h1>

            {/* Short Description */}
            <p className="text-sm sm:text-base text-slate-600 mt-4 leading-relaxed max-w-2xl">
              ContactFlow brings clarity to your personal and professional network. Effortlessly search,
              organize by category, star favorites, and keep essential contact details right at your fingertips.
            </p>

            {/* Context-Aware CTA */}
            <div className="mt-7 flex flex-wrap items-center gap-3.5">
              {isAuthenticated ? (
                <button
                  onClick={() => {
                    document.getElementById('workspace')?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="inline-flex items-center space-x-2 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all shadow-sm shadow-blue-500/20 hover:shadow cursor-pointer group"
                >
                  <span>Explore your contacts</span>
                  <ArrowDown className="w-4 h-4 group-hover:translate-y-0.5 transition-transform" />
                </button>
              ) : (
                <>
                  <Link
                    to="/signup"
                    className="inline-flex items-center space-x-2 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all shadow-sm shadow-blue-500/20 hover:shadow cursor-pointer group"
                  >
                    <span>Get Started Free</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                  </Link>
                  <Link
                    to="/login"
                    className="inline-flex items-center space-x-2 bg-white hover:bg-slate-50 text-slate-700 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold border border-slate-200 transition-all shadow-2xs"
                  >
                    <span>Sign In</span>
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 2. AUTHENTICATED CONTACT MANAGER WORKSPACE OR GUEST ONBOARDING PROMPT */}
      {isAuthenticated ? (
        <section
          id="workspace"
          className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 space-y-8 scroll-mt-16 animate-in fade-in duration-300"
        >
          {/* Section Heading & Action Toolbar */}
          <div className="flex flex-col md:flex-row md:items-center md:justify-between pb-4 border-b border-slate-200/70 gap-3">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
                Your Contact Workspace
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                Logged in as <span className="font-semibold text-slate-700">{user?.name}</span> ({user?.email})
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 self-start md:self-auto">
              {/* View Switcher (TanStack Table vs Card Grid) */}
              <div className="inline-flex items-center p-0.5 bg-slate-100 rounded-xl border border-slate-200/80 mr-1">
                <button
                  type="button"
                  onClick={() => setViewMode('table')}
                  className={`inline-flex items-center space-x-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                    viewMode === 'table'
                      ? 'bg-white text-blue-700 shadow-2xs'
                      : 'text-slate-500 hover:text-slate-900'
                  }`}
                  title="TanStack Data Table View"
                >
                  <Table className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Table</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('cards')}
                  className={`inline-flex items-center space-x-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                    viewMode === 'cards'
                      ? 'bg-white text-blue-700 shadow-2xs'
                      : 'text-slate-500 hover:text-slate-900'
                  }`}
                  title="Card Grid View"
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Cards</span>
                </button>
              </div>

              {/* Import CSV */}
              <button
                type="button"
                onClick={() => setIsCsvModalOpen(true)}
                className="inline-flex items-center space-x-1.5 px-3 py-2 bg-white hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-semibold border border-slate-200 transition shadow-2xs cursor-pointer"
                title="Batch import contacts from CSV"
              >
                <UploadCloud className="w-3.5 h-3.5 text-slate-500" />
                <span>Import CSV</span>
              </button>

              {/* Export CSV */}
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center space-x-1.5 px-3 py-2 bg-white hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-semibold border border-slate-200 transition shadow-2xs cursor-pointer"
                title="Export contacts to CSV file"
              >
                <Download className="w-3.5 h-3.5 text-slate-500" />
                <span>Export CSV</span>
              </button>

              {/* New Contact */}
              <button
                onClick={() => {
                  setEditingContact(null);
                  setIsFormModalOpen(true);
                }}
                className="inline-flex items-center space-x-2 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all shadow-sm shadow-blue-500/20 hover:shadow cursor-pointer"
              >
                <UserPlus className="w-4 h-4" />
                <span>New Contact</span>
              </button>
            </div>
          </div>

          {/* 4 Dashboard Statistics Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
            {/* Total Contacts Card */}
            <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200/80 shadow-xs hover:border-slate-300/80 hover:shadow-sm transition-all group">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  Total Contacts
                </span>
                <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center border border-blue-100/80 group-hover:scale-105 transition-transform">
                  <Users className="w-4 h-4" />
                </div>
              </div>
              <div className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                {totalCount}
              </div>
              <p className="text-[11px] text-slate-400 mt-1 font-medium">Recorded in directory</p>
            </div>

            {/* Favorites Card */}
            <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200/80 shadow-xs hover:border-slate-300/80 hover:shadow-sm transition-all group">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  Favorites
                </span>
                <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-500 flex items-center justify-center border border-amber-100/80 group-hover:scale-105 transition-transform">
                  <Star className="w-4 h-4 fill-amber-400" />
                </div>
              </div>
              <div className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                {favoriteCount}
              </div>
              <p className="text-[11px] text-slate-400 mt-1 font-medium">Starred connections</p>
            </div>

            {/* Work Contacts Card */}
            <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200/80 shadow-xs hover:border-slate-300/80 hover:shadow-sm transition-all group">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  Work
                </span>
                <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center border border-indigo-100/80 group-hover:scale-105 transition-transform">
                  <Briefcase className="w-4 h-4" />
                </div>
              </div>
              <div className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                {workCount}
              </div>
              <p className="text-[11px] text-slate-400 mt-1 font-medium">Internal colleagues</p>
            </div>

            {/* Clients Card */}
            <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200/80 shadow-xs hover:border-slate-300/80 hover:shadow-sm transition-all group">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  Clients
                </span>
                <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center border border-purple-100/80 group-hover:scale-105 transition-transform">
                  <Building className="w-4 h-4" />
                </div>
              </div>
              <div className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                {clientCount}
              </div>
              <p className="text-[11px] text-slate-400 mt-1 font-medium">Client organizations</p>
            </div>
          </div>

          {/* Contact Toolbar Section */}
          <SearchFilter
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            categoryFilter={categoryFilter}
            onCategoryChange={setCategoryFilter}
            onlyFavorites={onlyFavorites}
            onFavoritesToggle={() => setOnlyFavorites((prev) => !prev)}
            sortBy={sortBy}
            onSortChange={setSortBy}
            onClearFilters={handleClearFilters}
            hasActiveFilters={hasActiveFilters}
            totalResults={sortedContacts.length}
          />

          {/* Main Directory Table / Cards Section */}
          {viewMode === 'table' && !isLoading && !error && contacts.length > 0 ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between px-1">
                <div className="flex items-center space-x-2.5">
                  <h2 className="text-sm font-bold text-slate-900 tracking-tight">
                    Contact Records (TanStack Table)
                  </h2>
                  <span className="text-[11px] font-semibold bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full border border-blue-200/80">
                    {sortedContacts.length} {sortedContacts.length === 1 ? 'contact' : 'contacts'}
                  </span>
                </div>
              </div>

              <TanStackContactTable
                contacts={sortedContacts}
                onToggleFavorite={handleToggleFavorite}
                onEditContact={handleOpenEdit}
                onDeleteContact={(contact) => setDeletingContact(contact)}
                onUploadPhoto={(contact) => setAvatarContact(contact)}
              />
            </div>
          ) : (
            <ContactList
              contacts={sortedContacts}
              totalDatabaseCount={contacts.length}
              isLoading={isLoading}
              error={error}
              onRetry={fetchContacts}
              onToggleFavorite={handleToggleFavorite}
              onEditContact={handleOpenEdit}
              onDeleteContact={(contact) => setDeletingContact(contact)}
              onClearFilters={handleClearFilters}
              onOpenAddModal={() => {
                setEditingContact(null);
                setIsFormModalOpen(true);
              }}
              hasActiveFilters={hasActiveFilters}
              viewMode={viewMode}
            />
          )}
        </section>
      ) : (
        /* GUEST / UNLOGGED VISITOR WORKSPACE PREVIEW */
        <section
          id="workspace"
          className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center scroll-mt-16"
        >
          <div className="max-w-md mx-auto bg-white rounded-2xl border border-slate-200/80 p-8 shadow-sm space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto border border-blue-100">
              <Lock className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-slate-900">Your Private Workspace</h3>
            <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
              Sign in to manage your contacts, organize categories, and access real-time persistence with MongoDB Atlas.
            </p>
            <div className="pt-2 flex items-center justify-center space-x-3">
              <Link
                to="/login"
                className="inline-flex items-center space-x-1.5 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-xl text-xs font-semibold transition shadow-sm"
              >
                <span>Sign In</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <Link
                to="/signup"
                className="inline-flex items-center space-x-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2 rounded-xl text-xs font-semibold transition"
              >
                <span>Create Account</span>
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* 3. BENEFITS SECTION */}
      <section className="bg-gradient-to-b from-slate-50/50 via-blue-50/30 to-slate-50/80 border-t border-slate-200/70 py-16 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              Built around the way you connect
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-2 leading-relaxed">
              Three essential capabilities designed for everyday simplicity and quick access to people who matter.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
            {/* Benefit 1: Quick Search */}
            <div className="bg-white p-6 sm:p-7 rounded-2xl border border-slate-200/80 shadow-xs hover:border-slate-300 hover:shadow-sm transition-all group">
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center border border-blue-100 mb-4 group-hover:scale-105 transition-transform">
                <Search className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-slate-900 mb-1.5">
                Find Contacts Quickly
              </h3>
              <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
                Locate colleagues, clients, or friends instantly using real-time search across names, phone numbers, and organizations.
              </p>
            </div>

            {/* Benefit 2: Organize Favorites & Categories */}
            <div className="bg-white p-6 sm:p-7 rounded-2xl border border-slate-200/80 shadow-xs hover:border-slate-300 hover:shadow-sm transition-all group">
              <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center border border-amber-100 mb-4 group-hover:scale-105 transition-transform">
                <Star className="w-5 h-5 fill-amber-400 text-amber-500" />
              </div>
              <h3 className="text-base font-bold text-slate-900 mb-1.5">
                Organize Favorites & Categories
              </h3>
              <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
                Segment connections into Work, Personal, and Client categories, and star important contacts for priority single-click access.
              </p>
            </div>

            {/* Benefit 3: Complete Details in One Place */}
            <div className="bg-white p-6 sm:p-7 rounded-2xl border border-slate-200/80 shadow-xs hover:border-slate-300 hover:shadow-sm transition-all group">
              <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center border border-indigo-100 mb-4 group-hover:scale-105 transition-transform">
                <FileText className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-slate-900 mb-1.5">
                Manage Details in One Place
              </h3>
              <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
                Keep verified email addresses, phone numbers, organizational roles, and customized context notes organized in dedicated profiles.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Add / Edit Form Modal */}
      <ContactFormModal
        isOpen={isFormModalOpen}
        onClose={() => {
          setIsFormModalOpen(false);
          setEditingContact(null);
        }}
        onSubmitContact={handleSaveContact}
        initialData={editingContact}
        isSubmitting={isSubmitting}
      />

      {/* Confirm Delete Modal */}
      <ConfirmModal
        isOpen={Boolean(deletingContact)}
        title="Delete Contact"
        message={`Are you sure you want to delete ${deletingContact?.firstName} ${deletingContact?.lastName || ''}? This will permanently remove the record from your database.`}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeletingContact(null)}
        isDeleting={isDeleting}
      />

      {/* Profile Picture Upload Modal (CE-2 Multer) */}
      <AvatarUploadModal
        isOpen={Boolean(avatarContact)}
        onClose={() => setAvatarContact(null)}
        contact={avatarContact}
        onAvatarUpdated={() => {
          fetchContacts();
          setToast({ message: 'Profile photo updated successfully!', type: 'success' });
          window.dispatchEvent(new CustomEvent('contact-updated'));
        }}
      />

      {/* CSV Import Modal (CE-2 csv-parse) */}
      <CsvImportModal
        isOpen={isCsvModalOpen}
        onClose={() => setIsCsvModalOpen(false)}
        onImportComplete={() => {
          fetchContacts();
          setToast({ message: 'CSV contacts imported successfully!', type: 'success' });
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

export default ContactListPage;
