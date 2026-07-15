import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';
import Icon from '../components/Icon';

const AdminPanel = () => {
  const { user } = useAuth();
  const isSuperadmin = user?.role === 'superadmin';

  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [notification, setNotification] = useState(null);

  const handleAddAdmin = async (e) => {
    e.preventDefault();
    setNotification(null);

    if (!email.trim()) {
      setNotification({ type: 'error', message: 'Please enter a user email address.' });
      return;
    }

    setLoading(true);

    try {
      const response = await axios.post('/auth/make-admin', { email: email.trim() });
      setNotification({
        type: 'success',
        message: response.data.message || 'User promoted to Administrator successfully.'
      });
      setEmail('');
    } catch (err) {
      const errMsg = err.response?.data?.error || 'Failed to promote user.';
      setNotification({ type: 'error', message: errMsg });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-background text-on-surface">
      <Navbar />

      <div className="flex-1 flex overflow-hidden h-[calc(100vh-64px)]">
        <Sidebar />

        <main className="flex-1 overflow-y-auto p-8 max-w-xl mx-auto w-full space-y-8 scroll-smooth pb-16">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-primary/30 bg-primary/5 text-xs text-primary font-mono font-bold tracking-wider uppercase select-none">
              <Icon name="admin_panel_settings" className="w-3.5 h-3.5 text-primary" />
              <span>Admin Panel</span>
            </div>
            <h1 className="text-3xl font-extrabold tracking-tighter text-on-surface">
              {isSuperadmin ? 'Platform Governance' : 'Administrator Tools'}
            </h1>
            <p className="text-xs text-on-surface-variant leading-relaxed">
              {isSuperadmin
                ? 'Manage platform administrators and access problem ingestion tools.'
                : 'Manage platform content and problem ingestion.'}
            </p>
          </div>

          <div className="glass-panel border border-outline-variant p-6 rounded-2xl space-y-4">
            <h2 className="text-sm font-bold text-on-surface font-sans uppercase tracking-wider border-b border-outline-variant/30 pb-2 flex items-center gap-2 select-none">
              <Icon name="add_box" className="w-4 h-4 text-primary" />
              Quick Actions
            </h2>
            <Link
              to="/admin/create-problem"
              className="flex items-center gap-3 p-4 rounded-xl border border-outline-variant/60 hover:border-primary/40 hover:bg-primary/5 premium-transition group"
            >
              <Icon name="code" className="w-5 h-5 text-primary" />
              <div>
                <p className="text-sm font-bold text-on-surface group-hover:text-primary premium-transition">Create Problem</p>
                <p className="text-xs text-on-surface-variant">Ingest a new coding challenge into the platform.</p>
              </div>
            </Link>
          </div>

          {isSuperadmin && (
            <div className="glass-panel border border-outline-variant p-6 rounded-2xl space-y-6">
              <h2 className="text-sm font-bold text-on-surface font-sans uppercase tracking-wider border-b border-outline-variant/30 pb-2 flex items-center gap-2 select-none">
                <Icon name="security" className="w-4 h-4 text-secondary" />
                Add Admin
              </h2>
              <p className="text-xs text-on-surface-variant">
                Enter the email of a registered user to grant them administrator access.
              </p>

              {notification && (
                <div
                  className={`p-3.5 rounded-xl border text-xs flex items-start gap-2.5 animate-fade-in ${
                    notification.type === 'success'
                      ? 'bg-emerald-950/20 text-emerald-400 border-emerald-900/40'
                      : 'bg-rose-950/20 text-rose-400 border-rose-900/40'
                  }`}
                >
                  <Icon
                    name={notification.type === 'success' ? 'check_circle' : 'error'}
                    className={`w-4 h-4 mt-0.5 shrink-0 ${notification.type === 'success' ? 'text-emerald-400' : 'text-rose-400'}`}
                  />
                  <span>{notification.message}</span>
                </div>
              )}

              <form onSubmit={handleAddAdmin} className="space-y-5">
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] font-bold text-on-surface font-sans uppercase tracking-wider select-none">
                    User Email
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="e.g. user@example.com"
                    className="bg-surface border border-outline-variant px-4 py-3 rounded text-sm text-on-surface focus:outline-none glow-indigo font-mono"
                    disabled={loading}
                  />
                </div>

                <div className="flex justify-end gap-3 pt-3">
                  <Link
                    to="/problems"
                    className="px-5 py-2.5 border border-outline text-on-surface hover:bg-surface-container font-extrabold text-[10px] tracking-widest rounded uppercase premium-transition select-none"
                  >
                    Return
                  </Link>
                  <button
                    type="submit"
                    disabled={loading}
                    className="px-6 py-2.5 bg-secondary hover:bg-cyan-600 text-white font-extrabold text-[10px] tracking-widest rounded uppercase shadow-lg shadow-secondary/10 hover:shadow-secondary/20 premium-transition active:scale-95 disabled:opacity-50 flex items-center gap-1.5 select-none"
                  >
                    {loading ? (
                      <>
                        <Icon name="sync" className="spinner-animate w-3.5 h-3.5" />
                        <span>Adding...</span>
                      </>
                    ) : (
                      <>
                        <Icon name="add" className="w-3.5 h-3.5" />
                        <span>Add Admin</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default AdminPanel;
