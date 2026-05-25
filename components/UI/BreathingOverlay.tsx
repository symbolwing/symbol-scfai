import React from 'react';

interface BreathingOverlayProps {
  countdown: number;
  text: string;
  visible: boolean;
}

const BreathingOverlay: React.FC<BreathingOverlayProps> = ({ countdown, text, visible }) => {
  return (
    <div 
      className={`fixed top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-center pointer-events-none transition-opacity duration-500 z-20 mix-blend-screen ${visible ? 'opacity-100' : 'opacity-0'}`}
    >
      <div className="text-8xl font-thin tracking-tighter text-blue-50/90 drop-shadow-[0_0_15px_rgba(255,255,255,0.3)] animate-pulse">
        {countdown}
      </div>
      <div className="mt-4 text-sm uppercase tracking-[0.3em] text-white/50">
        {text}
      </div>
    </div>
  );
};

export default BreathingOverlay;