import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';
import Icon from '../components/Icon';
import LoadingScreen from '../components/LoadingScreen';
import CodeEditor from '../components/CodeEditor';
import ConsolePane from '../components/ConsolePane';

const ProblemDetail = () => {
  const { id } = useParams();
  
  // Problems details states
  const [problem, setProblem] = useState(null);
  const [loadingProblem, setLoadingProblem] = useState(true);
  const [problemError, setProblemError] = useState('');

  // Monaco Editor & Language states
  const [codes, setCodes] = useState({
    python: '',
    cpp: '',
    java: '',
    javascript: ''
  });
  const [language, setLanguage] = useState('python'); // 'python' | 'cpp' | 'java' | 'javascript'

  // Submissions history list states
  const [submissions, setSubmissions] = useState([]);
  const [loadingSubmissions, setLoadingSubmissions] = useState(false);
  const [leftTab, setLeftTab] = useState('description'); // 'description' | 'submissions'
  const [isTopicsExpanded, setIsTopicsExpanded] = useState(false);
  const [expandedHints, setExpandedHints] = useState({});

  // Code Viewer States
  const [viewingCode, setViewingCode] = useState(null);
  const [viewingLanguage, setViewingLanguage] = useState('');
  const [fetchingCode, setFetchingCode] = useState(false);
  const [copySuccess, setCopySuccess] = useState(false);

  const handleViewCode = async (submissionId) => {
    setFetchingCode(true);
    setCopySuccess(false);
    try {
      console.log(`[WORKSPACE] Fetching code for submission: ${submissionId}`);
      const response = await axios.get(`/submissions/${submissionId}/code`);
      setViewingCode(response.data.code);
      setViewingLanguage(response.data.language);
    } catch (err) {
      console.error('[WORKSPACE ERROR] Failed to fetch submission code:', err);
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

  // Testing runs & executions states
  const [customInput, setCustomInput] = useState('');
  const [runResult, setRunResult] = useState(null);
  const [submissionResult, setSubmissionResult] = useState(null);
  const [isRunning, setIsRunning] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Fetch problem metadata and submissions history on mount
  useEffect(() => {
    const fetchProblemData = async () => {
      try {
        console.log(`[WORKSPACE] Loading Problem ID: ${id}...`);
        const response = await axios.get(`/problems/${id}`);
        const loadedProblem = response.data;
        setProblem(loadedProblem);
        
        // Initialize codes from database snippets if available
        const snippets = loadedProblem.code_snippets || {};
        setCodes({
          python: snippets.python3 || snippets.python || '',
          cpp: snippets.cpp || '',
          java: snippets.java || '',
          javascript: snippets.javascript || ''
        });
        
        // Load default customInput from first example if available
        if (loadedProblem.examples && loadedProblem.examples.length > 0) {
          const firstText = loadedProblem.examples[0].example_text || '';
          const inputMatch = firstText.match(/Input:\s*([\s\S]*?)(?=\nOutput:|\nExplanation:|$)/i);
          if (inputMatch) {
            setCustomInput(inputMatch[1].trim());
          }
        } else if (loadedProblem.samples && loadedProblem.samples.length > 0) {
          setCustomInput(loadedProblem.samples[0].input);
        }
      } catch (err) {
        console.error(`[WORKSPACE ERROR] Failed to fetch problem ID ${id}:`);
        console.error(err.response?.data?.error || err.message);
        setProblemError('Failed to fetch problem details. Please confirm the URL.');
      } finally {
        setLoadingProblem(false);
      }
    };

    fetchProblemData();
    fetchSubmissionHistory();
  }, [id]);

  const fetchSubmissionHistory = async () => {
    setLoadingSubmissions(true);
    try {
      console.log(`[WORKSPACE] Loading attempts history logs for Problem ID: ${id}...`);
      const response = await axios.get(`/submissions/problem/${id}`);
      setSubmissions(response.data);
    } catch (err) {
      console.error('[WORKSPACE ERROR] Failed to retrieve attempts history log:');
      console.error(err.response?.data?.error || err.message);
    } finally {
      setLoadingSubmissions(false);
    }
  };

  const executeRun = async (useCustomInput = false) => {
    setIsRunning(true);
    setRunResult(null);
    console.log(`[WORKSPACE] Triggering Run Code check (${useCustomInput ? 'custom input' : 'examples'})...`);
    try {
      const payload = {
        problemId: parseInt(id),
        code: codes[language],
        language,
        isRunOnly: true
      };

      if (useCustomInput && customInput.trim()) {
        payload.customInput = customInput;
      }

      const res = await axios.post('/submissions/submit', payload);
      const totalCases = res.data.total_test_cases || res.data.passed_test_cases || 1;

      setRunResult({
        status: res.data.status,
        time: res.data.runtime,
        memory: res.data.memory,
        passed_test_cases: res.data.passed_test_cases,
        total_test_cases: totalCases,
        compile_output: res.data.compile_error,
        stderr: res.data.runtime_error,
        stdout: res.data.status === 'Accepted'
          ? `All ${totalCases} example test case${totalCases !== 1 ? 's' : ''} passed!`
          : res.data.sample_actual,
        sample_input: res.data.sample_input,
        sample_expected: res.data.sample_expected,
        sample_actual: res.data.sample_actual
      });
    } catch (err) {
      console.error('[WORKSPACE ERROR] Run code transaction failed:');
      console.error(err.response?.data?.error || err.message);
      setRunResult({
        status: 'Compilation / Sandbox Error',
        time: 0,
        memory: 0,
        stderr: err.response?.data?.error || err.message,
        compile_output: 'Make sure your backend and Piston sandbox are connected.'
      });
    } finally {
      setIsRunning(false);
    }
  };

  const handleRunCode = () => executeRun(false);
  const handleRunCustom = () => executeRun(true);

  // Trigger complete 100 edge test cases validation
  const handleSubmitCode = async () => {
    setIsSubmitting(true);
    setSubmissionResult(null);
    console.log('[WORKSPACE] Initiating 100 edge-case batch submit transaction...');
    try {
      const response = await axios.post('/submissions/submit', {
        problemId: parseInt(id),
        code: codes[language],
        language
      });
      setSubmissionResult(response.data);
      
      // Reload attempts logs to view in submissions history tab
      fetchSubmissionHistory();
    } catch (err) {
      console.error('[WORKSPACE ERROR] Solution evaluation failed:');
      console.error(err.response?.data?.error || err.message);
      setSubmissionResult({
        status: 'Compilation / Connection Error',
        passed_test_cases: 0,
        runtime: 0,
        memory: 0,
        compile_error: err.response?.data?.error || err.message
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const getDifficultyColor = (diff) => {
    switch (diff) {
      case 'Easy': return 'bg-emerald-950/40 text-emerald-400 border-emerald-800/40';
      case 'Medium': return 'bg-amber-950/40 text-amber-400 border-amber-800/40';
      case 'Hard': return 'bg-rose-950/40 text-rose-400 border-rose-800/40';
      default: return 'bg-slate-900 text-slate-400 border-slate-700';
    }
  };

  if (loadingProblem) {
    return (
      <LoadingScreen
        message="Loading Problem Workspace"
        subtitle="Fetching problem details and preparing your editor..."
      />
    );
  }

  if (problemError || !problem) {
    return (
      <div className="flex flex-col min-h-screen bg-background text-on-surface">
        <Navbar />
        <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-4">
          <Icon name="warning" className="text-rose-500 w-12 h-12 mb-2" />
          <h2 className="text-xl font-bold">{problemError || 'Problem details could not be loaded.'}</h2>
          <Link to="/problems" className="px-5 py-2.5 bg-primary text-xs font-bold rounded hover:opacity-90">
            RETURN TO ARCHIVE
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-background text-on-surface overflow-hidden h-screen">
      <Navbar />

      <div className="flex-1 flex overflow-hidden h-[calc(100vh-64px-56px)]">
        <Sidebar />

        {/* IDE Split panel */}
        <div className="flex-1 flex flex-col lg:flex-row overflow-hidden p-4 gap-4">
          
          {/* LEFT PANEL: Problem description / Submissions logs */}
          <section className="flex-1 lg:w-1/2 flex flex-col bg-surface border border-outline-variant rounded-lg overflow-hidden h-full">
            {/* Header Tabs */}
            <div className="h-12 flex items-center justify-between px-4 bg-surface-container border-b border-outline-variant shrink-0 select-none">
              <div className="flex gap-4 h-full">
                <button 
                  onClick={() => setLeftTab('description')}
                  className={`font-mono text-xs font-bold px-3 h-full border-b-2 premium-transition flex items-center gap-1.5 ${
                    leftTab === 'description' 
                      ? 'border-primary text-primary' 
                      : 'border-transparent text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  <Icon name="description" className="w-4 h-4" />
                  DESCRIPTION
                </button>
                <button 
                  onClick={() => setLeftTab('submissions')}
                  className={`font-mono text-xs font-bold px-3 h-full border-b-2 premium-transition flex items-center gap-1.5 ${
                    leftTab === 'submissions' 
                      ? 'border-primary text-primary' 
                      : 'border-transparent text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  <Icon name="history" className="w-4 h-4" />
                  ATTEMPTS HISTORY ({submissions.length})
                </button>
              </div>

              <span className={`px-2 py-0.5 text-[9px] font-black uppercase tracking-wider border rounded font-mono ${getDifficultyColor(problem.difficulty)}`}>
                {problem.difficulty}
              </span>
            </div>

            {/* TAB CONTENT PANEL */}
            <div className="flex-1 overflow-y-auto p-6 scroll-smooth">
              
              {/* DESCRIPTION TAB */}
              {leftTab === 'description' && (
                <div className="space-y-6">
                  <div>
                    <h1 className="text-2xl font-black tracking-tight text-on-surface flex items-center gap-3">
                      <span className="text-on-surface-variant font-mono">#{problem.id}</span>
                      <span>{problem.title}</span>
                    </h1>
                    <div className="flex items-center gap-4 text-[10px] text-on-surface-variant/70 font-mono mt-2 select-none">
                      <span>TIME LIMIT: {problem.time_limit}s</span>
                      <span>•</span>
                      <span>MEMORY LIMIT: {problem.memory_limit}MB</span>
                    </div>

                    {/* Metadata Header with Topic tags and Difficulty */}
                    <div className="flex flex-wrap items-center gap-2 mt-4 select-none">
                      {/* Difficulty Pill */}
                      <span className={`px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider border rounded-full font-mono ${getDifficultyColor(problem.difficulty)}`}>
                        {problem.difficulty}
                      </span>

                      {/* Arena Badge (DSA or CP) */}
                      <span className={`px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider border rounded-full font-mono ${
                        problem.code_snippets && Object.keys(problem.code_snippets).length > 0
                          ? 'bg-indigo-950/40 text-indigo-400 border-indigo-800/40'
                          : 'bg-orange-950/40 text-orange-400 border-orange-800/40'
                      }`}>
                        {problem.code_snippets && Object.keys(problem.code_snippets).length > 0 ? 'DSA (LeetCode)' : 'CP Arena'}
                      </span>

                      {/* Topics Collapsible Button */}
                      {problem.topics && problem.topics.length > 0 && (
                        <button 
                          onClick={() => setIsTopicsExpanded(prev => !prev)}
                          className={`px-2.5 py-0.5 text-[10px] font-bold tracking-wider rounded-full border flex items-center gap-1 transition-all duration-300 ${
                            isTopicsExpanded 
                              ? 'bg-primary text-white border-primary' 
                              : 'bg-surface-container hover:bg-surface-container-high text-on-surface-variant hover:text-on-surface border-outline-variant/60'
                          }`}
                        >
                          <Icon name="sell" className="w-3.5 h-3.5" />
                          <span>TOPICS</span>
                          <Icon name="keyboard_arrow_down" className="w-3 h-3 transition-transform duration-300" style={{ transform: isTopicsExpanded ? 'rotate(180deg)' : 'none' }} />
                        </button>
                      )}
                    </div>

                    {/* Expandable Topics Panel */}
                    {isTopicsExpanded && problem.topics && problem.topics.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 p-3.5 bg-surface-container/50 border border-outline-variant/40 rounded-xl mt-3 select-none animate-fade-in">
                        {problem.topics.map((t, idx) => (
                          <span 
                            key={idx} 
                            className="px-2.5 py-1 bg-surface-container-high border border-outline-variant/60 hover:border-primary text-on-surface hover:text-primary text-[10.5px] font-bold rounded-md font-mono select-all transition-all duration-300 cursor-pointer shadow-sm"
                          >
                            {t}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Render Markdown Problem Description */}
                  <div className="text-sm text-on-surface-variant leading-relaxed font-sans space-y-4 select-text">
                    {renderMarkdown(problem.description)}
                  </div>

                  {/* Examples Section */}
                  <div className="space-y-4 border-t border-outline-variant/30 pt-6">
                    <h3 className="text-xs font-black uppercase font-sans text-on-surface tracking-wider select-none flex items-center gap-1.5">
                      <Icon name="sticky_note_2" className="w-4 h-4" />
                      EXAMPLES
                    </h3>
                    {problem.examples && problem.examples.length > 0 ? (
                      problem.examples.map((ex, idx) => renderExampleCard(ex, idx))
                    ) : problem.samples && problem.samples.length > 0 ? (
                      problem.samples.map((sample, idx) => (
                        <div key={idx} className="bg-background border border-outline-variant p-4 rounded-lg font-mono text-xs space-y-2">
                          <div className="text-[10px] font-bold text-secondary uppercase font-sans tracking-wide">Example #{idx + 1}</div>
                          <div className="text-on-surface-variant"><span className="text-primary font-bold">Input:</span><pre className="mt-1 bg-surface p-2 rounded text-on-surface">{sample.input}</pre></div>
                          <div className="text-on-surface-variant"><span className="text-emerald-400 font-bold">Output:</span><pre className="mt-1 bg-surface p-2 rounded text-emerald-400">{sample.expected_output}</pre></div>
                        </div>
                      ))
                    ) : (
                      <div className="text-on-surface-variant/50 italic text-xs">No sample examples available.</div>
                    )}
                  </div>

                  {/* Constraints Section */}
                  {problem.constraints && problem.constraints.length > 0 && (
                    <div className="space-y-3 pt-6 border-t border-outline-variant/30 mt-6 select-text">
                      <h3 className="text-xs font-black uppercase font-sans text-on-surface tracking-wider select-none flex items-center gap-1.5">
                        <Icon name="rule" className="w-4 h-4" />
                        CONSTRAINTS
                      </h3>
                      <ul className="list-disc pl-5 space-y-1.5 text-xs text-on-surface-variant leading-relaxed">
                        {problem.constraints.map((c, i) => (
                          <li key={i} className="font-sans">
                            {parseInlineMarkdown(c)}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Hints Section */}
                  {problem.hints && problem.hints.length > 0 && (
                    <div className="space-y-3 pt-6 border-t border-outline-variant/30 mt-6 select-none">
                      <h3 className="text-xs font-black uppercase font-sans text-on-surface tracking-wider select-none flex items-center gap-1.5 mb-1">
                        <Icon name="lightbulb" className="w-4 h-4 text-amber-400" />
                        PROBLEM HINTS
                      </h3>
                      
                      <div className="space-y-2.5">
                        {problem.hints.map((hint, idx) => {
                          const isHintOpen = !!expandedHints[idx];
                          return (
                            <div 
                              key={idx} 
                              className={`border rounded-xl overflow-hidden premium-transition ${
                                isHintOpen 
                                  ? 'bg-surface-container/60 border-primary/30 shadow-md shadow-primary/5' 
                                  : 'bg-surface-container-low border-outline-variant/50 hover:border-outline-variant hover:bg-surface-container-high'
                              }`}
                            >
                              <button
                                onClick={() => setExpandedHints(prev => ({ ...prev, [idx]: !isHintOpen }))}
                                className="w-full flex items-center justify-between px-4 py-3 text-left font-sans text-xs font-extrabold text-on-surface-variant hover:text-on-surface"
                              >
                                <span className="flex items-center gap-2">
                                  <Icon name="lightbulb" className={`w-4 h-4 ${isHintOpen ? 'text-primary' : 'text-on-surface-variant'}`} />
                                  Hint #{idx + 1}
                                </span>
                                <Icon name="keyboard_arrow_down" className="w-4 h-4 transition-transform duration-300" style={{ transform: isHintOpen ? 'rotate(180deg)' : 'none' }} />
                              </button>
                              
                              {isHintOpen && (
                                <div className="px-4 pb-4.5 pt-1 text-xs text-on-surface-variant font-sans leading-relaxed select-text border-t border-outline-variant/10 animate-fade-in">
                                  {parseInlineMarkdown(hint)}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* SUBMISSIONS HISTORY LOGS TAB */}
              {leftTab === 'submissions' && (
                <div className="space-y-4">
                  {loadingSubmissions ? (
                    <LoadingScreen variant="inline" message="Loading Attempts" />
                  ) : submissions.length > 0 ? (
                    <div className="space-y-3">
                      {submissions.map((sub) => (
                        <div key={sub.id} className="glass-panel p-4 rounded border border-outline-variant flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className={`w-2 h-2 rounded-full ${
                                sub.status === 'Accepted' ? 'bg-emerald-400' : 'bg-rose-400'
                              }`}></span>
                              <strong className={`font-mono text-xs ${
                                sub.status === 'Accepted' ? 'text-emerald-400' : 'text-rose-400'
                              }`}>
                                {sub.status}
                              </strong>
                              <span className="text-[10px] text-on-surface-variant font-mono uppercase bg-background px-2 py-0.5 rounded border border-outline-variant/40">
                                {sub.language}
                              </span>
                            </div>
                            <div className="text-[10px] text-on-surface-variant opacity-80 mt-1">
                              Submission No: #{sub.submission_no} | Runtime: {sub.runtime.toFixed(1)}ms | Memory: {sub.memory}KB
                            </div>
                            <div className="text-[9px] text-on-surface-variant/40 mt-0.5">
                              Submitted: {new Date(sub.created_at).toLocaleString()}
                            </div>
                          </div>

                          <button 
                            onClick={() => handleViewCode(sub.id)}
                            className="px-3.5 py-1.5 bg-background border border-outline-variant hover:border-primary text-on-surface hover:text-primary text-[10px] font-bold rounded flex items-center gap-1.5 premium-transition"
                            title="View Submitted Source Code"
                          >
                            <Icon name="code" className="w-3.5 h-3.5" />
                            CODE
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-20 text-on-surface-variant/50 italic glass-panel border border-outline-variant rounded">
                      You have not submitted any solutions for this problem yet.
                    </div>
                  )}
                </div>
              )}

            </div>
          </section>

          {/* RIGHT PANEL: Editor Monaco & Terminal console */}
          <section className="flex-1 lg:w-1/2 flex flex-col gap-4 h-full overflow-hidden">
            {/* Monaco Workspace */}
            <div className="flex-1 overflow-hidden min-h-[300px]">
              <CodeEditor 
                code={codes[language]} 
                language={language} 
                onChange={(val) => setCodes(prev => ({ ...prev, [language]: val }))}
                onLanguageChange={setLanguage}
                isDsa={problem?.code_snippets && Object.keys(problem.code_snippets).length > 0}
                codeSnippets={problem?.code_snippets}
                onReset={() => {
                  const snippets = problem?.code_snippets || {};
                  const defaultSnippet = (language === 'python' ? (snippets.python3 || snippets.python) : snippets[language]) || '';
                  setCodes(prev => ({ ...prev, [language]: defaultSnippet }));
                }}
              />
            </div>

            {/* Test Case / Runs matching terminal Console */}
            <div className="shrink-0">
              <ConsolePane 
                runResult={runResult}
                submissionResult={submissionResult}
                customInput={customInput}
                onCustomInputChange={setCustomInput}
                onRunCustom={handleRunCustom}
                isRunning={isRunning}
                isSubmitting={isSubmitting}
                exampleCount={problem?.examples?.length || problem?.samples?.length || 0}
              />
            </div>
          </section>

        </div>
      </div>

      {/* FIXED BOTTOM ACTIONS BAR */}
      <div className="h-14 bg-surface border-t border-outline-variant shrink-0 px-8 flex items-center justify-between z-[100] select-none">
        <Link 
          to="/problems" 
          className="px-4 py-2 border border-outline hover:bg-surface-container text-on-surface-variant hover:text-on-surface font-extrabold text-[10px] tracking-wider rounded premium-transition flex items-center gap-1.5"
        >
          <Icon name="arrow_back" className="w-3.5 h-3.5" />
          PROBLEM LIST
        </Link>

        <div className="flex items-center gap-3">
          <button 
            onClick={handleRunCode}
            disabled={isRunning || isSubmitting}
            className="h-10 px-5 flex items-center gap-2 bg-transparent border border-secondary text-secondary font-extrabold text-[10px] tracking-wider hover:bg-secondary/5 transition-all active:scale-95 rounded disabled:opacity-50"
          >
            <Icon name="play_arrow" className="w-3.5 h-3.5" />
            RUN CODE
          </button>

          <button 
            onClick={handleSubmitCode}
            disabled={isRunning || isSubmitting}
            className="h-10 px-6 flex items-center gap-2 bg-primary text-white font-extrabold text-[10px] tracking-wider hover:bg-indigo-700 transition-all active:scale-95 rounded disabled:opacity-50 shadow-lg shadow-primary/10"
          >
            <Icon name="rocket_launch" className="w-3.5 h-3.5" />
            SUBMIT SOLUTION
          </button>
        </div>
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

// Sleek, fully Offline Client-Side Markdown Parser/Compiler
const parseInlineMarkdown = (inlineText) => {
  if (!inlineText) return '';
  const codeParts = inlineText.split(/`([^`]+)`/g);
  return codeParts.map((part, idx) => {
    if (idx % 2 === 1) {
      return (
        <code key={idx} className="bg-surface-container-high text-primary font-mono px-1.5 py-0.5 rounded border border-outline-variant/40 text-xs mx-0.5 shadow-sm font-semibold select-all">
          {part}
        </code>
      );
    }
    const boldParts = part.split(/\*\*([^*]+)\*\*/g);
    return boldParts.map((bPart, bIdx) => {
      if (bIdx % 2 === 1) {
        return (
          <strong key={bIdx} className="font-extrabold text-on-surface tracking-wide">
            {bPart}
          </strong>
        );
      }
      return bPart;
    });
  });
};

const renderMarkdown = (text) => {
  if (!text) return null;
  const blocks = text.split(/\n\n+/);
  return blocks.map((block, blockIdx) => {
    block = block.trim();
    if (!block) return null;
    
    if (block.startsWith('```')) {
      const match = block.match(/^```(\w*)\n([\s\S]*)\n```$/) || block.match(/^```(\w*)\s*([\s\S]*)\s*```$/);
      if (match) {
        const code = match[2];
        return (
          <div key={blockIdx} className="bg-background/80 border border-outline-variant/60 rounded-lg p-4 font-mono text-xs overflow-x-auto my-3 glass-panel">
            <pre className="text-on-surface-variant leading-relaxed select-all">{code}</pre>
          </div>
        );
      }
    }
    
    if (block.startsWith('### ')) {
      const title = block.replace('### ', '');
      return (
        <h3 key={blockIdx} className="text-sm font-black tracking-wider uppercase font-sans text-on-surface border-b border-outline-variant/30 pb-2 mt-6 mb-3">
          {title}
        </h3>
      );
    }
    if (block.startsWith('## ')) {
      const title = block.replace('## ', '');
      return (
        <h2 key={blockIdx} className="text-base font-black tracking-tight font-sans text-on-surface border-b border-outline-variant/30 pb-2 mt-6 mb-3">
          {title}
        </h2>
      );
    }
    
    if (block.startsWith('- ') || block.startsWith('* ')) {
      const items = block.split(/\n[-*]\s+/).map(item => item.replace(/^[-*]\s+/, ''));
      return (
        <ul key={blockIdx} className="list-disc pl-6 space-y-2 my-3 text-on-surface-variant font-sans leading-relaxed">
          {items.map((item, itemIdx) => (
            <li key={itemIdx}>
              {parseInlineMarkdown(item)}
            </li>
          ))}
        </ul>
      );
    }
    
    if (block.startsWith('Custom Judge:') || block.startsWith('Explanation:')) {
      return (
        <div key={blockIdx} className="border-l-4 border-primary bg-primary/5 pl-4 py-2.5 my-3 rounded-r-md font-sans text-on-surface-variant">
          {parseInlineMarkdown(block)}
        </div>
      );
    }
    
    return (
      <p key={blockIdx} className="font-sans leading-relaxed text-on-surface-variant text-[13.5px]">
        {parseInlineMarkdown(block)}
      </p>
    );
  });
};

const renderExampleCard = (ex, idx) => {
  const text = ex.example_text || '';
  const lines = text.split('\n');
  let inputContent = '';
  let outputContent = '';
  let explanationContent = '';
  let generalContent = [];
  
  lines.forEach(line => {
    const trimmed = line.trim();
    if (trimmed.startsWith('Input:')) {
      inputContent = trimmed.replace(/^Input:\s*/, '');
    } else if (trimmed.startsWith('Output:')) {
      outputContent = trimmed.replace(/^Output:\s*/, '');
    } else if (trimmed.startsWith('Explanation:')) {
      explanationContent = trimmed.replace(/^Explanation:\s*/, '');
    } else if (explanationContent) {
      explanationContent += '\n' + trimmed;
    } else if (inputContent || outputContent) {
      generalContent.push(trimmed);
    } else {
      generalContent.push(trimmed);
    }
  });

  const hasParsedStructure = inputContent || outputContent || explanationContent;

  return (
    <div key={idx} className="bg-surface-container-low border border-outline-variant/60 p-5 rounded-xl font-sans text-xs space-y-3 glass-panel my-4 hover:border-outline premium-transition select-text">
      <div className="text-[10px] font-black text-secondary uppercase font-sans tracking-widest flex items-center gap-1.5 select-none">
        <Icon name="sticky_note_2" className="w-4 h-4" />
        EXAMPLE {ex.example_num || idx + 1}
      </div>
      
      {hasParsedStructure ? (
        <div className="space-y-2.5 font-mono text-[12.5px] leading-relaxed">
          {inputContent && (
            <div className="text-on-surface-variant flex flex-col md:flex-row md:items-start gap-1">
              <span className="text-primary font-bold font-sans select-none w-20 shrink-0">Input:</span>
              <code className="text-on-surface bg-surface-container px-2 py-0.5 rounded border border-outline-variant/20 overflow-x-auto max-w-full font-semibold">{inputContent}</code>
            </div>
          )}
          {outputContent && (
            <div className="text-on-surface-variant flex flex-col md:flex-row md:items-start gap-1">
              <span className="text-emerald-400 font-bold font-sans select-none w-20 shrink-0">Output:</span>
              <code className="text-emerald-400 bg-surface-container px-2 py-0.5 rounded border border-outline-variant/20 overflow-x-auto max-w-full font-semibold">{outputContent}</code>
            </div>
          )}
          {generalContent.length > 0 && (
            <div className="text-on-surface-variant/85 bg-surface-container/10 p-2.5 rounded border border-outline-variant/10 whitespace-pre-wrap">
              {generalContent.join('\n')}
            </div>
          )}
          {explanationContent && (
            <div className="text-on-surface-variant/90 flex flex-col md:flex-row md:items-start gap-1 font-sans mt-2 border-t border-outline-variant/20 pt-2 text-[12px] leading-normal">
              <span className="text-amber-400 font-bold select-none w-20 shrink-0">Explanation:</span>
              <div className="flex-1 whitespace-pre-wrap">{explanationContent}</div>
            </div>
          )}
        </div>
      ) : (
        <pre className="whitespace-pre-wrap bg-surface-container/60 p-3.5 rounded-lg border border-outline-variant/30 text-on-surface-variant font-mono text-[12px] leading-relaxed select-all">
          {text}
        </pre>
      )}
    </div>
  );
};

export default ProblemDetail;
