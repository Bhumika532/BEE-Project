import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  flexRender,
} from '@tanstack/react-table';
import {
  Star,
  Edit2,
  Trash2,
  ExternalLink,
  ChevronUp,
  ChevronDown,
  ChevronsUpDown,
  ChevronLeft,
  ChevronRight,
  Camera,
  Tag,
} from 'lucide-react';

const categoryColorMap = {
  Work: 'bg-blue-50 text-blue-700 border-blue-200/80 ring-1 ring-blue-500/10',
  Personal: 'bg-emerald-50 text-emerald-700 border-emerald-200/80 ring-1 ring-emerald-500/10',
  Client: 'bg-purple-50 text-purple-700 border-purple-200/80 ring-1 ring-purple-500/10',
  Other: 'bg-slate-100 text-slate-700 border-slate-200 ring-1 ring-slate-400/10',
};

const API_SERVER = import.meta.env.VITE_API_BASE_URL
  ? import.meta.env.VITE_API_BASE_URL.replace(/\/api\/?$/, '')
  : 'http://localhost:5000';

export const TanStackContactTable = ({
  contacts = [],
  onToggleFavorite,
  onEditContact,
  onDeleteContact,
  onUploadPhoto,
}) => {
  const [sorting, setSorting] = useState([]);
  const [pagination, setPagination] = useState({
    pageIndex: 0,
    pageSize: 10,
  });

  const columns = useMemo(
    () => [
      // 1. Star / Favorite column
      {
        id: 'favorite',
        header: () => <Star className="w-3.5 h-3.5 mx-auto text-slate-400" />,
        accessorKey: 'isFavorite',
        enableSorting: true,
        cell: ({ row }) => {
          const contact = row.original;
          return (
            <div className="text-center">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleFavorite(contact._id);
                }}
                className="p-1 rounded-md text-slate-300 hover:text-amber-500 transition-colors"
                title={contact.isFavorite ? 'Remove from favorites' : 'Mark as favorite'}
              >
                <Star
                  className={`w-4 h-4 transition-transform active:scale-125 ${
                    contact.isFavorite ? 'fill-amber-400 text-amber-500' : 'text-slate-300'
                  }`}
                />
              </button>
            </div>
          );
        },
      },

      // 2. Name, Avatar & Company column
      {
        id: 'name',
        header: 'Name & Company',
        accessorFn: (row) => `${row.firstName || ''} ${row.lastName || ''}`.trim(),
        cell: ({ row }) => {
          const contact = row.original;
          const firstName = contact.firstName || '';
          const lastName = contact.lastName || '';
          const fullName = `${firstName} ${lastName}`.trim() || 'Unnamed Contact';
          const initials = ((firstName[0] || '') + (lastName[0] || '')).toUpperCase() || 'U';

          const avatarUrl = contact.avatar
            ? contact.avatar.startsWith('http')
              ? contact.avatar
              : `${API_SERVER}${contact.avatar}`
            : null;

          return (
            <div className="flex items-center space-x-3 py-1">
              {/* Profile Avatar or Initials Badge */}
              <div className="relative group/avatar flex-shrink-0">
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt={fullName}
                    className="w-10 h-10 rounded-xl object-cover border border-slate-200 shadow-2xs"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-50 to-indigo-100 text-blue-700 font-bold text-xs flex items-center justify-center border border-blue-200/60 shadow-2xs">
                    {initials}
                  </div>
                )}
                {onUploadPhoto && (
                  <button
                    onClick={() => onUploadPhoto(contact)}
                    className="absolute -bottom-1 -right-1 w-5 h-5 bg-white border border-slate-200 rounded-full flex items-center justify-center text-slate-500 hover:text-blue-600 shadow-xs opacity-0 group-hover/avatar:opacity-100 transition-opacity"
                    title="Change profile picture"
                  >
                    <Camera className="w-2.5 h-2.5" />
                  </button>
                )}
              </div>

              <div className="min-w-0">
                <Link
                  to={`/contacts/${contact._id}`}
                  className="font-semibold text-slate-900 hover:text-blue-600 transition flex items-center gap-1.5"
                >
                  <span className="truncate">{fullName}</span>
                  <ExternalLink className="w-3 h-3 text-slate-300 opacity-0 group-hover:opacity-100 transition-opacity" />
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
          );
        },
      },

      // 3. Email column
      {
        id: 'email',
        header: 'Email',
        accessorKey: 'email',
        cell: ({ row }) => (
          <a
            href={`mailto:${row.original.email}`}
            className="text-slate-600 hover:text-blue-600 font-mono text-xs transition truncate block max-w-[190px]"
          >
            {row.original.email}
          </a>
        ),
      },

      // 4. Phone column
      {
        id: 'phone',
        header: 'Phone',
        accessorKey: 'phone',
        cell: ({ row }) => (
          <a
            href={`tel:${row.original.phone}`}
            className="text-slate-600 hover:text-blue-600 font-mono text-xs transition"
          >
            {row.original.phone}
          </a>
        ),
      },

      // 5. Category column
      {
        id: 'category',
        header: 'Category',
        accessorKey: 'category',
        cell: ({ row }) => {
          const category = row.original.category || 'Other';
          const badgeClass = categoryColorMap[category] || categoryColorMap.Other;
          return (
            <span
              className={`inline-block text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${badgeClass}`}
            >
              {category}
            </span>
          );
        },
      },

      // 6. Tags column
      {
        id: 'tags',
        header: 'Tags',
        accessorKey: 'tags',
        enableSorting: false,
        cell: ({ row }) => {
          const tags = row.original.tags || [];
          if (!tags.length) {
            return <span className="text-slate-300 text-xs">—</span>;
          }
          return (
            <div className="flex flex-wrap gap-1 max-w-[160px]">
              {tags.slice(0, 2).map((t, i) => (
                <span
                  key={i}
                  className="inline-flex items-center space-x-1 px-1.5 py-0.5 rounded-md text-[10px] bg-slate-100 text-slate-600 font-medium border border-slate-200"
                >
                  <Tag className="w-2.5 h-2.5 text-slate-400" />
                  <span>{t}</span>
                </span>
              ))}
              {tags.length > 2 && (
                <span className="text-[10px] text-slate-400 font-semibold self-center">
                  +{tags.length - 2}
                </span>
              )}
            </div>
          );
        },
      },

      // 7. Actions column
      {
        id: 'actions',
        header: () => <div className="text-right">Actions</div>,
        enableSorting: false,
        cell: ({ row }) => {
          const contact = row.original;
          return (
            <div className="flex items-center justify-end space-x-1">
              {onUploadPhoto && (
                <button
                  type="button"
                  onClick={() => onUploadPhoto(contact)}
                  className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50/80 rounded-lg transition"
                  title="Upload profile picture"
                >
                  <Camera className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => onEditContact(contact)}
                className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50/80 rounded-lg transition"
                title="Edit contact details"
              >
                <Edit2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onDeleteContact(contact)}
                className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50/80 rounded-lg transition"
                title="Delete contact"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          );
        },
      },
    ],
    [onToggleFavorite, onEditContact, onDeleteContact, onUploadPhoto]
  );

  // TanStack Table Instance
  const table = useReactTable({
    data: contacts,
    columns,
    state: {
      sorting,
      pagination,
    },
    onSortingChange: setSorting,
    onPaginationChange: setPagination,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });

  const totalRows = contacts.length;
  const startRow = pagination.pageIndex * pagination.pageSize + 1;
  const endRow = Math.min((pagination.pageIndex + 1) * pagination.pageSize, totalRows);

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-sm">
      {/* TanStack Data Table */}
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-100 text-left">
          <thead className="bg-slate-50/80 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map((header) => {
                  const canSort = header.column.getCanSort();
                  const isSorted = header.column.getIsSorted();

                  return (
                    <th
                      key={header.id}
                      scope="col"
                      className={`px-5 py-3.5 ${
                        header.id === 'favorite' ? 'w-10 text-center' : ''
                      }`}
                    >
                      {header.isPlaceholder ? null : canSort ? (
                        <div
                          className="flex items-center space-x-1.5 cursor-pointer select-none hover:text-slate-800 transition"
                          onClick={header.column.getToggleSortingHandler()}
                        >
                          <span>
                            {flexRender(header.column.columnDef.header, header.getContext())}
                          </span>
                          <span className="text-slate-400">
                            {isSorted === 'asc' ? (
                              <ChevronUp className="w-3.5 h-3.5 text-blue-600" />
                            ) : isSorted === 'desc' ? (
                              <ChevronDown className="w-3.5 h-3.5 text-blue-600" />
                            ) : (
                              <ChevronsUpDown className="w-3 h-3 text-slate-300" />
                            )}
                          </span>
                        </div>
                      ) : (
                        flexRender(header.column.columnDef.header, header.getContext())
                      )}
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody className="divide-y divide-slate-100 text-xs sm:text-sm bg-white">
            {table.getRowModel().rows.map((row) => (
              <tr
                key={row.id}
                className="hover:bg-slate-50/70 transition-colors group"
              >
                {row.getVisibleCells().map((cell) => (
                  <td key={cell.id} className="px-5 py-3.5">
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* TanStack Table Pagination Toolbar */}
      {totalRows > 0 && (
        <div className="px-5 py-3 border-t border-slate-100 bg-slate-50/50 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-600">
          <div className="flex items-center space-x-2">
            <span>
              Showing <strong className="text-slate-900">{startRow}</strong> to{' '}
              <strong className="text-slate-900">{endRow}</strong> of{' '}
              <strong className="text-slate-900">{totalRows}</strong> contacts
            </span>
          </div>

          <div className="flex items-center space-x-4">
            {/* Page Size Selector */}
            <div className="flex items-center space-x-1.5">
              <span className="text-slate-500">Rows per page:</span>
              <select
                value={table.getState().pagination.pageSize}
                onChange={(e) => table.setPageSize(Number(e.target.value))}
                className="px-2 py-1 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer"
              >
                {[5, 10, 20, 50].map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>
            </div>

            {/* Pagination Controls */}
            <div className="flex items-center space-x-1">
              <button
                type="button"
                onClick={() => table.previousPage()}
                disabled={!table.getCanPreviousPage()}
                className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition"
                title="Previous page"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <span className="px-2 font-medium text-slate-700">
                Page {table.getState().pagination.pageIndex + 1} of {table.getPageCount() || 1}
              </span>
              <button
                type="button"
                onClick={() => table.nextPage()}
                disabled={!table.getCanNextPage()}
                className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition"
                title="Next page"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TanStackContactTable;
