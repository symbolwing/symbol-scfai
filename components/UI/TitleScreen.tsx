
import React from 'react';

interface TitleScreenProps {
  onStart: () => void;
  visible: boolean;
}

const TitleScreen: React.FC<TitleScreenProps> = ({ onStart, visible }) => {
  return (
    <div 
      onClick={onStart}
      className={`fixed inset-0 z-40 flex flex-col items-center justify-center cursor-pointer transition-all duration-1000 bg-black/40 backdrop-blur-sm ${visible ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}
    >
      <div className="flex flex-col items-center w-full max-w-5xl px-8 select-none">
        
        {/* Main Title Group */}
        <div className="relative flex flex-col items-center md:items-start w-full transition-transform duration-1000 hover:scale-[1.02] mb-8 md:mb-12">
            
            <h1 className="font-serif-display italic font-light text-5xl sm:text-6xl md:text-7xl lg:text-8xl text-white leading-none tracking-[0.1em] drop-shadow-[0_0_35px_rgba(255,255,255,0.3)] text-center md:text-left opacity-95 mix-blend-overlay">
              Symbiosis
            </h1>
            
            <div className="flex justify-center md:justify-end w-full mt-4 md:-mt-6 lg:-mt-8 md:pr-12 lg:pr-32">
                <span className="font-serif-display italic font-light text-2xl sm:text-3xl md:text-4xl lg:text-5xl text-white/70 tracking-[0.15em] drop-shadow-[0_0_20px_rgba(255,255,255,0.15)]">
                  with trees
                </span>
            </div>
        </div>

        <div className="w-24 md:w-32 h-px bg-gradient-to-r from-transparent via-white/30 to-transparent my-8" />

        <p className="text-xs tracking-[1.0em] md:tracking-[1.4em] text-white/50 font-light uppercase pl-2 hover:text-white/80 transition-colors duration-500">
          与树共生
        </p>
        
        {/* Tech Hint */}
        <div className="mt-8 flex flex-col items-center gap-3 opacity-60">
             <div className="flex items-center gap-2">
                 <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" className="text-white/50">
                     <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/>
                     <circle cx="12" cy="13" r="4"/>
                 </svg>
                 <span className="text-[9px] uppercase tracking-widest text-white/40">Camera Required</span>
             </div>
        </div>
        
        {/* Interaction Prompt */}
        <div className="absolute bottom-16 md:bottom-20 flex flex-col items-center gap-2 opacity-0 animate-[fadeIn_3s_ease-out_1.5s_forwards]">
            <div className="text-[9px] md:text-[10px] tracking-[0.4em] uppercase text-white/60 font-light">
                Click Screen or Touch Sensor
            </div>
            <div className="text-[8px] tracking-[0.6em] text-white/20 uppercase">
                点击屏幕或触摸传感器
            </div>
        </div>
      </div>
    </div>
  );
};

export default TitleScreen;
