import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import BlitzCodeLogo from './BlitzCodeLogo';
import Icon from './Icon';

const Navbar = () => {
  const { user, logout, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <header className="flex justify-between items-center w-full px-8 h-16 sticky top-0 bg-background/80 backdrop-blur-md border-b border-outline-variant z-50">
      <div className="flex items-center gap-8">
        <Link to="/" className="hover:opacity-90 transition-opacity">
          <BlitzCodeLogo showText={true} />
        </Link>
        
        <nav className="hidden md:flex items-center gap-6 h-full">
          <Link to="/problems" className="font-medium text-sm text-on-surface-variant hover:text-on-surface premium-transition">
            Problems
          </Link>
          {isAuthenticated && (
            <Link to="/dashboard" className="font-medium text-sm text-on-surface-variant hover:text-on-surface premium-transition">
              Dashboard
            </Link>
          )}
          {isAuthenticated && (user?.role === 'admin' || user?.role === 'superadmin') && (
            <>
              <Link to="/admin/panel" className="font-medium text-sm text-secondary hover:text-cyan-400 premium-transition flex items-center gap-1">
                <Icon name="admin_panel_settings" className="w-4 h-4" />
                Admin Panel
              </Link>
              <Link to="/admin/create-problem" className="font-medium text-sm text-primary hover:text-indigo-400 premium-transition flex items-center gap-1">
                <Icon name="add_box" className="w-4 h-4" />
                Create Problem
              </Link>
            </>
          )}
        </nav>
      </div>

      <div className="flex items-center gap-4">
        {isAuthenticated ? (
          <div className="flex items-center gap-4">
            <span className="hidden sm:flex items-center gap-1.5 font-mono text-xs text-on-surface-variant bg-surface-container px-3 py-1.5 border border-outline-variant rounded">
              <Icon name="person" className="w-3.5 h-3.5" />
              {user.username}
            </span>
            <button 
              onClick={handleLogout}
              className="px-4 py-2 flex items-center gap-2 bg-transparent border border-hard/50 hover:bg-hard/10 text-hard font-medium text-xs rounded premium-transition hover:border-hard"
            >
              <Icon name="logout" className="w-3.5 h-3.5" />
              LOGOUT
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-3">
            <Link 
              to="/login"
              className="px-4 py-2 border border-outline text-on-surface font-medium text-xs hover:bg-surface-container rounded premium-transition"
            >
              LOGIN
            </Link>
            <Link 
              to="/signup"
              className="px-4 py-2 bg-primary hover:bg-indigo-700 text-white font-extrabold text-xs rounded shadow-lg shadow-primary/10 premium-transition"
            >
              SIGN UP
            </Link>
          </div>
        )}
      </div>
    </header>
  );
};

export default Navbar;

