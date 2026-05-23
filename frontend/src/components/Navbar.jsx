import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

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
        <Link to="/" className="flex items-center gap-2 font-black text-2xl text-primary tracking-tighter hover:opacity-90 transition-opacity">
          <span>⚡</span>
          <span>BlitzCode</span>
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
        </nav>
      </div>

      <div className="flex items-center gap-4">
        {isAuthenticated ? (
          <div className="flex items-center gap-4">
            <span className="hidden sm:inline font-mono text-xs text-on-surface-variant bg-surface-container px-3 py-1.5 border border-outline-variant rounded">
              🧑‍💻 {user.username}
            </span>
            <button 
              onClick={handleLogout}
              className="px-4 py-2 flex items-center gap-2 bg-transparent border border-hard/50 hover:bg-hard/10 text-hard font-medium text-xs rounded premium-transition hover:border-hard"
            >
              <span className="material-symbols-outlined text-sm">logout</span>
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
