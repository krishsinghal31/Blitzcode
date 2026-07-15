import React from 'react';

const BlitzCodeLogo = ({ className = "h-8 w-auto", showText = true, textClassName = "" }) => {
  return (
    <div className={`flex items-center gap-2 select-none ${className}`}>
      {/* Custom Premium SVG Logo Symbol */}
      <svg
        viewBox="0 0 100 100"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="h-full w-auto aspect-square shrink-0"
      >
        <defs>
          <linearGradient id="blitzcode-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#a855f7" /> {/* Purple */}
            <stop offset="50%" stopColor="#6366f1" /> {/* Indigo */}
            <stop offset="100%" stopColor="#06b6d4" /> {/* Cyan */}
          </linearGradient>
        </defs>

        {/* Left Angled Bracket < */}
        <path
          d="M 28 25 L 12 50 L 28 75"
          stroke="url(#blitzcode-gradient)"
          strokeWidth="9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Right Angled Bracket > */}
        <path
          d="M 72 25 L 88 50 L 72 75"
          stroke="url(#blitzcode-gradient)"
          strokeWidth="9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Central Premium Lightning Bolt */}
        <path
          d="M 57 15 L 36 53 L 49 53 L 42 85 L 64 47 L 51 47 Z"
          fill="url(#blitzcode-gradient)"
          stroke="url(#blitzcode-gradient)"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      </svg>

      {/* Brand Text */}
      {showText && (
        <span className={`font-extrabold tracking-tighter text-xl font-sans text-on-surface flex items-center ${textClassName}`}>
          blitz
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-secondary">
            code
          </span>
        </span>
      )}
    </div>
  );
};

export default BlitzCodeLogo;
