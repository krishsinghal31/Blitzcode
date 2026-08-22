import React, { useState } from 'react';
import Icon from './Icon';

const ConsolePane = ({ 
  runResult, 
  submissionResult, 
  customInput, 
  onCustomInputChange,
  onRunCustom,
  isRunning, 
  isSubmitting,
  exampleCount = 0
}) => {
  const [activeTab, setActiveTab] = useState('console'); // 'console' | 'submission'
  const [isExpanded, setIsExpanded] = useState(true);

  return (
    <div className={`flex flex-col border border-outline-variant bg-surface rounded-lg overflow-hidden premium-transition ${
      isExpanded ? 'h-72' : 'h-11'
    }`}>
      {/* Header Bar */}
      <div className="h-11 flex items-center justify-between px-4 bg-surface-container border-b border-outline-variant shrink-0">
        <div className="flex gap-4 h-full">
          <button 
            onClick={() => { setActiveTab('console'); setIsExpanded(true); }}
            className={`font-mono text-xs font-bold px-3 h-full border-b-2 premium-transition flex items-center gap-1.5 ${
              activeTab === 'console' && isExpanded
                ? 'border-primary text-primary' 
                : 'border-transparent text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <Icon name="terminal" className="w-4 h-4" />
            CONSOLE & TEST RUNS
          </button>
          
          <button 
            onClick={() => { setActiveTab('submission'); setIsExpanded(true); }}
            className={`font-mono text-xs font-bold px-3 h-full border-b-2 premium-transition flex items-center gap-1.5 ${
              activeTab === 'submission' && isExpanded
                ? 'border-primary text-primary' 
                : 'border-transparent text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <Icon name="rocket_launch" className="w-4 h-4" />
            SUBMISSION REPORT
          </button>
        </div>

        <button 
          onClick={() => setIsExpanded(prev => !prev)}
          className="p-1.5 text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high rounded premium-transition"
        >
          <Icon name={isExpanded ? 'keyboard_arrow_down' : 'keyboard_arrow_up'} className="w-5 h-5" />
        </button>
      </div>

      {/* Pane Content */}
      {isExpanded && (
        <div className="flex-1 overflow-y-auto p-5 font-mono text-xs text-on-surface-variant">
          
          {/* TAB 1: CONSOLE / RUN CHECK */}
          {activeTab === 'console' && (
            <div className="space-y-4 min-h-full flex flex-col md:flex-row gap-6">
              {/* Left Column: Custom Stdin Input */}
              <div className="flex-1 flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <label className="text-[10px] font-bold text-on-surface font-sans uppercase tracking-wider">
                    Custom Input (optional)
                  </label>
                  {onRunCustom && (
                    <button
                      type="button"
                      onClick={onRunCustom}
                      disabled={isRunning || isSubmitting || !customInput.trim()}
                      className="px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-wider border border-secondary/50 text-secondary hover:bg-secondary/10 rounded premium-transition disabled:opacity-40 flex items-center gap-1"
                    >
                      <Icon name="play_arrow" className="w-3 h-3" />
                      Run Custom
                    </button>
                  )}
                </div>
                <textarea
                  value={customInput}
                  onChange={(e) => onCustomInputChange(e.target.value)}
                  placeholder="Enter custom standard inputs here..."
                  className="flex-1 bg-background text-on-surface border border-outline-variant p-3 rounded focus:outline-none focus:border-secondary font-mono text-xs resize-none"
                />
              </div>

              {/* Right Column: Execution Output */}
              <div className="flex-1 flex flex-col gap-2">
                <label className="text-[10px] font-bold text-on-surface font-sans uppercase tracking-wider">
                  Stdout / Run Result
                </label>
                <div className="flex-1 bg-background border border-outline-variant rounded p-3 overflow-y-auto min-h-[100px]">
                  {isRunning ? (
                    <div className="flex items-center gap-2 text-secondary h-full justify-center">
                      <Icon name="sync" className="spinner-animate w-4 h-4" />
                      <span>RUNNING AGAINST {exampleCount || 'PROBLEM'} EXAMPLES...</span>
                    </div>
                  ) : runResult ? (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between pb-2 border-b border-outline-variant/30">
                        <span className={`font-bold flex items-center gap-1 ${
                          runResult.status.includes('Success') || runResult.status.includes('Accepted') ? 'text-emerald-400' : 'text-rose-400'
                        }`}>
                          ● {runResult.status}
                        </span>
                        <span className="text-[10px]">
                          {runResult.total_test_cases
                            ? `${runResult.passed_test_cases}/${runResult.total_test_cases} examples`
                            : ''}
                          {' · '}
                          Time: {runResult.time.toFixed(0)}ms | Memory: {runResult.memory}KB
                        </span>
                      </div>
                      
                      {runResult.compile_output && (
                        <div className="text-rose-400">
                          <div className="font-bold text-[10px] uppercase font-sans tracking-wide">Compilation Error log:</div>
                          <pre className="whitespace-pre-wrap mt-1 opacity-95 text-[11px] bg-rose-950/20 p-2 rounded border border-rose-900/30">{runResult.compile_output}</pre>
                        </div>
                      )}
                      
                      {runResult.stderr && (
                        <div className="text-rose-400">
                          <div className="font-bold text-[10px] uppercase font-sans tracking-wide">Runtime Error log:</div>
                          <pre className="whitespace-pre-wrap mt-1 opacity-95 text-[11px] bg-rose-950/20 p-2 rounded border border-rose-900/30">{runResult.stderr}</pre>
                        </div>
                      )}

                      {runResult.stdout ? (
                        <div>
                          <div className="font-bold text-[10px] uppercase font-sans tracking-wide text-on-surface">Standard Output (stdout):</div>
                          <pre className="whitespace-pre-wrap mt-1 text-on-surface bg-surface-container p-2 rounded">{runResult.stdout}</pre>
                        </div>
                      ) : (
                        !runResult.stderr && !runResult.compile_output && <div className="text-on-surface-variant italic">No standard output returned.</div>
                      )}

                      {runResult.status !== 'Accepted' && runResult.sample_input && (
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-3 border-t border-outline-variant/30 mt-3 animate-fade-in">
                          <div>
                            <div className="font-sans text-[10px] font-bold text-on-surface uppercase tracking-wide">Failed Input:</div>
                            <pre className="mt-1 bg-background border border-outline-variant p-2 rounded max-h-[80px] overflow-y-auto font-mono text-[11px] text-on-surface-variant select-all">{runResult.sample_input}</pre>
                          </div>
                          <div>
                            <div className="font-sans text-[10px] font-bold text-emerald-400 uppercase tracking-wide">Expected Output:</div>
                            <pre className="mt-1 bg-background border border-outline-variant p-2 rounded max-h-[80px] overflow-y-auto font-mono text-[11px] text-emerald-400 select-all">{runResult.sample_expected}</pre>
                          </div>
                          <div>
                            <div className="font-sans text-[10px] font-bold text-rose-400 uppercase tracking-wide">Your Code Output:</div>
                            <pre className="mt-1 bg-background border border-outline-variant p-2 rounded max-h-[80px] overflow-y-auto font-mono text-[11px] text-rose-400 select-all">{runResult.sample_actual || '(no stdout)'}</pre>
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="text-on-surface-variant/50 italic h-full flex items-center justify-center text-center px-4">
                      Click "Run Code" to test against {exampleCount || 'problem'} example{exampleCount !== 1 ? 's' : ''}. Hidden test cases generate in the background.
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: OFFICIAL SUBMISSION REPORT */}
          {activeTab === 'submission' && (
            <div className="min-h-full flex flex-col justify-between">
              {isSubmitting ? (
                <div className="flex-1 flex items-center gap-2 text-primary h-full justify-center">
                  <Icon name="sync" className="spinner-animate w-4 h-4" />
                  <span>EVALUATING SOLUTION AGAINST 100 TEST CASES...</span>
                </div>
              ) : submissionResult ? (
                <div className="space-y-4">
                  {/* Solved Status Indicator Cards */}
                  <div className={`p-4 rounded border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                    submissionResult.status === 'Accepted' 
                      ? 'bg-emerald-950/20 text-emerald-400 border-emerald-900/40' 
                      : 'bg-rose-950/20 text-rose-400 border-rose-900/40'
                  }`}>
                    <div className="flex items-center gap-3">
                      <Icon 
                        name={submissionResult.status === 'Accepted' ? 'check_circle' : 'cancel'} 
                        className={`w-6 h-6 shrink-0 ${submissionResult.status === 'Accepted' ? 'text-emerald-400' : 'text-rose-400'}`} 
                      />
                      <div>
                        <div className="text-sm font-extrabold uppercase tracking-wide">
                          Submission Outcome: {submissionResult.status}
                        </div>
                        <div className="text-[10px] opacity-80 mt-0.5">
                          Passed Cases: <strong className="font-mono">{submissionResult.passed_test_cases} / 100</strong>
                        </div>
                      </div>
                    </div>

                    <div className="text-xs font-mono opacity-90 sm:text-right">
                      Avg Runtime: {submissionResult.runtime.toFixed(1)}ms <br />
                      Max Memory: {submissionResult.memory}KB
                    </div>
                  </div>

                  {/* Submission error details */}
                  {submissionResult.status !== 'Accepted' && (
                    <div className="space-y-3">
                      {submissionResult.compile_error && (
                        <div>
                          <div className="text-rose-400 font-bold font-sans text-[10px] uppercase tracking-wide">Compile Logs:</div>
                          <pre className="whitespace-pre-wrap mt-1 text-[11px] bg-rose-950/20 border border-rose-900/30 p-2.5 rounded text-rose-400">{submissionResult.compile_error}</pre>
                        </div>
                      )}

                      {submissionResult.runtime_error && (
                        <div>
                          <div className="text-rose-400 font-bold font-sans text-[10px] uppercase tracking-wide">Runtime Trace:</div>
                          <pre className="whitespace-pre-wrap mt-1 text-[11px] bg-rose-950/20 border border-rose-900/30 p-2.5 rounded text-rose-400">{submissionResult.runtime_error}</pre>
                        </div>
                      )}

                      {submissionResult.sample_input && (
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                          <div>
                            <div className="font-sans text-[10px] font-bold text-on-surface uppercase tracking-wide">Failed Input:</div>
                            <pre className="mt-1 bg-background border border-outline-variant p-2 rounded max-h-[80px] overflow-y-auto font-mono text-[11px] text-on-surface-variant">{submissionResult.sample_input}</pre>
                          </div>
                          <div>
                            <div className="font-sans text-[10px] font-bold text-emerald-400 uppercase tracking-wide">Expected Output:</div>
                            <pre className="mt-1 bg-background border border-outline-variant p-2 rounded max-h-[80px] overflow-y-auto font-mono text-[11px] text-emerald-400">{submissionResult.sample_expected}</pre>
                          </div>
                          <div>
                            <div className="font-sans text-[10px] font-bold text-rose-400 uppercase tracking-wide">Your Code Output:</div>
                            <pre className="mt-1 bg-background border border-outline-variant p-2 rounded max-h-[80px] overflow-y-auto font-mono text-[11px] text-rose-400">{submissionResult.sample_actual || '(no stdout)'}</pre>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {submissionResult.status === 'Accepted' && (
                    <div className="text-emerald-400/90 text-center py-2 flex items-center justify-center gap-2">
                      <Icon name="workspace_premium" className="w-5 h-5 text-emerald-400" />
                      <span>Superb! Your solution compiled and executed flawlessly across all 100 test cases.</span>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-on-surface-variant/50 italic h-full flex items-center justify-center">
                  No submission records. Ready to test against 100 test cases! Click "Submit".
                </div>
              )}
            </div>
          )}

        </div>
      )}
    </div>
  );
};

export default ConsolePane;
