import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';

const Dashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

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



  const [arena, setArena] = useState('dsa'); // 'dsa' | 'cp'

  const getDifficultyColor = (diff) => {
    switch (diff) {
      case 'Easy': return 'text-emerald-400';
      case 'Medium': return 'text-amber-400';
      case 'Hard': return 'text-rose-400';
      default: return 'text-on-surface-variant';
    }
  };

  const getDifficultyBg = (diff) => {
    switch (diff) {
      case 'Easy': return 'bg-emerald-500/10 border-emerald-500/20';
      case 'Medium': return 'bg-amber-500/10 border-amber-500/20';
      case 'Hard': return 'bg-rose-500/10 border-rose-500/20';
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
      <div className="flex flex-col min-h-screen bg-background text-on-surface">
        <Navbar />
        <div className="flex-1 flex flex-col items-center justify-center p-8 font-mono">
          <span className="material-symbols-outlined spinner-animate text-primary text-4xl mb-4">sync</span>
          <p className="text-sm tracking-widest text-on-surface-variant">COMPILING DASHBOARD METRICS...</p>
        </div>
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="flex flex-col min-h-screen bg-background text-on-surface">
        <Navbar />
        <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-4">
          <span className="material-symbols-outlined text-rose-500 text-5xl">warning</span>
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

  // Filter recent submissions based on active arena preference
  const filteredSubmissions = (recentSubmissions || []).filter(sub => arena === 'dsa' ? sub.is_dsa : !sub.is_dsa);

  // Ratios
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

  // Radial progress calculations
  const radius = 50;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (overallPercentage / 100) * circumference;

  // Categories definitions
  const dsaCategories = [
    { name: 'Array', label: 'Arrays & Hashing', icon: 'grid_on', color: 'from-blue-600/10 to-cyan-500/10 text-cyan-400 border-cyan-500/30' },
    { name: 'String', label: 'String Manipulation', icon: 'abc', color: 'from-emerald-600/10 to-teal-500/10 text-teal-400 border-teal-500/30' },
    { name: 'Linked List', label: 'Linked Lists', icon: 'link', color: 'from-violet-600/10 to-purple-500/10 text-purple-400 border-purple-500/30' },
    { name: 'Tree', label: 'Trees & Graphs', icon: 'account_tree', color: 'from-amber-600/10 to-orange-500/10 text-orange-400 border-orange-500/30' },
    { name: 'Dynamic Programming', label: 'Dynamic Programming', icon: 'psychology', color: 'from-rose-600/10 to-pink-500/10 text-pink-400 border-pink-500/30' },
    { name: 'Math', label: 'Math & Logic', icon: 'calculate', color: 'from-indigo-600/10 to-violet-500/10 text-violet-400 border-violet-500/30' },
    { name: 'Stack', label: 'Stacks & Queues', icon: 'layers', color: 'from-fuchsia-600/10 to-rose-500/10 text-fuchsia-400 border-fuchsia-500/30' },
    { name: 'Greedy', label: 'Greedy & Sorting', icon: 'stars', color: 'from-cyan-600/10 to-emerald-500/10 text-emerald-400 border-emerald-500/30' }
  ];

  const cpCategories = [
    { name: 'Greedy', label: 'Greedy Strategy', icon: 'stars', color: 'from-cyan-600/10 to-emerald-500/10 text-emerald-400 border-emerald-500/30' },
    { name: 'Math', label: 'Competitive Math', icon: 'calculate', color: 'from-indigo-600/10 to-violet-500/10 text-violet-400 border-violet-500/30' },
    { name: 'Number Theory', label: 'Number Theory', icon: 'filter_list', color: 'from-fuchsia-600/10 to-rose-500/10 text-fuchsia-400 border-fuchsia-500/30' },
    { name: 'Graphs', label: 'Graph Algorithms', icon: 'schema', color: 'from-blue-600/10 to-cyan-500/10 text-cyan-400 border-cyan-500/30' },
    { name: 'Dynamic Programming', label: 'Dynamic Programming', icon: 'psychology', color: 'from-rose-600/10 to-pink-500/10 text-pink-400 border-pink-500/30' },
    { name: 'Constructive Algorithms', label: 'Constructive Logic', icon: 'construction', color: 'from-violet-600/10 to-purple-500/10 text-purple-400 border-purple-500/30' },
    { name: 'Sorting', label: 'Sorting & Searching', icon: 'sort', color: 'from-emerald-600/10 to-teal-500/10 text-teal-400 border-teal-500/30' },
    { name: 'Brute Force', label: 'Brute Force & Search', icon: 'search', color: 'from-amber-600/10 to-orange-500/10 text-orange-400 border-orange-500/30' }
  ];

  const activeCategories = arena === 'dsa' ? dsaCategories : cpCategories;

  return (
    <div className="flex flex-col min-h-screen bg-background text-on-surface">
      <Navbar />

      <div className="flex-1 flex overflow-hidden h-[calc(100vh-64px)]">
        <Sidebar />

        <main className="flex-1 overflow-y-auto p-8 max-w-6xl mx-auto w-full space-y-6">
          {/* Welcome User Banner */}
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
              {/* Sliding Pill Arena Toggle */}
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
                  <span className="material-symbols-outlined text-xs">code_blocks</span>
                  DSA PRACTICE
                </button>
                
                <button
                  onClick={() => setArena('cp')}
                  className={`relative flex-1 flex items-center justify-center gap-1.5 font-mono text-[10px] font-bold leading-none z-10 premium-transition ${
                    arena === 'cp' ? 'text-white' : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  <span className="material-symbols-outlined text-xs">terminal</span>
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

          {/* Stats Analytics Grid */}
          <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* Left Card: Big Radial Gauge */}
            <div className="glass-panel p-6 rounded-xl border border-outline-variant flex flex-col items-center justify-center text-center space-y-4">
              <h3 className="text-xs font-extrabold uppercase text-on-surface-variant tracking-wider">Overall Progress ({arena === 'dsa' ? 'DSA' : 'CP'})</h3>
              
              <div className="relative flex items-center justify-center w-36 h-36">
                <svg className="w-full h-full transform -rotate-90">
                  {/* Background Track */}
                  <circle
                    cx="72"
                    cy="72"
                    r={radius}
                    className="stroke-surface-container"
                    strokeWidth="10"
                    fill="transparent"
                  />
                  {/* Active Indicator */}
                  <circle
                    cx="72"
                    cy="72"
                    r={radius}
                    className={arena === 'dsa' ? 'stroke-emerald-500' : 'stroke-primary'}
                    strokeWidth="10"
                    fill="transparent"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashoffset}
                    strokeLinecap="round"
                    style={{ transition: 'stroke-dashoffset 0.8s ease-in-out' }}
                  />
                </svg>
                <div className="absolute flex flex-col items-center font-mono">
                  <span className="text-3xl font-black text-on-surface">{overallPercentage}%</span>
                  <span className="text-[10px] text-on-surface-variant font-sans uppercase font-bold tracking-wider">SOLVED</span>
                </div>
              </div>

              <div className="text-xs text-on-surface-variant font-mono">
                <strong className="text-on-surface text-lg font-bold">{solvedCounts.Total}</strong> solved of <strong className="text-on-surface font-bold">{platformTotals.Total}</strong> total
              </div>
            </div>

            {/* Right Card: Difficulty Progression Bars */}
            <div className="lg:col-span-2 glass-panel p-6 rounded-xl border border-outline-variant flex flex-col justify-between gap-6">
              <h3 className="text-xs font-extrabold uppercase text-on-surface-variant tracking-wider">Difficulty Breakdown</h3>

              <div className="space-y-6">
                {/* Easy Row */}
                <div className="space-y-2">
                  <div className="flex justify-between items-end text-xs">
                    <span className="font-extrabold text-emerald-400 uppercase tracking-widest flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                      Easy
                    </span>
                    <span className="font-mono text-on-surface-variant">
                      <strong className="text-on-surface font-bold">{solvedCounts.Easy}</strong> / {platformTotals.Easy} ({easyPercentage}%)
                    </span>
                  </div>
                  <div className="w-full bg-surface-container h-2.5 rounded-full overflow-hidden border border-outline-variant/20">
                    <div 
                      className="bg-emerald-500 h-full rounded-full premium-transition"
                      style={{ width: `${easyPercentage}%` }}
                    ></div>
                  </div>
                </div>

                {/* Medium Row */}
                <div className="space-y-2">
                  <div className="flex justify-between items-end text-xs">
                    <span className="font-extrabold text-amber-400 uppercase tracking-widest flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-400"></span>
                      Medium
                    </span>
                    <span className="font-mono text-on-surface-variant">
                      <strong className="text-on-surface font-bold">{solvedCounts.Medium}</strong> / {platformTotals.Medium} ({mediumPercentage}%)
                    </span>
                  </div>
                  <div className="w-full bg-surface-container h-2.5 rounded-full overflow-hidden border border-outline-variant/20">
                    <div 
                      className="bg-amber-500 h-full rounded-full premium-transition"
                      style={{ width: `${mediumPercentage}%` }}
                    ></div>
                  </div>
                </div>

                {/* Hard Row */}
                <div className="space-y-2">
                  <div className="flex justify-between items-end text-xs">
                    <span className="font-extrabold text-rose-400 uppercase tracking-widest flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-rose-400"></span>
                      Hard
                    </span>
                    <span className="font-mono text-on-surface-variant">
                      <strong className="text-on-surface font-bold">{solvedCounts.Hard}</strong> / {platformTotals.Hard} ({hardPercentage}%)
                    </span>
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

          {/* Explore Topics Section */}
          <section className="space-y-4">
            <h3 className="text-xs font-extrabold uppercase text-on-surface-variant tracking-wider flex items-center gap-2 select-none">
              <span className="material-symbols-outlined text-sm">explore</span>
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
                      <span className="material-symbols-outlined text-lg">{category.icon}</span>
                    </div>
                    <span className="material-symbols-outlined text-sm opacity-0 group-hover:opacity-100 transition-opacity">arrow_forward</span>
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

          {/* Recent Attempts History Table Section */}
          <section className="space-y-4">
            <div className="flex justify-between items-center select-none">
              <h3 className="text-xs font-extrabold uppercase text-on-surface-variant tracking-wider flex items-center gap-2">
                <span className="material-symbols-outlined text-sm">history</span>
                Recent Evaluation Logs ({arena === 'dsa' ? 'DSA' : 'CP'})
              </h3>
              <span className="text-[10px] text-on-surface-variant/50 font-mono">SHOWING LAST 10 SUBMISSIONS</span>
            </div>

            {filteredSubmissions && filteredSubmissions.length > 0 ? (
              <div className="glass-panel rounded-xl border border-outline-variant overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-surface border-b border-outline-variant font-mono text-[10px] text-on-surface-variant uppercase tracking-wider select-none">
                        <th className="py-4 px-6">Problem</th>
                        <th className="py-4 px-6 text-center">Status</th>
                        <th className="py-4 px-6 text-center">Language</th>
                        <th className="py-4 px-6 text-center">Runtime</th>
                        <th className="py-4 px-6">Submitted At</th>
                        <th className="py-4 px-6 text-right">Archived Code</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-outline-variant/30 text-xs">
                      {filteredSubmissions.map((sub) => (
                        <tr key={sub.id} className="hover:bg-surface-container/30 premium-transition">
                          
                          {/* Problem Info */}
                          <td className="py-4 px-6 font-semibold">
                            <div className="flex flex-col gap-0.5">
                              <Link 
                                to={`/problem/${sub.problem_id}`} 
                                className="hover:text-primary transition-colors text-on-surface font-bold flex items-center gap-2"
                              >
                                <span className="text-on-surface-variant font-mono text-[10px]">#{sub.problem_id}</span>
                                <span>{sub.problem_title}</span>
                              </Link>
                              <div className="flex items-center gap-2 select-none">
                                <span className={`text-[9px] uppercase font-bold tracking-wider font-sans ${getDifficultyColor(sub.difficulty)}`}>
                                  {sub.difficulty}
                                </span>
                              </div>
                            </div>
                          </td>

                          {/* Status Badge */}
                          <td className="py-4 px-6 text-center select-none">
                            <span className={`inline-block px-3 py-1 font-mono text-[10px] font-bold border rounded-full ${getStatusColor(sub.status)}`}>
                              {sub.status}
                            </span>
                          </td>

                          {/* Language Code Tag */}
                          <td className="py-4 px-6 text-center font-mono text-on-surface-variant select-none">
                            <span className="bg-surface px-2.5 py-1 rounded border border-outline-variant/60">
                              {sub.language}
                            </span>
                          </td>

                          {/* Runtime execution stat */}
                          <td className="py-4 px-6 text-center font-mono text-on-surface select-none">
                            {sub.runtime ? `${sub.runtime.toFixed(1)} ms` : 'N/A'}
                          </td>

                          {/* Date/Time */}
                          <td className="py-4 px-6 text-on-surface-variant font-mono select-none">
                            {new Date(sub.created_at).toLocaleString()}
                          </td>

                          {/* Cloudinary Code Download action Link */}
                          <td className="py-4 px-6 text-right select-none">
                            <div className="flex justify-end">
                              <a 
                                href={sub.code_cloudinary_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="h-8 px-3 bg-surface hover:bg-surface-container border border-outline-variant hover:border-primary text-on-surface hover:text-primary font-bold text-[10px] rounded flex items-center gap-1.5 premium-transition"
                                title="Download Gzipped Source Code Archive"
                              >
                                <span className="material-symbols-outlined text-sm">download</span>
                                DOWNLOAD
                              </a>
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
                <span className="material-symbols-outlined text-4xl text-on-surface-variant/40">developer_board</span>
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
    </div>
  );
};

export default Dashboard;
