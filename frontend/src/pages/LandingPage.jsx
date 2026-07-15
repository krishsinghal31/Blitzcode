import React from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { useAuth } from '../context/AuthContext';
import Icon from '../components/Icon';
import BlitzCodeLogo from '../components/BlitzCodeLogo';

const LandingPage = () => {
  const { isAuthenticated } = useAuth();

  return (
    <div className="flex flex-col min-h-screen bg-background text-on-surface">
      <Navbar />

      {/* Hero Section */}
      <section className="flex-1 max-w-7xl mx-auto w-full px-8 py-20 flex flex-col lg:flex-row items-center justify-between gap-12 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-indigo-950/10 via-background to-background">
        <div className="flex-1 space-y-8 text-center lg:text-left">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-primary/25 bg-primary/5 text-xs text-primary font-mono font-bold tracking-wider uppercase select-none">
            <BlitzCodeLogo showText={false} className="h-4 w-4" />
            <span>NEXT-GEN COMPETITIVE CODING SANDBOX</span>
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tighter text-on-surface leading-none">
            Optimize Algorithms. <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-secondary">
              Master Data Structures.
            </span>
          </h1>

          <p className="text-sm sm:text-base text-on-surface-variant max-w-xl leading-relaxed mx-auto lg:mx-0">
            BlitzCode is an enterprise-grade competitive programming and DSA practice environment. 
            Test your source code instantly in Monaco workspaces evaluated against 100 LLM-driven edge-cases.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 max-w-2xl mt-4 w-full">
            {/* Card 1: DSA Practice Arena */}
            <div className="relative group overflow-hidden rounded-xl border border-emerald-500/20 bg-emerald-950/5 hover:bg-emerald-950/10 p-6 flex flex-col justify-between premium-transition min-h-[190px] hover:scale-[1.02] hover:border-emerald-500/40">
              <div className="absolute -inset-1 bg-gradient-to-r from-emerald-500 to-teal-500 rounded-xl blur opacity-0 group-hover:opacity-10 premium-transition"></div>
              <div className="relative space-y-3">
                <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-emerald-500/10 text-[9px] font-black text-emerald-400 uppercase tracking-widest font-mono">
                  LeetCode Style
                </div>
                <h3 className="text-lg font-black text-on-surface flex items-center gap-2">
                  <Icon name="code_blocks" className="text-emerald-400 w-5 h-5" />
                  DSA PRACTICE
                </h3>
                <p className="text-xs text-on-surface-variant leading-relaxed">
                  Solve algorithms using standard class stubs. Monaco templates auto-sync with behind-the-scenes driver wrappers.
                </p>
              </div>
              <Link
                to="/problems?arena=dsa"
                className="relative mt-4 h-9 px-4 inline-flex items-center justify-center bg-emerald-500 hover:bg-emerald-600 text-white font-extrabold text-[10px] tracking-wider rounded transition-all shadow-md shadow-emerald-500/10 uppercase"
              >
                Enter DSA Arena
              </Link>
            </div>

            {/* Card 2: CP Sandbox Contest */}
            <div className="relative group overflow-hidden rounded-xl border border-indigo-500/20 bg-indigo-950/5 hover:bg-indigo-950/10 p-6 flex flex-col justify-between premium-transition min-h-[190px] hover:scale-[1.02] hover:border-indigo-500/40">
              <div className="absolute -inset-1 bg-gradient-to-r from-indigo-500 to-violet-500 rounded-xl blur opacity-0 group-hover:opacity-10 premium-transition"></div>
              <div className="relative space-y-3">
                <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-indigo-500/10 text-[9px] font-black text-indigo-400 uppercase tracking-widest font-mono">
                  Codeforces Style
                </div>
                <h3 className="text-lg font-black text-on-surface flex items-center gap-2">
                  <Icon name="terminal" className="text-indigo-400 w-5 h-5" />
                  CP SANDBOX
                </h3>
                <p className="text-xs text-on-surface-variant leading-relaxed">
                  Experience raw Competitive Programming. Standard I/O token parsing and custom fast execution loops.
                </p>
              </div>
              <Link
                to="/problems?arena=cp"
                className="relative mt-4 h-9 px-4 inline-flex items-center justify-center bg-primary hover:bg-indigo-700 text-white font-extrabold text-[10px] tracking-wider rounded transition-all shadow-md shadow-primary/10 uppercase"
              >
                Enter CP Arena
              </Link>
            </div>
          </div>
        </div>

        {/* Hero Image Mockup (Visualizing splitting Monaco workspace) */}
        <div className="flex-1 w-full max-w-xl relative">
          <div className="absolute -inset-1 bg-gradient-to-r from-primary to-secondary rounded-2xl blur opacity-30 select-none"></div>
          <div className="relative glass-panel-high border border-outline-variant/80 rounded-2xl overflow-hidden shadow-2xl p-6 font-mono text-xs text-on-surface-variant flex flex-col h-[380px]">
            {/* Top tabs bar */}
            <div className="flex items-center justify-between pb-4 border-b border-outline-variant/40 shrink-0">
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-hard"></span>
                <span className="w-2.5 h-2.5 rounded-full bg-medium"></span>
                <span className="w-2.5 h-2.5 rounded-full bg-easy"></span>
              </div>
              <div className="text-[10px] text-on-surface-variant select-none bg-background px-3 py-1 border border-outline-variant rounded uppercase font-bold">
                PYTHON 3 WORKSPACE
              </div>
            </div>

            {/* Monaco code mock lines */}
            <div className="flex-1 py-6 space-y-3.5 overflow-hidden">
              <div>
                <span className="text-secondary">class</span> <span className="text-on-surface font-bold">Solution</span>:
              </div>
              <div className="pl-6">
                <span className="text-secondary">def</span> <span className="text-primary font-bold">validAnagram</span>(<span className="text-on-surface">self, s: str, t: str</span>) -&gt; <span className="text-secondary">bool</span>:
              </div>
              <div className="pl-12 text-on-surface-variant/40 italic">
                # Running LLM generation... Generated 100 edge cases.
              </div>
              <div className="pl-12">
                <span className="text-secondary">if</span> len(s) != len(t):
              </div>
              <div className="pl-18">
                <span className="text-secondary">return False</span>
              </div>
              <div className="pl-12">
                char_map = {}
              </div>
              <div className="pl-12">
                <span className="text-secondary">for</span> char <span className="text-secondary">in</span> s:
              </div>
              <div className="pl-18">
                char_map[char] = char_map.get(char, <span className="text-secondary">0</span>) + <span className="text-secondary">1</span>
              </div>
            </div>

            {/* Output log console footer */}
            <div className="mt-auto p-4 rounded bg-emerald-950/20 text-emerald-400 border border-emerald-900/30 flex items-center justify-between shrink-0">
              <span className="flex items-center gap-2 font-bold uppercase tracking-wider text-[10px]">
                <Icon name="check_circle" className="text-emerald-400 w-4 h-4 animate-pulse" />
                ALL 100 TEST CASES PASSED
              </span>
              <span className="text-[9px]">Time: 42ms | Memory: 14.1MB</span>
            </div>
          </div>
        </div>
      </section>

      {/* Detailed Features Grid */}
      <section className="bg-surface/50 border-t border-outline-variant/60 py-20 px-8">
        <div className="max-w-7xl mx-auto w-full space-y-12">
          <div className="text-center space-y-4 max-w-xl mx-auto">
            <h2 className="text-3xl font-extrabold tracking-tighter text-on-surface">
              Engineered For Modern Competitive Coding
            </h2>
            <p className="text-xs text-on-surface-variant leading-relaxed">
              BlitzCode is equipped with specialized API services to maximize testing confidence and execution speeds.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            
            {/* Feature 1 */}
            <div className="glass-panel p-8 border border-outline-variant/60 rounded-xl space-y-4 hover:border-primary/20 premium-transition">
              <div className="w-12 h-12 rounded bg-primary/10 border border-primary/25 text-primary flex items-center justify-center">
                <Icon name="integration_instructions" className="text-primary w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-on-surface">Interactive Monaco Editor</h3>
              <p className="text-xs text-on-surface-variant leading-relaxed">
                Utilize Microsoft's Monaco code workspace natively in your browser. Complete with boilerplate structures and custom language selectors for C++, Python, Java, and JavaScript.
              </p>
            </div>

            {/* Feature 2 */}
            <div className="glass-panel p-8 border border-outline-variant/60 rounded-xl space-y-4 hover:border-secondary/20 premium-transition">
              <div className="w-12 h-12 rounded bg-secondary/10 border border-secondary/25 text-secondary flex items-center justify-center">
                <Icon name="network_check" className="text-secondary w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-on-surface">100 Edge Case Verification</h3>
              <p className="text-xs text-on-surface-variant leading-relaxed">
                Problems are synthesized by OpenAI to automatically compile exactly 100 test case inputs covering extreme values, limits, and random patterns, executing outcomes via Piston.
              </p>
            </div>

            {/* Feature 3 */}
            <div className="glass-panel p-8 border border-outline-variant/60 rounded-xl space-y-4 hover:border-primary/20 premium-transition">
              <div className="w-12 h-12 rounded bg-primary/10 border border-primary/25 text-primary flex items-center justify-center">
                <Icon name="archive" className="text-primary w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-on-surface">Gzip Cloudinary Archiving</h3>
              <p className="text-xs text-on-surface-variant leading-relaxed">
                Every code submission is dynamically compressed into a gzip binary file on our server, base64-encoded, and uploaded securely to Cloudinary raw storage archives.
              </p>
            </div>

          </div>
        </div>
      </section>

      {/* Footer bar */}
      <footer className="border-t border-outline-variant/40 py-8 text-center text-xs text-on-surface-variant/40 select-none">
        &copy; {new Date().getFullYear()} BlitzCode CP Sandbox. Built with Google Stitch aesthetics.
      </footer>
    </div>
  );
};

export default LandingPage;

