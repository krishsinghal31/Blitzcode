import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import axios from 'axios';
import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';
import ProblemCard from '../components/ProblemCard';
import LoadingScreen from '../components/LoadingScreen';

const ProblemLibrary = () => {
  const [problems, setProblems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // URL Search Params for Arena & Topic filtering
  const [searchParams, setSearchParams] = useSearchParams();
  const arena = searchParams.get('arena') || 'dsa'; // 'dsa' | 'cp'
  const topic = searchParams.get('topic') || 'All';

  // Searching & Difficulty Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDifficulty, setSelectedDifficulty] = useState('All'); // 'All' | 'Easy' | 'Medium' | 'Hard'

  useEffect(() => {
    const fetchProblems = async () => {
      try {
        console.log('[LIBRARY] Fetching problem sets from backend REST server...');
        const response = await axios.get('/problems');
        setProblems(response.data);
      } catch (err) {
        console.error('[LIBRARY ERROR] Failed to fetch problem sets:');
        console.error(err.response?.data?.error || err.message);
        setError('Could not establish database connection to load coding problems.');
      } finally {
        setLoading(false);
      }
    };

    fetchProblems();
  }, []);

  // Arena-specific categories/topics
  const dsaTopics = [
    'All', 'Array', 'Hash Table', 'Two Pointers', 'String', 'Binary Search', 
    'Dynamic Programming', 'Math', 'Sorting', 'Tree', 'Depth-First Search', 
    'Breadth-First Search', 'Matrix', 'Linked List'
  ];

  const cpTopics = [
    'All', 'Greedy', 'Math', 'Number Theory', 'Graphs', 'Dynamic Programming', 
    'Sorting', 'Binary Search', 'Constructive Algorithms', 'Strings', 'Brute Force'
  ];

  const activeTopics = arena === 'dsa' ? dsaTopics : cpTopics;

  // Filter problems based on active arena, search query, difficulty, and selected topic tag
  const filteredProblems = problems.filter(prob => {
    // 1. Arena filter
    const isProblemDsa = prob.is_dsa;
    const matchesArena = arena === 'dsa' ? isProblemDsa : !isProblemDsa;
    
    // 2. Search query filter
    const matchesSearch = prob.title.toLowerCase().includes(searchQuery.toLowerCase());
    
    // 3. Difficulty filter
    const matchesDifficulty = selectedDifficulty === 'All' || prob.difficulty === selectedDifficulty;
    
    // 4. Topic tag filter
    let matchesTopic = true;
    if (topic !== 'All') {
      const tagsList = prob.tags ? prob.tags.split(',').map(tag => tag.trim().toLowerCase()) : [];
      matchesTopic = tagsList.includes(topic.toLowerCase());
    }
    
    return matchesArena && matchesSearch && matchesDifficulty && matchesTopic;
  });

  // Calculate difficulty numbers for dashboard statistics cards based strictly on the active arena
  const activeArenaProblems = problems.filter(prob => arena === 'dsa' ? prob.is_dsa : !prob.is_dsa);
  const stats = {
    Total: activeArenaProblems.length,
    Easy: activeArenaProblems.filter(p => p.difficulty === 'Easy').length,
    Medium: activeArenaProblems.filter(p => p.difficulty === 'Medium').length,
    Hard: activeArenaProblems.filter(p => p.difficulty === 'Hard').length
  };

  return (
    <div className="flex flex-col min-h-screen bg-background text-on-surface">
      <Navbar />
      
      <div className="flex-1 flex overflow-hidden h-[calc(100vh-64px)]">
        <Sidebar />

        <main className="flex-1 overflow-y-auto p-8 max-w-5xl mx-auto w-full space-y-6">
          
          {/* Top Header Section */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-1">
              <h1 className="text-3xl font-extrabold tracking-tighter text-on-surface capitalize">
                {arena === 'dsa' ? 'DSA Practice Arena' : 'Competitive Programming'}
              </h1>
              <p className="text-xs text-on-surface-variant leading-relaxed max-w-xl">
                {arena === 'dsa' 
                  ? 'Master algorithms and data structures using LeetCode stubs with smart back-end test harnesses.' 
                  : 'Compete in Codeforces-style stdin/stdout challenges. Maximize optimization and custom parser speed.'
                }
              </p>
            </div>

            {/* Sliding Pill Arena Toggle */}
            <div className="flex select-none shrink-0">
              <div className="relative flex bg-surface-container border border-outline-variant p-1 rounded-full w-72 h-11">
                {/* Background sliding indicator */}
                <div 
                  className={`absolute top-1 bottom-1 rounded-full premium-transition w-[138px] ${
                    arena === 'cp' 
                      ? 'translate-x-[138px] bg-primary shadow-md shadow-primary/20' 
                      : 'translate-x-0 bg-emerald-500 shadow-md shadow-emerald-500/20'
                  }`}
                ></div>
                
                <button
                  onClick={() => setSearchParams({ arena: 'dsa', topic: 'All' })}
                  className={`relative flex-1 flex items-center justify-center gap-1.5 font-mono text-xs font-bold leading-none z-10 premium-transition ${
                    arena === 'dsa' ? 'text-white' : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  <span className="material-symbols-outlined text-sm">code_blocks</span>
                  DSA PRACTICE
                </button>
                
                <button
                  onClick={() => setSearchParams({ arena: 'cp', topic: 'All' })}
                  className={`relative flex-1 flex items-center justify-center gap-1.5 font-mono text-xs font-bold leading-none z-10 premium-transition ${
                    arena === 'cp' ? 'text-white' : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  <span className="material-symbols-outlined text-sm">terminal</span>
                  CP SANDBOX
                </button>
              </div>
            </div>
          </div>

          {error && (
            <div className="bg-rose-950/30 border border-rose-900/40 text-rose-400 p-4 rounded-lg text-xs flex items-start gap-2.5">
              <span className="material-symbols-outlined text-sm mt-0.5">error</span>
              <span>{error}</span>
            </div>
          )}

          {arena === 'cp' ? (
            <div className="glass-panel text-center py-20 px-6 border border-outline-variant/60 rounded-2xl flex flex-col items-center justify-center gap-6 animate-fade-in max-w-xl mx-auto mt-8 shadow-xl">
              <div className="w-16 h-16 bg-primary/10 border border-primary/20 rounded-full flex items-center justify-center text-primary shadow-lg shadow-primary/5 animate-pulse">
                <span className="material-symbols-outlined text-3xl">terminal</span>
              </div>
              <div className="space-y-2">
                <h2 className="text-xl font-extrabold tracking-tight text-on-surface">No problems added yet</h2>
                <p className="text-xs text-on-surface-variant max-w-sm mx-auto leading-relaxed">
                  Problems will be added soon.
                </p>
              </div>
              <div className="border-t border-outline-variant/30 pt-4 w-full max-w-xs text-xs font-semibold text-primary font-mono select-none">
                Have a good day!
              </div>
            </div>
          ) : (
            <>
              {/* Arena-aware Stats Cards */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 shrink-0">
                <div className="glass-panel p-4 rounded-lg border border-outline-variant/60 font-mono text-center">
                  <div className="text-[10px] text-on-surface-variant font-sans uppercase font-bold tracking-wider">AVAILABLE PROBLEMS</div>
                  <div className="text-2xl font-black text-on-surface mt-1">{stats.Total}</div>
                </div>
                <div className="glass-panel p-4 rounded-lg border border-outline-variant/60 font-mono text-center border-l-2 border-l-emerald-500/40">
                  <div className="text-[10px] text-emerald-400 font-sans uppercase font-bold tracking-wider">EASY</div>
                  <div className="text-2xl font-black text-emerald-400 mt-1">{stats.Easy}</div>
                </div>
                <div className="glass-panel p-4 rounded-lg border border-outline-variant/60 font-mono text-center border-l-2 border-l-amber-500/40">
                  <div className="text-[10px] text-amber-400 font-sans uppercase font-bold tracking-wider">MEDIUM</div>
                  <div className="text-2xl font-black text-amber-400 mt-1">{stats.Medium}</div>
                </div>
                <div className="glass-panel p-4 rounded-lg border border-outline-variant/60 font-mono text-center border-l-2 border-l-rose-500/40">
                  <div className="text-[10px] text-rose-400 font-sans uppercase font-bold tracking-wider">HARD</div>
                  <div className="text-2xl font-black text-rose-400 mt-1">{stats.Hard}</div>
                </div>
              </div>

              {/* Horizontal Topic Chip Slider */}
              <div 
                className="w-full overflow-x-auto py-1 shrink-0 select-none"
                style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
              >
                <div className="flex gap-2 min-w-max">
                  {activeTopics.map((t) => (
                    <button
                      key={t}
                      onClick={() => setSearchParams({ arena, topic: t })}
                      className={`px-4 py-1.5 text-[10px] font-extrabold uppercase tracking-wider border rounded-full font-mono premium-transition ${
                        topic === t
                          ? (arena === 'dsa' 
                              ? 'bg-emerald-950/40 text-emerald-400 border-emerald-800/40 shadow-sm shadow-emerald-500/10'
                              : 'bg-primary/20 text-primary border-primary/30 shadow-sm shadow-primary/10')
                          : 'bg-surface hover:bg-surface-container border-outline-variant text-on-surface-variant hover:text-on-surface'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              {/* Filtering Control Bar */}
              <div className="flex flex-col sm:flex-row items-center gap-4 bg-surface p-4 rounded-lg border border-outline-variant/60 shrink-0">
                {/* Search Input */}
                <div className="w-full sm:flex-1 relative">
                  <span className="material-symbols-outlined text-on-surface-variant text-lg absolute left-3 top-2.5">search</span>
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={`Search ${arena === 'dsa' ? 'DSA' : 'CP'} problems...`}
                    className="w-full bg-background border border-outline-variant pl-10 pr-4 py-2.5 rounded text-xs text-on-surface focus:outline-none glow-indigo font-mono"
                  />
                </div>

                {/* Difficulty Chips Filters */}
                <div className="flex gap-2 self-start sm:self-auto select-none">
                  {['All', 'Easy', 'Medium', 'Hard'].map((diff) => (
                    <button
                      key={diff}
                      onClick={() => setSelectedDifficulty(diff)}
                      className={`px-4 py-2 text-[10px] font-extrabold uppercase tracking-widest border rounded font-sans premium-transition ${
                        selectedDifficulty === diff
                          ? (arena === 'dsa' 
                              ? 'bg-emerald-500 text-white border-emerald-500 shadow-md shadow-emerald-500/10'
                              : 'bg-primary text-white border-primary shadow-md shadow-primary/10')
                          : 'bg-background hover:bg-surface-container border-outline text-on-surface-variant hover:text-on-surface'
                      }`}
                    >
                      {diff}
                    </button>
                  ))}
                </div>
              </div>

              {/* Problems List */}
              <div className="space-y-4">
                {loading ? (
                  <LoadingScreen
                    variant="inline"
                    message="Loading Problems Archive"
                    subtitle="Fetching problem list from database..."
                  />
                ) : filteredProblems.length > 0 ? (
                  filteredProblems.map((problem) => (
                    <ProblemCard key={problem.id} problem={problem} />
                  ))
                ) : (
                  <div className="glass-panel text-center py-16 px-6 border border-outline-variant/60 rounded-2xl flex flex-col items-center justify-center gap-4 animate-fade-in max-w-md mx-auto my-4 shadow-md">
                    <div className="w-12 h-12 bg-on-surface-variant/5 border border-outline-variant/30 rounded-full flex items-center justify-center text-on-surface-variant/60">
                      <span className="material-symbols-outlined text-2xl">sentiment_dissatisfied</span>
                    </div>
                    <div className="space-y-1">
                      <h3 className="text-sm font-bold text-on-surface uppercase tracking-wider">Sorry, no problems found</h3>
                      <p className="text-xs text-on-surface-variant leading-relaxed">
                        We couldn't find any questions matching your selected criteria. Try adjusting your filters or search query!
                      </p>
                    </div>
                    <div className="text-[10px] font-semibold text-primary font-mono select-none">
                      Have a great day!
                    </div>
                  </div>
                )}
              </div>
            </>
          )}

        </main>
      </div>
    </div>
  );
};

export default ProblemLibrary;
