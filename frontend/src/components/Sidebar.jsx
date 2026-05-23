import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Sidebar = () => {
  const location = useLocation();
  const { isAuthenticated } = useAuth();

  const isActive = (path) => location.pathname === path;

  return (
    <aside className="hidden lg:flex flex-col h-full w-20 py-8 bg-surface border-r border-outline-variant shrink-0 justify-between">
      <div className="flex flex-col items-center gap-8">
        {/* Home */}
        <Link 
          to="/" 
          className={`p-3 rounded premium-transition hover:bg-surface-container-high ${
            isActive('/') ? 'bg-primary/10 text-primary border-l-2 border-primary rounded-l-none' : 'text-on-surface-variant'
          }`}
          title="Home"
        >
          <span className="material-symbols-outlined text-2xl">home</span>
        </Link>

        {/* Practice Library */}
        <Link 
          to="/problems" 
          className={`p-3 rounded premium-transition hover:bg-surface-container-high ${
            isActive('/problems') || location.pathname.includes('/problem/') 
              ? 'bg-primary/10 text-primary border-l-2 border-primary rounded-l-none' 
              : 'text-on-surface-variant'
          }`}
          title="Problems"
        >
          <span className="material-symbols-outlined text-2xl">code</span>
        </Link>

        {/* User Dashboard */}
        {isAuthenticated && (
          <Link 
            to="/dashboard" 
            className={`p-3 rounded premium-transition hover:bg-surface-container-high ${
              isActive('/dashboard') ? 'bg-primary/10 text-primary border-l-2 border-primary rounded-l-none' : 'text-on-surface-variant'
            }`}
            title="Dashboard"
          >
            <span className="material-symbols-outlined text-2xl">leaderboard</span>
          </Link>
        )}
      </div>

      <div className="flex flex-col items-center gap-4 text-on-surface-variant/40">
        <span className="material-symbols-outlined text-xl select-none">settings</span>
        <span className="material-symbols-outlined text-xl select-none">help_outline</span>
      </div>
    </aside>
  );
};

export default Sidebar;
