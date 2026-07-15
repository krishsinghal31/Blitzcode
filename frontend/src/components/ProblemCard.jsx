import React from 'react';
import { Link } from 'react-router-dom';
import Icon from './Icon';

const ProblemCard = ({ problem }) => {
  const getDifficultyStyles = (diff) => {
    switch (diff) {
      case 'Easy':
        return 'bg-emerald-950/40 text-emerald-400 border-emerald-800/40';
      case 'Medium':
        return 'bg-amber-950/40 text-amber-400 border-amber-800/40';
      case 'Hard':
        return 'bg-rose-950/40 text-rose-400 border-rose-800/40';
      default:
        return 'bg-slate-900 text-slate-400 border-slate-700';
    }
  };

  return (
    <div className="glass-panel hover:bg-surface-container/40 border border-outline-variant p-6 rounded-lg flex flex-col md:flex-row md:items-center justify-between gap-4 premium-transition hover:border-primary/30">
      <div className="flex items-start gap-4">
        {/* Solved Status Indicator Icon */}
        <div className="mt-1 flex items-center justify-center w-6 h-6 rounded-full bg-slate-900/80 border border-outline-variant">
          {problem.solved_count > 0 ? (
            <Icon name="check" className="text-emerald-400 w-4 h-4 font-bold" />
          ) : (
            <span className="w-1.5 h-1.5 rounded-full bg-slate-700"></span>
          )}
        </div>

        <div className="space-y-1">
          <div className="flex items-center gap-2.5 flex-wrap">
            <Link 
              to={`/problem/${problem.id}`}
              className="text-lg font-bold hover:text-primary transition-colors flex items-center gap-2"
            >
              <span className="text-on-surface-variant font-mono">#{problem.id}</span>
              <span>{problem.title}</span>
            </Link>
            
            {/* CP Tags */}
            {problem.tags && (
              <div className="flex flex-wrap gap-1.5">
                {problem.tags.split(',').map((tag, idx) => (
                  <span 
                    key={idx} 
                    className="px-2 py-0.5 text-[9px] font-black uppercase tracking-wider bg-slate-900 border border-outline-variant/60 text-slate-400 rounded-md select-none"
                  >
                    {tag.trim()}
                  </span>
                ))}
              </div>
            )}
          </div>
          
          <div className="flex items-center gap-3 text-xs text-on-surface-variant">
            <span>Solved: <strong className="text-on-surface font-mono">{problem.solved_count}</strong> devs</span>
            <span>•</span>
            <span>Success Rate: <strong className="text-on-surface font-mono">{problem.success_rate}</strong></span>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-4 self-end md:self-auto">
        <span className={`px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-widest border rounded font-mono ${getDifficultyStyles(problem.difficulty)}`}>
          {problem.difficulty}
        </span>
        
        <Link 
          to={`/problem/${problem.id}`}
          className="h-10 px-5 flex items-center justify-center bg-primary hover:bg-indigo-700 text-white font-extrabold text-xs rounded premium-transition hover:scale-[1.02]"
        >
          PRACTICE
        </Link>
      </div>
    </div>
  );
};

export default ProblemCard;

