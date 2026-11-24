import React from 'react';
import { Search, Star, Filter, ArrowUpDown, X, RotateCcw } from 'lucide-react';

export const SearchFilter = ({
  searchQuery,
  onSearchChange,
  categoryFilter,
  onCategoryChange,
  onlyFavorites,
  onFavoritesToggle,
  sortBy,
  onSortChange,
  onClearFilters,
  hasActiveFilters,
  totalResults,
}) => {
  const categories = ['All', 'Work', 'Personal', 'Client', 'Other'];

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5 shadow-sm space-y-3 lg:space-y-0 lg:flex lg:items-center lg:justify-between lg:gap-3">
      {/* Search Bar Input */}
      <div className="relative flex-1">
        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
          <Search className="w-4 h-4" />
        </div>
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search by name, email, phone, or company..."
          className="w-full pl-10 pr-9 py-2 bg-slate-50/70 border border-slate-200/90 rounded-xl text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
        />
        {searchQuery && (
          <button
            onClick={() => onSearchChange('')}
            className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 transition"
            title="Clear search text"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Filter and Sort Toolbar Controls */}
      <div className="flex flex-wrap items-center gap-2.5 pt-1 lg:pt-0">
        {/* Category Dropdown Filter */}
        <div className="relative inline-flex items-center">
          <div className="absolute left-2.5 pointer-events-none text-slate-400">
            <Filter className="w-3.5 h-3.5" />
          </div>
          <select
            value={categoryFilter}
            onChange={(e) => onCategoryChange(e.target.value)}
            className="pl-8 pr-7 py-2 bg-slate-50/70 hover:bg-slate-50 border border-slate-200/90 rounded-xl text-xs font-medium text-slate-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all cursor-pointer"
          >
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat === 'All' ? 'All Categories' : cat}
              </option>
            ))}
          </select>
        </div>

        {/* Compact Sort Control */}
        <div className="relative inline-flex items-center">
          <div className="absolute left-2.5 pointer-events-none text-slate-400">
            <ArrowUpDown className="w-3.5 h-3.5" />
          </div>
          <select
            value={sortBy}
            onChange={(e) => onSortChange(e.target.value)}
            className="pl-8 pr-7 py-2 bg-slate-50/70 hover:bg-slate-50 border border-slate-200/90 rounded-xl text-xs font-medium text-slate-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all cursor-pointer"
            title="Sort contacts"
          >
            <option value="newest">Sort: Newest Added</option>
            <option value="name-asc">Sort: Name (A to Z)</option>
            <option value="name-desc">Sort: Name (Z to A)</option>
            <option value="company">Sort: Company</option>
            <option value="category">Sort: Category</option>
          </select>
        </div>

        {/* Favorites Toggle Pill */}
        <button
          onClick={onFavoritesToggle}
          className={`inline-flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs font-medium border transition-all ${
            onlyFavorites
              ? 'bg-amber-50 text-amber-800 border-amber-300/80 shadow-xs ring-1 ring-amber-400/20'
              : 'bg-slate-50/70 text-slate-600 border-slate-200/90 hover:bg-slate-100/70'
          }`}
          title="Toggle favorites filter"
        >
          <Star
            className={`w-3.5 h-3.5 ${
              onlyFavorites ? 'fill-amber-400 text-amber-500' : 'text-slate-400'
            }`}
          />
          <span>Favorites</span>
        </button>

        {/* Visible Clear Filters Action (Appears when any filter is active) */}
        {hasActiveFilters && (
          <button
            onClick={onClearFilters}
            className="inline-flex items-center space-x-1.5 px-2.5 py-2 text-xs font-medium text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition"
            title="Reset all filters and search"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        )}
      </div>
    </div>
  );
};

export default SearchFilter;
