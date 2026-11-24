import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Users, Plus, LogOut, ChevronDown, LayoutDashboard, CalendarClock } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const Navbar = ({ onOpenAddModal }) => {
  const { user, isAuthenticated, logout } = useAuth();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();

  // Close dropdown menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setIsMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = () => {
    setIsMenuOpen(false);
    logout();
    navigate('/login');
  };

  const userInitials = user?.name
    ? user.name
        .split(' ')
        .map((n) => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2)
    : 'U';

  return (
    <header className="bg-white/90 backdrop-blur-md border-b border-slate-200/80 sticky top-0 z-30 transition-all">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Brand Logo & Title */}
          <Link to="/" className="flex items-center space-x-3 group">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex items-center justify-center shadow-sm shadow-blue-500/25 group-hover:scale-[1.02] transition-transform">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <span className="font-bold text-base text-slate-900 tracking-tight leading-none block">
                BEE <span className="text-blue-600 font-extrabold">ContactFlow</span>
              </span>
              <p className="text-[11px] text-slate-500 font-medium mt-0.5">
                Contact Manager & Mini CRM
              </p>
            </div>
          </Link>

          {/* Minimal Main Navigation (When Authenticated) */}
          {isAuthenticated && (
            <nav className="hidden sm:flex items-center space-x-1 md:space-x-2">
              <Link
                to="/"
                className={`inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                  location.pathname === '/'
                    ? 'bg-blue-50 text-blue-700 shadow-2xs font-bold border border-blue-200/60'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/70'
                }`}
              >
                <LayoutDashboard className="w-3.5 h-3.5" />
                <span>Dashboard</span>
              </Link>

              <Link
                to="/contacts"
                className={`inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                  location.pathname === '/contacts' || location.pathname.startsWith('/contacts/')
                    ? 'bg-blue-50 text-blue-700 shadow-2xs font-bold border border-blue-200/60'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/70'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>Contacts</span>
              </Link>

              <Link
                to="/follow-ups"
                className={`inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                  location.pathname === '/follow-ups'
                    ? 'bg-blue-50 text-blue-700 shadow-2xs font-bold border border-blue-200/60'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/70'
                }`}
              >
                <CalendarClock className="w-3.5 h-3.5" />
                <span>Follow-ups</span>
              </Link>
            </nav>
          )}

          {/* Right Action Controls */}
          <div className="flex items-center space-x-3">
            {isAuthenticated ? (
              <>
                {/* Single Prominent Add Contact CTA */}
                <button
                  onClick={onOpenAddModal}
                  className="inline-flex items-center space-x-2 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white px-3.5 py-2 rounded-xl text-xs font-semibold transition-all shadow-sm shadow-blue-500/20 hover:shadow focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span className="hidden sm:inline">New Contact</span>
                </button>

                {/* User Dropdown Menu */}
                <div className="relative" ref={menuRef}>
                  <button
                    onClick={() => setIsMenuOpen(!isMenuOpen)}
                    className="flex items-center space-x-2 p-1.5 rounded-xl hover:bg-slate-100/80 transition-colors focus:outline-none cursor-pointer"
                    title="User account menu"
                  >
                    <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-blue-100 to-indigo-100 text-blue-700 font-bold text-xs flex items-center justify-center border border-blue-200/60 shadow-2xs">
                      {userInitials}
                    </div>
                    <span className="hidden md:inline text-xs font-semibold text-slate-700 max-w-[120px] truncate">
                      {user?.name}
                    </span>
                    <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                  </button>

                  {/* Dropdown Panel */}
                  {isMenuOpen && (
                    <div className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-lg border border-slate-200/80 py-2 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                      <div className="px-4 py-2.5 border-b border-slate-100">
                        <p className="text-xs font-bold text-slate-900 truncate">
                          {user?.name}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate mt-0.5">
                          {user?.email}
                        </p>
                      </div>

                      <div className="p-1.5">
                        <button
                          onClick={handleLogout}
                          className="w-full flex items-center space-x-2.5 px-3 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 rounded-xl transition-colors text-left cursor-pointer"
                        >
                          <LogOut className="w-3.5 h-3.5" />
                          <span>Log Out</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </>
            ) : (
              /* Public / Guest Visitors */
              <div className="flex items-center space-x-2">
                <Link
                  to="/login"
                  className="px-3.5 py-2 text-xs font-semibold text-slate-700 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition"
                >
                  Log In
                </Link>
                <Link
                  to="/signup"
                  className="px-3.5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition shadow-sm shadow-blue-500/20"
                >
                  Sign Up
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Mobile Navigation Sub-bar */}
        {isAuthenticated && (
          <div className="flex sm:hidden items-center justify-around py-2 border-t border-slate-100 bg-slate-50/60 -mx-4 px-4">
            <Link
              to="/"
              className={`inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg text-xs font-medium transition ${
                location.pathname === '/' ? 'text-blue-600 font-bold bg-white shadow-2xs' : 'text-slate-600'
              }`}
            >
              <LayoutDashboard className="w-3.5 h-3.5" />
              <span>Dashboard</span>
            </Link>
            <Link
              to="/contacts"
              className={`inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg text-xs font-medium transition ${
                location.pathname === '/contacts' || location.pathname.startsWith('/contacts/')
                  ? 'text-blue-600 font-bold bg-white shadow-2xs'
                  : 'text-slate-600'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Contacts</span>
            </Link>
            <Link
              to="/follow-ups"
              className={`inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg text-xs font-medium transition ${
                location.pathname === '/follow-ups' ? 'text-blue-600 font-bold bg-white shadow-2xs' : 'text-slate-600'
              }`}
            >
              <CalendarClock className="w-3.5 h-3.5" />
              <span>Follow-ups</span>
            </Link>
          </div>
        )}
      </div>
    </header>
  );
};

export default Navbar;
