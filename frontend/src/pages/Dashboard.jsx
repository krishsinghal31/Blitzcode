import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';
import Icon from '../components/Icon';
import LoadingScreen from '../components/LoadingScreen';

const Dashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [arena, setArena] = useState('dsa'); // 'dsa' | 'cp'

  // Code Viewer States
  const [viewingCode, setViewingCode] = useState(null);
  const [viewingLanguage, setViewingLanguage] = useState('');
  const [fetchingCode, setFetchingCode] = useState(false);
  const [copySuccess, setCopySuccess] = useState(false);

  const handleViewCode = async (submissionId) => {
    setFetchingCode(true);
    setCopySuccess(false);
    try {
      console.log(`[DASHBOARD] Fetching code for submission: ${submissionId}`);
      const response = await axios.get(`/submissions/${submissionId}/code`);
      setViewingCode(response.data.code);
      setViewingLanguage(response.data.language);
    } catch (err) {
      console.error('[DASHBOARD ERROR] Failed to fetch submission code:', err);
      alert('Failed to retrieve submission code. Please verify your Cloudinary storage is active.');
    } finally {
      setFetchingCode(false);
    }
  };

  const handleCopyCode = () => {
    if (viewingCode) {
      navigator.clipboard.writeText(viewingCode);
      setCopySuccess(true);
      setTimeout(() => setCopySuccess(false), 2000);
    }
  };

  useEffect(() => {
    const fetchStats = async () => {
      try {
        console.log('[DASHBOARD] Fetching user statistics & attempts...');
        const response = await axios.get('/submissions/stats');
        setStats(response.data);
      } catch (err) {
        console.error('[DASHBOARD ERROR] Failed to load statistics:');
        console.error(err.response?.data?.error || err.message);
        setError('Unable to fetch your development metrics profiles.');
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

  const getDifficultyStyles = (diff) => {
    switch (diff) {
      case 'Easy': return 'bg-emerald-950/40 text-emerald-400 border-emerald-800/40';
      case 'Medium': return 'bg-amber-950/40 text-amber-400 border-amber-800/40';
      case 'Hard': return 'bg-rose-950/40 text-rose-400 border-rose-800/40';
      default: return 'bg-slate-900 border-slate-800';
    }
  };

  const getStatusColor = (status) => {
    if (status === 'Accepted') return 'text-emerald-400 bg-emerald-950/40 border-emerald-800/40';
    if (status.includes('Compilation')) return 'text-amber-400 bg-amber-950/40 border-amber-800/40';
    return 'text-rose-400 bg-rose-950/40 border-rose-800/40';
  };

  if (loading) {
    return (
      <LoadingScreen
        message="Loading Dashboard"
        subtitle="Compiling your solved problems and submission metrics..."
      />
    );
  }

  if (error || !stats) {
    return (
      <div className="flex flex-col min-h-screen bg-background text-on-surface">
        <Navbar />
        <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-4">
          <Icon name="warning" className="text-rose-500 w-12 h-12 mb-2" />
          <h2 className="text-xl font-bold">{error || 'Dashboard metrics could not be loaded.'}</h2>
          <Link to="/problems" className="px-5 py-2.5 bg-primary text-xs font-bold rounded hover:opacity-90">
            BROWSE PROBLEMS ARCHIVE
          </Link>
        </div>
      </div>
    );
  }

  const activeStats = stats[arena] || { solvedCounts: { Easy: 0, Medium: 0, Hard: 0, Total: 0 }, platformTotals: { Easy: 0, Medium: 0, Hard: 0, Total: 0 } };
  const { solvedCounts, platformTotals } = activeStats;
  const { recentSubmissions } = stats;

  const filteredSubmissions = (recentSubmissions || []).filter(sub => arena === 'dsa' ? sub.is_dsa : !sub.is_dsa);

  const overallPercentage = platformTotals.Total > 0 
    ? Math.round((solvedCounts.Total / platformTotals.Total) * 100) 
    : 0;

  const easyPercentage = platformTotals.Easy > 0 
    ? Math.round((solvedCounts.Easy / platformTotals.Easy) * 100) 
    : 0;

  const mediumPercentage = platformTotals.Medium > 0 
    ? Math.round((solvedCounts.Medium / platformTotals.Medium) * 100) 
    : 0;

  const hardPercentage = platformTotals.Hard > 0 
    ? Math.round((solvedCounts.Hard / platformTotals.Hard) * 100) 
    : 0;

  const radius = 50;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (overallPercentage / 100) * circumference;

  const dsaCategories = [
    { name: 'Array', label: 'Arrays & Hashing', icon: 'code_blocks', color: 'from-blue-600/10 to-cyan-500/10 text-cyan-400 border-cyan-500/30' },
    { name: 'String', label: 'String Manipulation', icon: 'description', color: 'from-emerald-600/10 to-teal-500/10 text-teal-400 border-teal-500/30' },
    { name: 'Linked List', label: 'Linked Lists', icon: 'explore', color: 'from-violet-600/10 to-purple-500/10 text-purple-400 border-purple-500/30' },
    { name: 'Tree', label: 'Trees & Graphs', icon: 'code_blocks', color: 'from-amber-600/10 to-orange-500/10 text-orange-400 border-orange-500/30' },
    { name: 'Dynamic Programming', label: 'Dynamic Programming', icon: 'lightbulb', color: 'from-rose-600/10 to-pink-500/10 text-pink-400 border-pink-500/30' },
    { name: 'Math', label: 'Math & Logic', icon: 'rule', color: 'from-indigo-600/10 to-violet-500/10 text-violet-400 border-violet-500/30' },
    { name: 'Stack', label: 'Stacks & Queues', icon: 'rule', color: 'from-fuchsia-600/10 to-rose-500/10 text-fuchsia-400 border-fuchsia-500/30' },
    { name: 'Greedy', label: 'Greedy & Sorting', icon: 'workspace_premium', color: 'from-cyan-600/10 to-emerald-500/10 text-emerald-400 border-emerald-500/30' }
  ];

  const cpCategories = [
    { name: 'Greedy', label: 'Greedy Strategy', icon: 'workspace_premium', color: 'from-cyan-600/10 to-emerald-500/10 text-emerald-400 border-emerald-500/30' },
    { name: 'Math', label: 'Competitive Math', icon: 'rule', color: 'from-indigo-600/10 to-violet-500/10 text-violet-400 border-violet-500/30' },
    { name: 'Number Theory', label: 'Number Theory', icon: 'settings', color: 'from-fuchsia-600/10 to-rose-500/10 text-fuchsia-400 border-fuchsia-500/30' },
    { name: 'Graphs', label: 'Graph Algorithms', icon: 'developer_board', color: 'from-blue-600/10 to-cyan-500/10 text-cyan-400 border-cyan-500/30' },
    { name: 'Dynamic Programming', label: 'Dynamic Programming', icon: 'lightbulb', color: 'from-rose-600/10 to-pink-500/10 text-pink-400 border-pink-500/30' },
    { name: 'Constructive Algorithms', label: 'Constructive Logic', icon: 'settings', color: 'from-violet-600/10 to-purple-500/10 text-purple-400 border-purple-500/30' },
    { name: 'Sorting', label: 'Sorting & Searching', icon: 'rule', color: 'from-emerald-600/10 to-teal-500/10 text-teal-400 border-teal-500/30' },
    { name: 'Brute Force', label: 'Brute Force & Search', icon: 'explore', color: 'from-amber-600/10 to-orange-500/10 text-orange-400 border-orange-500/30' }
  ];

  const activeCategories = arena === 'dsa' ? dsaCategories : cpCategories;

  return (
    <div className="flex flex-col min-h-screen bg-background text-on-surface">
      <Navbar />

      <div className="flex-1 flex overflow-hidden h-[calc(100vh-64px)]">
        <Sidebar />

        <main className="flex-1 overflow-y-auto p-8 max-w-6xl mx-auto w-full space-y-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-outline-variant/30 pb-6">
            <div className="space-y-1">
              <h1 className="text-3xl font-extrabold tracking-tighter text-on-surface">
                Welcome back, <span className="text-primary font-black">@{user?.username || 'developer'}</span>!
              </h1>
              <p className="text-xs text-on-surface-variant max-w-xl leading-relaxed">
                Track your real-time stats profiles, access historical code archives, and review compiler executions.
              </p>
            </div>
            
            <div className="flex items-center gap-4 shrink-0 select-none">
              <div className="relative flex bg-surface-container border border-outline-variant p-1 rounded-full w-64 h-10">
                <div 
                  className={`absolute top-1 bottom-1 rounded-full premium-transition w-[122px] ${
                    arena === 'cp' 
                      ? 'translate-x-[122px] bg-primary shadow-md shadow-primary/20' 
                      : 'translate-x-0 bg-emerald-500 shadow-md shadow-emerald-500/20'
                  }`}
                ></div>
                
                <button
                  onClick={() => setArena('dsa')}
                  className={`relative flex-1 flex items-center justify-center gap-1.5 font-mono text-[10px] font-bold leading-none z-10 premium-transition ${
                    arena === 'dsa' ? 'text-white' : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  <Icon name="code_blocks" className="w-3.5 h-3.5 text-xs" />
                  DSA PRACTICE
                </button>
                
                <button
                  onClick={() => setArena('cp')}
                  className={`relative flex-1 flex items-center justify-center gap-1.5 font-mono text-[10px] font-bold leading-none z-10 premium-transition ${
                    arena === 'cp' ? 'text-white' : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  <Icon name="terminal" className="w-3.5 h-3.5 text-xs" />
                  CP SANDBOX
                </button>
              </div>

              <Link 
                to={`/problems?arena=${arena}`} 
                className={`h-10 px-5 flex items-center justify-center text-white font-extrabold text-[10px] uppercase tracking-wider rounded shadow-lg premium-transition active:scale-95 ${
                  arena === 'dsa' 
                    ? 'bg-emerald-500 hover:bg-emerald-600 shadow-emerald-500/10'
                    : 'bg-primary hover:bg-indigo-700 shadow-primary/10'
                }`}
              >
                Solve Next
              </Link>
            </div>
          </div>

          <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="glass-panel p-6 rounded-xl border border-outline-variant/60 flex items-center gap-6 lg:col-span-1 justify-center lg:justify-start">
              <div className="relative w-28 h-28 flex items-center justify-center shrink-0">
                <svg className="w-full h-full transform -rotate-90" viewBox="0 0 120 120">
                  <circle
                    cx="60"
                    cy="60"
                    r={radius}
                    className="stroke-outline-variant/30"
                    strokeWidth="10"
                    fill="transparent"
                  />
                  <circle
                    cx="60"
                    cy="60"
                    r={radius}
                    className={`premium-transition ${
                      arena === 'dsa' ? 'stroke-emerald-500' : 'stroke-primary'
                    }`}
                    strokeWidth="10"
                    fill="transparent"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashoffset}
                    strokeLinecap="round"
                  />
                </svg>
                <div className="absolute flex flex-col items-center">
                  <span className="text-xl font-black font-mono leading-none">
                    {overallPercentage}%
                  </span>
                  <span className="text-[9px] text-on-surface-variant font-extrabold mt-0.5 tracking-wider uppercase">
                    Solved
                  </span>
                </div>
              </div>

              <div className="space-y-1">
                <h3 className="text-base font-extrabold text-on-surface uppercase tracking-tight">
                  {arena === 'dsa' ? 'DSA Analytics' : 'CP Performance'}
                </h3>
                <p className="text-[11px] text-on-surface-variant font-mono">
                  Solved Cases: <strong className="text-on-surface">{solvedCounts.Total}</strong> / {platformTotals.Total}
                </p>
                <p className="text-[10px] text-on-surface-variant/70 leading-relaxed font-sans max-w-[180px]">
                  Finish remaining challenges to boost your overall success score.
                </p>
              </div>
            </div>

            <div className="glass-panel p-6 rounded-xl border border-outline-variant/60 lg:col-span-2 flex flex-col justify-center gap-4">
              <h3 className="text-xs font-black uppercase text-on-surface-variant tracking-wider select-none">
                Solved challenges by difficulty
              </h3>

              <div className="space-y-3.5">
                <div className="space-y-1.5">
                  <div className="flex justify-between text-[11px] font-mono select-none">
                    <span className="text-emerald-400 font-extrabold">EASY ({solvedCounts.Easy}/{platformTotals.Easy})</span>
                    <span className="text-on-surface-variant">{easyPercentage}%</span>
                  </div>
                  <div className="w-full bg-surface-container h-2.5 rounded-full overflow-hidden border border-outline-variant/20">
                    <div 
                      className="bg-emerald-500 h-full rounded-full premium-transition"
                      style={{ width: `${easyPercentage}%` }}
                    ></div>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-[11px] font-mono select-none">
                    <span className="text-amber-400 font-extrabold">MEDIUM ({solvedCounts.Medium}/{platformTotals.Medium})</span>
                    <span className="text-on-surface-variant">{mediumPercentage}%</span>
                  </div>
                  <div className="w-full bg-surface-container h-2.5 rounded-full overflow-hidden border border-outline-variant/20">
                    <div 
                      className="bg-amber-500 h-full rounded-full premium-transition"
                      style={{ width: `${mediumPercentage}%` }}
                    ></div>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-[11px] font-mono select-none">
                    <span className="text-rose-400 font-extrabold">HARD ({solvedCounts.Hard}/{platformTotals.Hard})</span>
                    <span className="text-on-surface-variant">{hardPercentage}%</span>
                  </div>
                  <div className="w-full bg-surface-container h-2.5 rounded-full overflow-hidden border border-outline-variant/20">
                    <div 
                      className="bg-rose-500 h-full rounded-full premium-transition"
                      style={{ width: `${hardPercentage}%` }}
                    ></div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section className="space-y-4">
            <h3 className="text-xs font-extrabold uppercase text-on-surface-variant tracking-wider flex items-center gap-2 select-none">
              <Icon name="explore" className="w-4 h-4 text-sm" />
              Explore Coding Categories ({arena === 'dsa' ? 'DSA' : 'CP'})
            </h3>
            
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {activeCategories.map((category) => (
                <Link
                  key={category.name}
                  to={`/problems?arena=${arena}&topic=${encodeURIComponent(category.name)}`}
                  className={`glass-panel bg-gradient-to-br ${category.color} p-5 rounded-xl border hover:scale-[1.03] active:scale-98 premium-transition flex flex-col justify-between h-32 hover:border-primary/40 group shadow-md hover:shadow-primary/5`}
                >
                  <div className="flex justify-between items-start">
                    <div className="w-10 h-10 rounded-lg bg-surface/50 border border-outline-variant/40 flex items-center justify-center">
                      <Icon name={category.icon} className="w-5 h-5 text-lg text-primary" />
                    </div>
                    <Icon name="arrow_forward" className="w-4 h-4 text-sm opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                  
                  <div>
                    <h4 className="font-extrabold text-sm text-on-surface group-hover:text-primary premium-transition">
                      {category.label}
                    </h4>
                    <p className="text-[9px] text-on-surface-variant uppercase tracking-wider font-mono font-bold mt-1">
                      PRACTICE PROBLEMS
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </section>

          <section className="space-y-4">
            <div className="flex justify-between items-center select-none">
              <h3 className="text-xs font-extrabold uppercase text-on-surface-variant tracking-wider flex items-center gap-2">
                <Icon name="history" className="w-4 h-4 text-sm" />
                Recent Evaluation Logs ({arena === 'dsa' ? 'DSA' : 'CP'})
              </h3>
              <span className="text-[10px] text-on-surface-variant/50 font-mono">SHOWING LAST 10 SUBMISSIONS</span>
            </div>

            {filteredSubmissions && filteredSubmissions.length > 0 ? (
              <div className="glass-panel rounded-xl border border-outline-variant overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-surface-container border-b border-outline-variant/60 text-[10px] font-bold text-on-surface uppercase tracking-wider font-sans select-none">
                        <th className="py-4 px-6">Outcome</th>
                        <th className="py-4 px-6">Problem</th>
                        <th className="py-4 px-6">Language</th>
                        <th className="py-4 px-6">Runtime</th>
                        <th className="py-4 px-6">Date/Time</th>
                        <th className="py-4 px-6 text-right">Source</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-outline-variant/20 font-sans text-xs">
                      {filteredSubmissions.map((sub) => (
                        <tr 
                          key={sub.id} 
                          className="hover:bg-surface-container-low/40 premium-transition"
                        >
                          <td className="py-4 px-6 select-none">
                            <span className={`px-2.5 py-1 rounded text-[9px] font-black uppercase tracking-wider border font-mono ${getStatusColor(sub.status)}`}>
                              {sub.status}
                            </span>
                          </td>

                          <td className="py-4 px-6 font-bold text-on-surface">
                            <Link 
                              to={`/problem/${sub.problem_id}`}
                              className="hover:text-primary transition-colors flex items-center gap-1.5"
                            >
                              <span className="text-on-surface-variant font-mono text-[11px]">#{sub.problem_id}</span>
                              {sub.problem_title}
                            </Link>
                          </td>

                          <td className="py-4 px-6 select-none">
                            <span className="text-[10px] font-mono font-bold uppercase bg-surface-container px-2 py-0.5 rounded border border-outline-variant/40 text-on-surface-variant">
                              {sub.language}
                            </span>
                          </td>

                          <td className="py-4 px-6 font-mono text-on-surface-variant select-none">
                            {sub.runtime ? `${sub.runtime.toFixed(1)} ms` : 'N/A'}
                          </td>

                          <td className="py-4 px-6 text-on-surface-variant font-mono select-none">
                            {new Date(sub.created_at).toLocaleString()}
                          </td>

                          <td className="py-4 px-6 text-right select-none">
                            <div className="flex justify-end">
                              <button 
                                onClick={() => handleViewCode(sub.id)}
                                className="h-8 px-3 bg-surface hover:bg-surface-container border border-outline-variant hover:border-primary text-on-surface hover:text-primary font-bold text-[10px] rounded flex items-center gap-1.5 premium-transition"
                                title="View Submitted Source Code"
                              >
                                <Icon name="code" className="w-3.5 h-3.5 text-sm" />
                                CODE
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <div className="glass-panel text-center py-20 text-on-surface-variant border border-outline-variant rounded-xl flex flex-col items-center justify-center gap-4">
                <Icon name="developer_board" className="w-12 h-12 text-on-surface-variant/40" />
                <p className="italic text-sm">No recent submissions found for {arena === 'dsa' ? 'DSA' : 'CP'}. Kickstart your streak now!</p>
                <Link 
                  to={`/problems?arena=${arena}`} 
                  className="px-5 py-2 bg-primary hover:bg-indigo-700 text-white font-extrabold text-xs rounded premium-transition shadow-lg shadow-primary/10"
                >
                  START SOLVING PROBLEMS
                </Link>
              </div>
            )}
          </section>
        </main>
      </div>

      {/* Code Viewer Loader Overlay */}
      {fetchingCode && (
        <LoadingScreen variant="overlay" message="Decompressing Source Code" />
      )}

      {/* Code Viewer Modal */}
      {viewingCode !== null && (
        <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in">
          <div className="glass-panel border border-outline-variant max-w-3xl w-full max-h-[85vh] flex flex-col rounded-2xl overflow-hidden shadow-2xl animate-scale-up">
            
            {/* Modal Header */}
            <div className="p-4 bg-surface-container border-b border-outline-variant/30 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Icon name="code" className="w-5 h-5 text-primary" />
                <div>
                  <h3 className="font-extrabold text-sm text-on-surface tracking-tight">Source Code Viewer</h3>
                  <p className="text-[10px] text-on-surface-variant font-mono uppercase">Language: {viewingLanguage}</p>
                </div>
              </div>
              <button 
                onClick={() => setViewingCode(null)}
                className="p-1.5 hover:bg-surface-container-high rounded-full premium-transition text-on-surface-variant hover:text-on-surface"
              >
                <Icon name="close" className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Content */}
            <div className="flex-1 overflow-auto p-5 bg-background/30 font-mono text-[11px] text-on-surface select-text whitespace-pre-wrap leading-relaxed border-b border-outline-variant/30 scroll-smooth">
              {viewingCode}
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-surface flex justify-end gap-3">
              <button
                onClick={handleCopyCode}
                className="px-4 py-2 border border-outline-variant hover:border-primary text-on-surface hover:text-primary text-[10px] font-extrabold tracking-widest rounded uppercase premium-transition flex items-center gap-1.5"
              >
                <Icon name={copySuccess ? 'check_circle' : 'content_copy'} className={`w-3.5 h-3.5 ${copySuccess ? 'text-emerald-400' : ''}`} />
                {copySuccess ? 'Copied!' : 'Copy Code'}
              </button>
              <button
                onClick={() => setViewingCode(null)}
                className="px-5 py-2 bg-primary hover:bg-indigo-700 text-white text-[10px] font-extrabold tracking-widest rounded uppercase premium-transition"
              >
                Close
              </button>
            </div>

          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
