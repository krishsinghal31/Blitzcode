import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Navbar from '../components/Navbar';
import BlitzCodeLogo from '../components/BlitzCodeLogo';
import Icon from '../components/Icon';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [formError, setFormError] = useState('');
  const { loginUser, loading } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!email || !password) {
      setFormError('Please enter both email/username and password.');
      return;
    }

    const result = await loginUser(email, password);
    if (result.success) {
      const role = result.user?.role;
      if (role === 'superadmin' || role === 'admin') {
        navigate('/admin/panel');
      } else {
        navigate('/problems');
      }
    } else {
      setFormError(result.error);
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-background text-on-surface">
      <Navbar />
      
      <main className="flex-1 flex items-center justify-center p-6 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-950/20 via-background to-background">
        <div className="w-full max-w-md glass-panel p-8 rounded-2xl shadow-2xl border border-outline-variant/60">
          
          <div className="text-center mb-8 space-y-2">
            <div className="flex justify-center mb-1">
              <BlitzCodeLogo showText={false} className="h-10 w-10" />
            </div>
            <h2 className="text-2xl font-black tracking-tighter text-on-surface">Welcome Back</h2>
            <p className="text-xs text-on-surface-variant">Verify credentials to re-enter the coding sandbox.</p>
          </div>

          {formError && (
            <div className="bg-rose-950/30 border border-rose-900/40 text-rose-400 p-3 rounded mb-6 text-xs flex items-start gap-2.5">
              <Icon name="error" className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] font-bold text-on-surface font-sans uppercase tracking-wider">
                Username or Email
              </label>
              <input
                type="text"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="e.g. coder_blitz"
                className="bg-surface border border-outline-variant px-4 py-3 rounded text-sm text-on-surface focus:outline-none glow-indigo font-mono"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] font-bold text-on-surface font-sans uppercase tracking-wider">
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="bg-surface border border-outline-variant px-4 py-3 rounded text-sm text-on-surface focus:outline-none glow-indigo font-mono"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full h-12 flex items-center justify-center bg-primary hover:bg-indigo-700 text-white font-extrabold text-xs tracking-wider rounded premium-transition shadow-lg shadow-primary/10 hover:shadow-primary/20 active:scale-95 disabled:opacity-50 mt-8"
            >
              {loading ? (
                <div className="flex items-center gap-2">
                  <Icon name="sync" className="spinner-animate w-4 h-4" />
                  <span>AUTHENTICATING CLIENT...</span>
                </div>
              ) : (
                'ENTER SANDBOX'
              )}
            </button>
          </form>

          <div className="mt-8 text-center border-t border-outline-variant/30 pt-6">
            <p className="text-xs text-on-surface-variant">
              New to BlitzCode?{' '}
              <Link to="/signup" className="text-primary hover:text-indigo-400 font-bold underline premium-transition">
                Create an account
              </Link>
            </p>
          </div>

        </div>
      </main>
    </div>
  );
};

export default Login;

