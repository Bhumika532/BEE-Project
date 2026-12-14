import React from 'react';
import { Link } from 'react-router-dom';
import { Star, Mail, Phone, Building2, Briefcase, Trash2, Edit2, ArrowRight } from 'lucide-react';

const categoryColorMap = {
  Work: 'bg-blue-50 text-blue-700 border-blue-200/80 ring-1 ring-blue-500/10',
  Personal: 'bg-emerald-50 text-emerald-700 border-emerald-200/80 ring-1 ring-emerald-500/10',
  Client: 'bg-purple-50 text-purple-700 border-purple-200/80 ring-1 ring-purple-500/10',
  Other: 'bg-slate-100 text-slate-700 border-slate-200 ring-1 ring-slate-400/10',
};

const API_SERVER = import.meta.env.VITE_API_BASE_URL
  ? import.meta.env.VITE_API_BASE_URL.replace(/\/api\/?$/, '')
  : 'http://localhost:5000';

export const ContactCard = ({
  contact,
  onToggleFavorite,
  onEditContact,
  onDeleteContact,
}) => {
  const categoryStyle = categoryColorMap[contact?.category] || categoryColorMap.Other;
  const firstName = contact?.firstName || '';
  const lastName = contact?.lastName || '';
  const fullName = `${firstName} ${lastName}`.trim() || 'Unnamed Contact';
  const initials = ((firstName[0] || '') + (lastName[0] || '')).toUpperCase() || 'U';
  const avatarUrl = contact?.avatar
    ? contact.avatar.startsWith('http')
      ? contact.avatar
      : `${API_SERVER}${contact.avatar}`
    : null;

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm hover:shadow-md hover:border-slate-300/80 transition-all group flex flex-col justify-between">
      <div>
        {/* Card Header: Initials Avatar, Name & Category */}
        <div className="flex items-start justify-between gap-3 mb-3.5">
          <div className="flex items-center space-x-3 min-w-0">
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={fullName}
                className="w-10 h-10 rounded-xl object-cover border border-slate-200 shadow-xs flex-shrink-0"
              />
            ) : (
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-50 to-indigo-100 text-blue-700 font-bold text-xs flex items-center justify-center border border-blue-200/60 shadow-xs flex-shrink-0">
                {initials}
              </div>
            )}
            <div className="min-w-0">
              <Link
                to={`/contacts/${contact._id}`}
                className="font-semibold text-sm text-slate-900 hover:text-blue-600 transition truncate block"
              >
                {fullName}
              </Link>
              <div className="flex items-center space-x-2 mt-1">
                <span
                  className={`inline-block text-[10px] font-semibold px-2 py-0.5 rounded-full border ${categoryStyle}`}
                >
                  {contact.category}
                </span>
                {contact.company && (
                  <span className="text-xs text-slate-500 truncate max-w-[130px]">
                    {contact.company}
                  </span>
                )}
              </div>
            </div>
          </div>

          <button
            onClick={() => onToggleFavorite(contact._id)}
            className="p-1.5 rounded-lg text-slate-300 hover:text-amber-500 hover:bg-amber-50/70 transition"
            title={contact.isFavorite ? 'Remove from favorites' : 'Mark as favorite'}
          >
            <Star
              className={`w-4 h-4 ${
                contact.isFavorite ? 'fill-amber-400 text-amber-500' : 'text-slate-300'
              }`}
            />
          </button>
        </div>

        {/* Contact Info Details */}
        <div className="space-y-2 text-xs text-slate-600 my-3.5 pt-1 border-t border-slate-100">
          <div className="flex items-center space-x-2 truncate">
            <Mail className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
            <a href={`mailto:${contact.email}`} className="hover:text-blue-600 truncate font-mono text-[11px]">
              {contact.email}
            </a>
          </div>
          <div className="flex items-center space-x-2">
            <Phone className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
            <a href={`tel:${contact.phone}`} className="hover:text-blue-600 font-mono text-[11px]">
              {contact.phone}
            </a>
          </div>
          {contact.jobTitle && (
            <div className="flex items-center space-x-2 truncate">
              <Briefcase className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
              <span className="truncate text-slate-500">{contact.jobTitle}</span>
            </div>
          )}
        </div>
      </div>

      {/* Card Action Footer */}
      <div className="pt-3 border-t border-slate-100 flex items-center justify-between mt-2">
        <Link
          to={`/contacts/${contact._id}`}
          className="inline-flex items-center space-x-1 text-xs font-semibold text-blue-600 hover:text-blue-700 transition"
        >
          <span>View profile</span>
          <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
        </Link>
        <div className="flex items-center space-x-1">
          <button
            onClick={() => onEditContact(contact)}
            className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50/70 rounded-lg transition"
            title="Edit contact"
          >
            <Edit2 className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => onDeleteContact(contact)}
            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50/70 rounded-lg transition"
            title="Delete contact"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default ContactCard;
