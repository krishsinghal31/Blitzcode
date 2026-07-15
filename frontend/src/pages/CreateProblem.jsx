import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';
import Icon from '../components/Icon';

const CreateProblem = () => {
  const navigate = useNavigate();

  // Form states
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [difficulty, setDifficulty] = useState('Easy');
  const [solutionCode, setSolutionCode] = useState('');
  const [solutionLanguage, setSolutionLanguage] = useState('python');
  const [timeLimit, setTimeLimit] = useState(2.0);
  const [memoryLimit, setMemoryLimit] = useState(256.0);
  const [tags, setTags] = useState('');
  
  // Sample test cases states
  const [samples, setSamples] = useState([
    { input: '', expected_output: '' }
  ]);

  // Submission & API status states
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  // Handle sample case operations
  const handleSampleChange = (index, field, value) => {
    const updated = [...samples];
    updated[index][field] = value;
    setSamples(updated);
  };

  const addSampleCase = () => {
    setSamples([...samples, { input: '', expected_output: '' }]);
  };

  const removeSampleCase = (index) => {
    if (samples.length > 1) {
      setSamples(samples.filter((_, idx) => idx !== index));
    }
  };

  // Submit new problem payload to backend
  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setIsSubmitting(true);
    setStatusMessage('Initiating administrative submission protocol...');

    // Basic Validation
    if (!title.trim() || !description.trim() || !solutionCode.trim()) {
      setErrorMessage('Please fill in the required fields: Title, Description, and Reference Solution.');
      setIsSubmitting(false);
      return;
    }

    // Clean samples list (exclude empty inputs)
    const validSamples = samples.filter(s => s.input.trim() || s.expected_output.trim());

    try {
      setStatusMessage('Sending problem context payload to server...');
      
      const payload = {
        title: title.trim(),
        description: description.trim(),
        difficulty,
        actual_solution: solutionCode,
        actual_solution_language: solutionLanguage,
        time_limit: parseFloat(timeLimit) || 2.0,
        memory_limit: parseFloat(memoryLimit) || 256.0,
        tags: tags.trim(),
        samples: validSamples
      };

      setStatusMessage('Deploying Gemini LLM to synthesize 100 edge cases... (This may take up to 25s)');
      
      const response = await axios.post('/problems', payload);
      
      setStatusMessage('Test cases compiled! Syncing Redis indices...');
      
      setTimeout(() => {
        setIsSubmitting(false);
        navigate(`/problem/${response.data.problemId}`);
      }, 1500);

    } catch (err) {
      console.error('[ADMIN PORTAL ERROR] Problem ingestion failed:', err);
      setErrorMessage(err.response?.data?.error || err.message || 'An error occurred during problem ingestion.');
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-background text-on-surface overflow-hidden h-screen">
      <Navbar />

      <div className="flex-1 flex overflow-hidden h-[calc(100vh-64px)]">
        <Sidebar />

        <main className="flex-1 overflow-y-auto p-8 max-w-4xl mx-auto w-full space-y-8 scroll-smooth pb-16">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-primary/30 bg-primary/5 text-xs text-primary font-mono font-bold tracking-wider uppercase select-none">
              <Icon name="admin_panel_settings" className="w-3.5 h-3.5" />
              <span>ADMINISTRATIVE PORTAL</span>
            </div>
            <h1 className="text-3xl font-extrabold tracking-tighter text-on-surface">
              Ingest Algorithmic Problem
            </h1>
            <p className="text-xs text-on-surface-variant leading-relaxed">
              Define problem specifications and a golden reference solution. The backend dynamically invokes LLM models to generate and verify 100 edge-case test runs.
            </p>
          </div>

          {errorMessage && (
            <div className="bg-rose-950/30 border border-rose-900/40 text-rose-400 p-4 rounded-xl text-xs flex items-start gap-2.5 animate-fade-in">
              <Icon name="error" className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {isSubmitting ? (
            <div className="glass-panel border border-outline-variant p-8 rounded-2xl flex flex-col items-center justify-center py-20 space-y-4">
              <Icon name="sync" className="spinner-animate text-primary w-10 h-10" />
              <p className="font-mono text-xs tracking-wider text-on-surface text-center uppercase font-bold">
                {statusMessage}
              </p>
              <p className="text-[10px] text-on-surface-variant text-center max-w-sm">
                The sandbox executes and captures stdout inputs to build a deterministic evaluation model. Do not refresh or exit.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              
              {/* Basic Details Card */}
              <div className="glass-panel border border-outline-variant p-6 rounded-2xl space-y-4">
                <h3 className="text-sm font-bold text-on-surface font-sans uppercase tracking-wider border-b border-outline-variant/30 pb-2">
                  1. General Specifications
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider">
                      Problem Title *
                    </label>
                    <input
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="e.g. Valid Anagram"
                      className="bg-surface border border-outline-variant px-4 py-3 rounded text-sm text-on-surface focus:outline-none focus:border-primary glow-indigo"
                      required
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider">
                      Difficulty Level
                    </label>
                    <select
                      value={difficulty}
                      onChange={(e) => setDifficulty(e.target.value)}
                      className="bg-surface border border-outline-variant px-4 py-3 rounded text-sm text-on-surface focus:outline-none focus:border-primary"
                    >
                      <option value="Easy">Easy</option>
                      <option value="Medium">Medium</option>
                      <option value="Hard">Hard</option>
                    </select>
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider">
                    Description / Markdown Body *
                  </label>
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Enter full description, input format, output format, and instructions in Markdown..."
                    rows={8}
                    className="bg-surface border border-outline-variant p-4 rounded text-sm text-on-surface focus:outline-none focus:border-primary glow-indigo font-sans resize-y"
                    required
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider">
                      Time Limit (Seconds)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      value={timeLimit}
                      onChange={(e) => setTimeLimit(e.target.value)}
                      className="bg-surface border border-outline-variant px-4 py-3 rounded text-sm text-on-surface focus:outline-none focus:border-primary glow-indigo"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider">
                      Memory Limit (MB)
                    </label>
                    <input
                      type="number"
                      value={memoryLimit}
                      onChange={(e) => setMemoryLimit(e.target.value)}
                      className="bg-surface border border-outline-variant px-4 py-3 rounded text-sm text-on-surface focus:outline-none focus:border-primary glow-indigo"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider">
                      Topic Tags (comma separated)
                    </label>
                    <input
                      type="text"
                      value={tags}
                      onChange={(e) => setTags(e.target.value)}
                      placeholder="e.g. Array, Hash Table"
                      className="bg-surface border border-outline-variant px-4 py-3 rounded text-sm text-on-surface focus:outline-none focus:border-primary glow-indigo"
                    />
                  </div>
                </div>
              </div>

              {/* Reference Solution Card */}
              <div className="glass-panel border border-outline-variant p-6 rounded-2xl space-y-4">
                <h3 className="text-sm font-bold text-on-surface font-sans uppercase tracking-wider border-b border-outline-variant/30 pb-2">
                  2. Golden Reference Solution
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider">
                      Solution Language
                    </label>
                    <select
                      value={solutionLanguage}
                      onChange={(e) => setSolutionLanguage(e.target.value)}
                      className="bg-surface border border-outline-variant px-4 py-3 rounded text-sm text-on-surface focus:outline-none focus:border-primary"
                    >
                      <option value="python">Python 3</option>
                      <option value="cpp">C++ (GCC)</option>
                      <option value="java">Java</option>
                      <option value="javascript">JavaScript (Node)</option>
                    </select>
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider">
                    Source Code Solution (Actual Solution) *
                  </label>
                  <textarea
                    value={solutionCode}
                    onChange={(e) => setSolutionCode(e.target.value)}
                    placeholder={
                      solutionLanguage === 'python' 
                        ? "def solve():\n    # read input and print answer\n    pass" 
                        : "#include <iostream>\nusing namespace std;\nint main() {\n    // read input and print answer\n    return 0;\n}"
                    }
                    rows={12}
                    className="bg-surface border border-outline-variant p-4 rounded text-xs text-on-surface focus:outline-none focus:border-primary glow-indigo font-mono resize-y"
                    required
                  />
                </div>
              </div>

              {/* Sample Test Cases Card */}
              <div className="glass-panel border border-outline-variant p-6 rounded-2xl space-y-4">
                <div className="flex items-center justify-between border-b border-outline-variant/30 pb-2">
                  <h3 className="text-sm font-bold text-on-surface font-sans uppercase tracking-wider">
                    3. Sample Test Cases (Optional)
                  </h3>
                  <button
                    type="button"
                    onClick={addSampleCase}
                    className="px-3 py-1 bg-primary/10 hover:bg-primary/20 text-primary border border-primary/20 hover:border-primary text-[10px] font-extrabold tracking-wider rounded premium-transition flex items-center gap-1.5"
                  >
                    <Icon name="add" className="w-3.5 h-3.5" />
                    ADD CASE
                  </button>
                </div>

                <div className="space-y-4">
                  {samples.map((sample, idx) => (
                    <div key={idx} className="flex flex-col md:flex-row items-start gap-4 p-4 bg-background border border-outline-variant/50 rounded-xl relative group">
                      <div className="flex-1 flex flex-col gap-1.5 w-full">
                        <label className="text-[9px] font-bold text-secondary uppercase tracking-widest font-mono">
                          Sample Input #{idx + 1}
                        </label>
                        <textarea
                          rows={2}
                          value={sample.input}
                          onChange={(e) => handleSampleChange(idx, 'input', e.target.value)}
                          placeholder="Standard Input..."
                          className="bg-surface border border-outline-variant px-3 py-2 rounded text-xs text-on-surface focus:outline-none glow-indigo font-mono resize-none"
                        />
                      </div>

                      <div className="flex-1 flex flex-col gap-1.5 w-full">
                        <label className="text-[9px] font-bold text-emerald-400 uppercase tracking-widest font-mono">
                          Expected Output #{idx + 1}
                        </label>
                        <textarea
                          rows={2}
                          value={sample.expected_output}
                          onChange={(e) => handleSampleChange(idx, 'expected_output', e.target.value)}
                          placeholder="Expected Output..."
                          className="bg-surface border border-outline-variant px-3 py-2 rounded text-xs text-on-surface focus:outline-none glow-indigo font-mono resize-none"
                        />
                      </div>

                      {samples.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeSampleCase(idx)}
                          className="absolute md:relative top-2 right-2 md:top-auto md:right-auto self-end md:self-center p-2 text-rose-500 hover:text-rose-400 hover:bg-rose-950/20 border border-transparent hover:border-rose-900/30 rounded premium-transition"
                          title="Delete test case"
                        >
                          <Icon name="delete" className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Submission Button */}
              <div className="flex justify-end gap-4 pt-2">
                <button
                  type="button"
                  onClick={() => navigate('/problems')}
                  className="px-6 h-12 border border-outline text-on-surface hover:bg-surface-container font-extrabold text-xs tracking-wider rounded premium-transition"
                >
                  CANCEL
                </button>
                <button
                  type="submit"
                  className="px-8 h-12 bg-primary hover:bg-indigo-700 text-white font-extrabold text-xs tracking-wider rounded shadow-lg shadow-primary/10 hover:shadow-primary/20 active:scale-95 premium-transition flex items-center gap-2"
                >
                  <Icon name="publish" className="w-4 h-4" />
                  COMPILE AND REGISTER PROBLEM
                </button>
              </div>

            </form>
          )}

        </main>
      </div>
    </div>
  );
};

export default CreateProblem;
