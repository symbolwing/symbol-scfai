import React from 'react';
import { BreathingPhase } from '../../types';

interface GuideOverlayProps {
  phase: BreathingPhase;
  countdown: number;
  visible: boolean;
  cycleInfo: string;
}

const GuideOverlay: React.FC<GuideOverlayProps> = ({ phase, countdown, visible, cycleInfo }) => {
  
  const getPhaseText = (p: BreathingPhase) => {
    switch (p) {
        case 'warmup': return '准备';
        case 'inhale': return '吸气';
        case 'hold': return '屏息';
        case 'exhale': return '呼气';
        default: return '';
    }
  };

  return (
    <div className={`fixed bottom-0 left-0 w-full z-20 flex flex-col items-center justify-end pb-12 md:pb-24 pointer-events-none transition-opacity duration-500 ${visible ? 'opacity-100' : 'opacity-0'}`}>
        
        {/* Cycle Counter - Hidden during warmup */}
        <div className={`text-xs text-white/30 uppercase tracking-[0.2em] mb-8 font-light transition-opacity duration-500 ${phase === 'warmup' ? 'opacity-0' : 'opacity-100'}`}>
            {cycleInfo}
        </div>

        {/* Main Instruction */}
        <div className="flex flex-col items-center gap-2">
            <span className="text-white/80 text-lg tracking-[0.4em] font-light pl-2">
                {getPhaseText(phase)}
            </span>
            
            {/* Countdown Number - Only show AFTER warmup (removes the "mysterious 4") */}
            {phase !== 'warmup' && (
              <div key={countdown} className="text-6xl md:text-7xl font-thin text-white font-serif-display tabular-nums animate-[pulse_1s_ease-in-out]">
                  {countdown}
              </div>
            )}
            
            {/* Visual spacer for warmup to prevent jump */}
            {phase === 'warmup' && (
               <div className="h-16 md:h-20 flex items-center justify-center opacity-50">
                  <div className="w-1.5 h-1.5 bg-white rounded-full animate-ping" />
               </div>
            )}
        </div>
    </div>
  );
};

export default GuideOverlay;