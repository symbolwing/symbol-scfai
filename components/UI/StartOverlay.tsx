import React from 'react';

interface StartOverlayProps {
  onStart: () => void;
  visible: boolean;
}

const StartOverlay: React.FC<StartOverlayProps> = ({ onStart, visible }) => {
  return (
    <div 
      className={`fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-40 transition-all duration-500 ${visible ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none scale-90'}`}
    >
      <button 
        onClick={onStart}
        className="group relative flex flex-col items-center justify-center w-48 h-48 rounded-full"
      >
        <div className="absolute inset-0 rounded-full border border-white/20 animate-[spin_10s_linear_infinite]" />
        <div className="absolute inset-0 rounded-full border border-white/10 scale-90" />
        
        {/* Breathing glow effect */}
        <div className="absolute w-full h-full bg-blue-400/10 rounded-full blur-2xl animate-pulse" />
        
        <div className="z-10 flex flex-col items-center gap-3">
            <div className="w-8 h-8 rounded-full border border-white/80 flex items-center justify-center">
                <div className="w-1 h-1 bg-white rounded-full" />
            </div>
            <span className="text-xs tracking-[0.3em] uppercase text-white/80 font-light group-hover:text-white transition-colors">
                Start
            </span>
        </div>
      </button>
    </div>
  );
};

export default StartOverlay;