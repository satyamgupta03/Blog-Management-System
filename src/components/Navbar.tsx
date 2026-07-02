import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { PenSquare, BookOpen, LayoutDashboard, LogOut, Menu, X, User, ChevronDown, FileEdit, Tag, Search, BarChart3, FileBarChart } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const isActive = (path: string) =>
    location.pathname.startsWith(path) && (path !== '/' || location.pathname === '/')
      ? 'text-blue-600 font-semibold'
      : 'text-gray-600 hover:text-gray-900';

  return (
    <nav className="sticky top-0 z-50 bg-white border-b border-gray-200 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2 font-serif font-bold text-xl text-gray-900 hover:text-blue-600 transition-colors">
            <BookOpen className="w-6 h-6 text-blue-600" />
            BlogManager
          </Link>

          {/* Desktop nav */}
          <div className="hidden md:flex items-center gap-1">
            <Link to="/" className={`text-sm px-3 py-1.5 rounded-lg transition-colors ${isActive('/')}`}>Home</Link>
            <Link to="/blogs" className={`text-sm px-3 py-1.5 rounded-lg transition-colors ${isActive('/blogs')}`}>Blog</Link>
            <Link to="/blogs/search" className={`text-sm px-3 py-1.5 rounded-lg transition-colors ${isActive('/blogs/search')}`}>Search</Link>
            <Link to="/posts" className={`text-sm px-3 py-1.5 rounded-lg transition-colors ${isActive('/posts')}`}>Articles</Link>
            {isAuthenticated && (
              <>
                <Link to="/my-blogs" className={`text-sm px-3 py-1.5 rounded-lg transition-colors ${isActive('/my-blogs')}`}>My Blogs</Link>
                <Link to="/blogs/create" className="btn-primary text-sm flex items-center gap-1.5 ml-2">
                  <PenSquare className="w-4 h-4" /> Write Blog
                </Link>
              </>
            )}
          </div>

          {/* User section */}
          <div className="hidden md:flex items-center gap-3">
            {isAuthenticated ? (
              <div className="relative">
                <button
                  onClick={() => setDropdownOpen(!dropdownOpen)}
                  className="flex items-center gap-2 p-1.5 rounded-lg hover:bg-gray-100 transition-colors"
                >
                  <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-white text-sm font-semibold">
                    {user?.firstName?.[0]?.toUpperCase() ?? user?.username?.[0]?.toUpperCase()}
                  </div>
                  <span className="text-sm font-medium text-gray-700">{user?.username}</span>
                  <ChevronDown className="w-4 h-4 text-gray-400" />
                </button>
                {dropdownOpen && (
                  <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-lg border border-gray-100 py-1 z-50">
                    <div className="px-4 py-2.5 border-b border-gray-100">
                      <p className="text-sm font-semibold text-gray-900">{user?.firstName} {user?.lastName}</p>
                      <p className="text-xs text-gray-500">{user?.email}</p>
                    </div>
                    <Link to="/my-blogs" onClick={() => setDropdownOpen(false)}
                      className="flex items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50">
                      <FileEdit className="w-4 h-4 text-blue-500" /> My Blogs
                    </Link>
                    <Link to="/dashboard" onClick={() => setDropdownOpen(false)}
                      className="flex items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50">
                      <LayoutDashboard className="w-4 h-4 text-gray-400" /> Dashboard
                    </Link>
                    <Link to="/profile" onClick={() => setDropdownOpen(false)}
                      className="flex items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50">
                      <User className="w-4 h-4 text-gray-400" /> Profile
                    </Link>
                    {isAdmin && (
                      <>
                        <Link to="/admin" onClick={() => setDropdownOpen(false)}
                          className="flex items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50">
                          <LayoutDashboard className="w-4 h-4 text-gray-400" /> Admin Panel
                        </Link>
                        <Link to="/admin/dashboard" onClick={() => setDropdownOpen(false)}
                          className="flex items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50">
                          <BarChart3 className="w-4 h-4 text-gray-400" /> Dashboard
                        </Link>
                        <Link to="/admin/reports" onClick={() => setDropdownOpen(false)}
                          className="flex items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50">
                          <FileBarChart className="w-4 h-4 text-gray-400" /> Reports
                        </Link>
                        <Link to="/admin/categories" onClick={() => setDropdownOpen(false)}
                          className="flex items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50">
                          <Tag className="w-4 h-4 text-gray-400" /> Manage Categories
                        </Link>
                      </>
                    )}
                    <div className="border-t border-gray-100 mt-1 pt-1">
                      <button onClick={handleLogout}
                        className="w-full flex items-center gap-2 px-4 py-2 text-sm text-red-600 hover:bg-red-50">
                        <LogOut className="w-4 h-4" /> Sign out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link to="/login" className="btn-secondary text-sm">Sign in</Link>
                <Link to="/register" className="btn-primary text-sm">Get started</Link>
              </div>
            )}
          </div>

          {/* Mobile toggle */}
          <button className="md:hidden p-2 rounded-lg hover:bg-gray-100" onClick={() => setMobileOpen(!mobileOpen)}>
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="md:hidden bg-white border-t border-gray-200 px-4 py-3 space-y-1 animate-fade-in">
          <Link to="/" onClick={() => setMobileOpen(false)} className="block px-3 py-2 text-sm rounded-lg text-gray-700 hover:bg-gray-50">Home</Link>
          <Link to="/blogs" onClick={() => setMobileOpen(false)} className="block px-3 py-2 text-sm rounded-lg text-gray-700 hover:bg-gray-50">Blog</Link>
          <Link to="/blogs/search" onClick={() => setMobileOpen(false)} className="block px-3 py-2 text-sm rounded-lg text-gray-700 hover:bg-gray-50 flex items-center gap-2">
            <Search className="w-4 h-4 text-gray-400" /> Search
          </Link>
          <Link to="/posts" onClick={() => setMobileOpen(false)} className="block px-3 py-2 text-sm rounded-lg text-gray-700 hover:bg-gray-50">Articles</Link>
          {isAuthenticated ? (
            <>
              <Link to="/my-blogs" onClick={() => setMobileOpen(false)} className="block px-3 py-2 text-sm rounded-lg text-gray-700 hover:bg-gray-50">My Blogs</Link>
              <Link to="/dashboard" onClick={() => setMobileOpen(false)} className="block px-3 py-2 text-sm rounded-lg text-gray-700 hover:bg-gray-50">Dashboard</Link>
              <Link to="/profile" onClick={() => setMobileOpen(false)} className="block px-3 py-2 text-sm rounded-lg text-gray-700 hover:bg-gray-50">Profile</Link>
              {isAdmin && <Link to="/admin" onClick={() => setMobileOpen(false)} className="block px-3 py-2 text-sm rounded-lg text-gray-700 hover:bg-gray-50">Admin Panel</Link>}
              {isAdmin && <Link to="/admin/dashboard" onClick={() => setMobileOpen(false)} className="block px-3 py-2 text-sm rounded-lg text-gray-700 hover:bg-gray-50">Dashboard</Link>}
              {isAdmin && <Link to="/admin/reports" onClick={() => setMobileOpen(false)} className="block px-3 py-2 text-sm rounded-lg text-gray-700 hover:bg-gray-50">Reports</Link>}
              {isAdmin && <Link to="/admin/categories" onClick={() => setMobileOpen(false)} className="block px-3 py-2 text-sm rounded-lg text-gray-700 hover:bg-gray-50">Manage Categories</Link>}
              <Link to="/blogs/create" onClick={() => setMobileOpen(false)} className="block px-3 py-2 text-sm text-blue-600 font-medium rounded-lg hover:bg-blue-50">Write Blog</Link>
              <button onClick={handleLogout} className="block w-full text-left px-3 py-2 text-sm text-red-600 rounded-lg hover:bg-red-50">Sign out</button>
            </>
          ) : (
            <>
              <Link to="/login" onClick={() => setMobileOpen(false)} className="block px-3 py-2 text-sm rounded-lg text-gray-700 hover:bg-gray-50">Sign in</Link>
              <Link to="/register" onClick={() => setMobileOpen(false)} className="block px-3 py-2 text-sm text-blue-600 font-medium rounded-lg hover:bg-blue-50">Get started</Link>
            </>
          )}
        </div>
      )}
    </nav>
  );
}
