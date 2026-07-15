import React from 'react';
import BlitzCodeLogo from './BlitzCodeLogo';
import Icon from './Icon';

const LoadingScreen = ({
  message = 'Loading...',
  subtitle,
  variant = 'fullscreen',
  className = ''
}) => {
  const content = (
    <div className="flex flex-col items-center">
      <div className="relative flex items-center justify-center mb-6">
        {/* Outer premium spinning gradient ring */}
        <div className="absolute w-20 h-20 rounded-full border-2 border-transparent border-t-primary border-b-secondary animate-spin"></div>
        {/* Central Logo */}
        <BlitzCodeLogo showText={false} className="h-10 w-10 relative z-10" />
      </div>
      <p className="font-mono text-xs tracking-widest text-on-surface font-bold uppercase mt-2">{message}</p>
      {subtitle && (
        <p className="font-mono text-[10px] tracking-wider text-on-surface-variant mt-2 max-w-xs text-center leading-relaxed opacity-80">
          {subtitle}
        </p>
      )}
    </div>
  );

  if (variant === 'overlay') {
    return (
      <div className={`fixed inset-0 bg-background/90 backdrop-blur-md z-50 flex flex-col items-center justify-center animate-fade-in ${className}`}>
        {content}
      </div>
    );
  }

  if (variant === 'inline') {
    return (
      <div className={`flex flex-col items-center justify-center py-10 text-on-surface-variant ${className}`}>
        <div className="w-8 h-8 rounded-full border-2 border-surface-light border-t-primary animate-spin mb-3"></div>
        <p className="font-mono text-[10px] tracking-widest uppercase">{message}</p>
        {subtitle && <p className="text-[10px] text-on-surface-variant/70 mt-1">{subtitle}</p>}
      </div>
    );
  }

  return (
    <div className={`flex flex-col items-center justify-center min-h-screen bg-background text-on-surface ${className}`}>
      {content}
    </div>
  );
};

export default LoadingScreen;
