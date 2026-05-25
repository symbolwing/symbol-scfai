import React, { useEffect } from 'react';

interface CompletionScreenProps {
  onIdle: () => void;
  visible: boolean;
}

const CompletionScreen: React.FC<CompletionScreenProps> = ({ onIdle, visible }) => {
  
  useEffect(() => {
    let timer: number;
    if (visible) {
        // Automatically transition to idle after 3 seconds
        timer = window.setTimeout(() => {
            onIdle();
        }, 3000);
    }
    return () => clearTimeout(timer);
  }, [visible, onIdle]);

  return (
    <div className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-black transition-opacity duration-1000 ${visible ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}>
        
        {/* Subtle background pulse */}
        <div className="absolute inset-0 bg-gradient-to-b from-blue-900/10 to-transparent animate-pulse opacity-50" />

        <div className="relative z-10 flex flex-col items-center gap-6 transform transition-transform duration-1000 scale-100">
            <h2 className="text-4xl md:text-6xl font-light tracking-[0.5em] text-white font-serif-display drop-shadow-[0_0_25px_rgba(255,255,255,0.4)] opacity-90 text-center pl-4">
                完成共生
            </h2>

            <div className="w-16 h-px bg-white/30" />

            <span className="text-xs uppercase tracking-[0.4em] text-white/40 font-light animate-[fadeIn_1s_ease-out_0.5s_forwards]">
                Symbiosis Completed
            </span>
        </div>
    </div>
  );
};

export default CompletionScreen;