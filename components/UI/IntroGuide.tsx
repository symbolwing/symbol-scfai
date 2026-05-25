import React from 'react';

interface IntroGuideProps {
  visible: boolean;
}

const IntroGuide: React.FC<IntroGuideProps> = ({ visible }) => {
  return (
    <div 
      className={`fixed inset-0 z-30 flex flex-col items-center justify-center pointer-events-none transition-opacity duration-300 ${visible ? 'opacity-100' : 'opacity-0'}`}
    >
      <style>{`
        /* 
           TOTAL DURATION: 5 Seconds
           STRICT TIMING:
           0s  - 1.5s (0% - 30%):   RAISE HAND (Inhale)
           1.5s - 2.5s (30% - 50%): HOLD (Connect)
           2.5s - 5.0s (50% - 100%): LOWER HAND (Exhale)
        */

        @keyframes introHandMove {
          0% { transform: translateY(60px); opacity: 0; }
          10% { opacity: 1; }
          30% { transform: translateY(-60px); } /* Reached Top */
          50% { transform: translateY(-60px); } /* Hold Top */
          100% { transform: translateY(60px); opacity: 0; } /* Reached Bottom */
        }

        /* Upward fill (Gathering) */
        @keyframes introTrackUp {
          0% { height: 0%; bottom: 0; opacity: 0; }
          10% { opacity: 1; }
          30% { height: 100%; bottom: 0; opacity: 1; } /* Full */
          50% { height: 100%; bottom: 0; opacity: 1; }
          51% { height: 100%; bottom: 0; opacity: 0; } /* Switch to down anim */
          100% { opacity: 0; }
        }

        /* Downward pressing flow (Releasing) */
        @keyframes introTrackDown {
            0%, 50% { height: 0%; top: 0; opacity: 0; }
            51% { height: 0%; top: 0; opacity: 1; background-color: rgba(255,255,255,0.9); }
            55% { background-color: rgba(255,255,255,0.5); }
            100% { height: 100%; top: 0; opacity: 0.2; }
        }

        /* Pulse for the Hold phase */
        @keyframes handPulse {
            0%, 30% { transform: scale(1); filter: drop-shadow(0 0 0px rgba(255,255,255,0)); }
            35% { transform: scale(1.1); filter: drop-shadow(0 0 10px rgba(255,255,255,0.5)); }
            45% { transform: scale(1.1); filter: drop-shadow(0 0 10px rgba(255,255,255,0.5)); }
            50% { transform: scale(1); filter: drop-shadow(0 0 0px rgba(255,255,255,0)); }
            100% { transform: scale(1); }
        }

        @keyframes introTreeSync {
          0% { transform: scale(0.8); opacity: 0.4; border-color: rgba(255,255,255,0.2); }
          30% { transform: scale(1.3); opacity: 1.0; border-color: rgba(255,255,255,0.8); } 
          50% { transform: scale(1.3); opacity: 0.8; }
          100% { transform: scale(0.8); opacity: 0.3; border-color: rgba(255,255,255,0.2); } 
        }

        @keyframes textInstruction {
            0% { opacity: 0; transform: translateY(5px); }
            5% { opacity: 1; transform: translateY(0); }
            28% { opacity: 1; }
            30% { opacity: 0; transform: translateY(-5px); }
            100% { opacity: 0; }
        }
        @keyframes textHold {
            0%, 30% { opacity: 0; }
            32% { opacity: 1; transform: scale(1); }
            40% { transform: scale(1.05); } /* Subtle emphasis */
            48% { opacity: 1; transform: scale(1); }
            50% { opacity: 0; }
            100% { opacity: 0; }
        }
        @keyframes textRelease {
            0%, 50% { opacity: 0; transform: translateY(-5px); }
            52% { opacity: 1; transform: translateY(0); }
            95% { opacity: 1; }
            100% { opacity: 0; transform: translateY(5px); }
        }

        .anim-hand-move { animation: introHandMove 5s ease-in-out forwards; }
        .anim-hand-pulse { animation: handPulse 5s ease-in-out forwards; }
        .anim-track-up { animation: introTrackUp 5s ease-in-out forwards; }
        .anim-track-down { animation: introTrackDown 5s ease-out forwards; }
        .anim-tree { animation: introTreeSync 5s ease-in-out forwards; }
      `}</style>

      {/* --- Central Visualization --- */}
      <div className="relative flex items-center justify-center w-80 h-80">
          
          {/* 1. The Tree/Breath Ring (Sync Target) */}
          <div className={`absolute inset-0 rounded-full border-2 border-dashed border-white/20 ${visible ? 'anim-tree' : ''}`} />
          <div className="absolute inset-0 rounded-full bg-blue-500/5 blur-3xl transform scale-50" />

          {/* 2. The Gesture Track */}
          <div className="absolute h-40 w-1 bg-white/10 rounded-full overflow-hidden">
               {/* Upward Fill (Inhale) */}
               <div className={`absolute w-full bg-white/90 bottom-0 ${visible ? 'anim-track-up' : ''}`} />
               {/* Downward Flow (Exhale) - Pushing down from top */}
               <div className={`absolute w-full bg-white/50 top-0 ${visible ? 'anim-track-down' : ''}`} />
          </div>

          {/* 3. The Hand Actor */}
          <div className={`absolute z-10 flex flex-col items-center ${visible ? 'anim-hand-move' : 'opacity-0'}`}>
              
              {/* Instructions (Left side) */}
              <div className="absolute -left-48 w-40 text-right flex items-center h-full top-0 bottom-0 my-auto">
                 {/* Inhale */}
                 <div className="absolute right-0 flex flex-col animate-[textInstruction_5s_linear_forwards] opacity-0">
                    <span className="text-2xl font-serif-display text-white tracking-widest drop-shadow-lg">抬手吸气</span>
                    <span className="text-[9px] uppercase tracking-[0.2em] text-white/60 font-light mt-1">Raise to Inhale</span>
                 </div>
                 
                 {/* Hold */}
                 <div className="absolute right-0 flex flex-col animate-[textHold_5s_linear_forwards] opacity-0">
                    <span className="text-2xl font-serif-display text-white tracking-widest drop-shadow-lg">保持</span>
                    <span className="text-[9px] uppercase tracking-[0.2em] text-white/60 font-light mt-1">Hold</span>
                 </div>

                 {/* Exhale */}
                 <div className="absolute right-0 flex flex-col animate-[textRelease_5s_linear_forwards] opacity-0">
                    <span className="text-2xl font-serif-display text-white tracking-widest drop-shadow-lg">放下呼气</span>
                    <span className="text-[9px] uppercase tracking-[0.2em] text-white/60 font-light mt-1">Lower to Exhale</span>
                 </div>
              </div>

              {/* Hand Icon Container */}
              <div className={`p-3 bg-black/40 backdrop-blur-md rounded-full border border-white/40 shadow-[0_0_20px_rgba(255,255,255,0.15)] ${visible ? 'anim-hand-pulse' : ''}`}>
                {/* Hand SVG */}
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-white">
                  <path d="M18 11V6a2 2 0 0 0-2-2v0a2 2 0 0 0-2 2v0"/>
                  <path d="M14 10V4a2 2 0 0 0-2-2v0a2 2 0 0 0-2 2v2"/>
                  <path d="M10 10.5V6a2 2 0 0 0-2-2v0a2 2 0 0 0-2 2v8"/>
                  <path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"/>
                </svg>
              </div>

              {/* Downward Direction Hint (Only visible during exhale) */}
              <div className="absolute top-full mt-2 animate-[textRelease_5s_linear_forwards] opacity-0">
                 <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-white/50 animate-bounce">
                    <path d="M12 5v14M5 12l7 7 7-7"/>
                 </svg>
              </div>

          </div>
      </div>
      
      {/* --- Contextual Explainer (Bottom) --- */}
      <div className="absolute bottom-24 flex flex-col items-center text-center space-y-4 px-8 max-w-md animate-[fadeIn_1s_ease-out_0.5s_forwards]">
          <div className="w-px h-8 bg-gradient-to-b from-transparent via-white/30 to-transparent" />
          
          <h3 className="text-xl font-serif-display text-white tracking-widest">
             配合深呼吸手势进行
          </h3>
          
          <p className="text-[10px] leading-relaxed text-white/50 font-light tracking-wide">
            捕捉手部上下移动，控制树木呼吸<br/>
            <span className="text-white/70">Move hand up to grow, down to release.</span>
          </p>
      </div>

    </div>
  );
};

export default IntroGuide;