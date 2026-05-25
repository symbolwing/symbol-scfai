
import React, { useState, useEffect, useRef } from 'react';
import CanvasContainer from './components/CanvasContainer';
import ControlDock from './components/UI/ControlDock';
import SettingsPanel from './components/UI/SettingsPanel';
import TitleScreen from './components/UI/TitleScreen';
import GuideOverlay from './components/UI/GuideOverlay';
import CompletionScreen from './components/UI/CompletionScreen';
import IntroGuide from './components/UI/IntroGuide';
import FullscreenToggle from './components/UI/FullscreenToggle'; // Added import
import { visionService } from './services/visionService';
import { audioService } from './services/audioService';
import { serialService } from './services/serialService';
import { VisualSettings, AppState, BreathingPhase } from './types';

type FlowState = 'TITLE' | 'GUIDE' | 'READY' | 'ACTIVE' | 'COMPLETED';

const TOTAL_CYCLES = 5;

const App: React.FC = () => {
  const [flowState, setFlowState] = useState<FlowState>('TITLE');
  const [isCameraReady, setIsCameraReady] = useState(false);
  const [isSerialConnected, setIsSerialConnected] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [phase, setPhase] = useState<BreathingPhase>('idle');
  const [timer, setTimer] = useState(0);
  const [currentCycle, setCurrentCycle] = useState(0);

  const [visualSettings, setVisualSettings] = useState<VisualSettings>({
    aberration: 0.3,
    turbulence: 0.5,
    palette: 'ethereal',
    particleSize: 2.0,
    particleCount: 300000,
    treeScale: 1.0,
    waterLevel: -10,
    cameraDistance: 62,
    particleSpread: 1.0,
    uiScale: 0.6,
    videoZoom: 1.0
  });

  const intervalRef = useRef<number | null>(null);

  // --- 传感器交互：核心闭环逻辑 ---
  useEffect(() => {
    const unsubscribe = serialService.subscribe((data) => {
      if (data === "1") {
        console.log("Hardware Pulse Received at:", flowState);
        
        if (flowState === 'TITLE') {
          handleTitleClick();
        } 
        else if (flowState === 'READY') {
          handleConnect(); 
        } 
        else if (flowState === 'COMPLETED') {
          handleReturnToIdle();
        }
      }
    });
    return () => unsubscribe();
  }, [flowState, isCameraReady, isSerialConnected]);

  const handleTitleClick = async () => {
      await audioService.init();
      audioService.playStartChime(); 
      
      try {
        if (!isCameraReady) {
          await visionService.start();
          setIsCameraReady(true);
        }
      } catch (e) {
        console.warn("Camera init failed during Title click", e);
      }

      if (!isSerialConnected) {
        const success = await serialService.connect();
        setIsSerialConnected(success);
      }
      
      setFlowState('GUIDE');
  };

  useEffect(() => {
      let guideTimer: number;
      if (flowState === 'GUIDE') {
          guideTimer = window.setTimeout(() => {
              setFlowState('READY');
          }, 5500);
      }
      return () => {
          if (guideTimer) clearTimeout(guideTimer);
      };
  }, [flowState]);

  const startSession = async () => {
      setFlowState('ACTIVE');
      setCurrentCycle(1);
      await audioService.resume();
      audioService.startAmbience();
      startPhase('inhale'); 
  };

  const startPhase = (newPhase: BreathingPhase) => {
      setPhase(newPhase);
      let duration = 0;
      if (newPhase === 'inhale') duration = 4;
      else if (newPhase === 'hold') duration = 7;
      else if (newPhase === 'exhale') duration = 8;
      
      setTimer(duration);
      if (newPhase === 'inhale') audioService.breatheIn(duration);
      else if (newPhase === 'hold') audioService.hold();
      else if (newPhase === 'exhale') audioService.breatheOut(duration);
  };

  useEffect(() => {
    if (flowState !== 'ACTIVE' || isPaused) {
        if (intervalRef.current) clearInterval(intervalRef.current);
        return;
    }
    intervalRef.current = window.setInterval(() => {
        setTimer((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => {
        if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [flowState, isPaused]);

  useEffect(() => {
      if (flowState === 'ACTIVE' && timer <= 0 && !isPaused) {
          handlePhaseTransition();
      }
  }, [timer, flowState, isPaused]);

  const handlePhaseTransition = () => {
      if (phase === 'inhale') startPhase('hold');
      else if (phase === 'hold') startPhase('exhale');
      else if (phase === 'exhale') {
          if (currentCycle >= TOTAL_CYCLES) {
              completeSession();
          } else {
              setCurrentCycle(c => c + 1);
              startPhase('inhale');
          }
      }
  };

  const completeSession = () => {
      setPhase('idle');
      audioService.stop(); 
      setFlowState('COMPLETED');
  };

  const handleReturnToIdle = () => {
      setFlowState('TITLE');
      setPhase('idle');
      setCurrentCycle(0);
      setTimer(0);
  };

  const handleConnect = async () => {
      if (isCameraReady) {
          startSession();
      } else {
          try {
            await visionService.start();
            setIsCameraReady(true);
            startSession();
          } catch (e) {
            console.error("Delayed camera start failed", e);
          }
      }
  };

  const handleDisconnect = async () => {
      visionService.stop();
      await serialService.disconnect();
      setIsSerialConnected(false);
      setIsCameraReady(false);
      setIsPaused(false);
      setFlowState('TITLE');
  };

  const toggleSerial = async () => {
      if (isSerialConnected) {
          await serialService.disconnect();
          setIsSerialConnected(false);
      } else {
          const success = await serialService.connect();
          setIsSerialConnected(success);
      }
  };

  const handleTogglePause = () => {
    const newState = !isPaused;
    setIsPaused(newState);
    visionService.setPaused(newState);
    if (newState) audioService.suspend();
    else audioService.resume();
  };

  const isCanvasStarted = flowState !== 'TITLE';
  const showTitle = flowState === 'TITLE';
  const showGuide = flowState === 'GUIDE';
  const showDock = flowState === 'READY' || flowState === 'ACTIVE' || flowState === 'COMPLETED';

  return (
    <div className="relative w-full h-screen bg-black overflow-hidden text-white no-select">
      <CanvasContainer 
        phase={phase} 
        settings={visualSettings} 
        hasStarted={isCanvasStarted}
        isPaused={isPaused}
      />

      <div className="fixed top-6 left-6 z-50 flex items-center gap-3">
          <button 
            onClick={toggleSerial}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-full border backdrop-blur-md transition-all ${isSerialConnected ? 'bg-green-500/10 border-green-500/50 text-green-400' : 'bg-white/5 border-white/10 text-white/40 hover:bg-white/10'}`}
          >
              <div className={`w-1.5 h-1.5 rounded-full ${isSerialConnected ? 'bg-green-400 animate-pulse' : 'bg-white/20'}`} />
              <span className="text-[10px] uppercase tracking-widest font-medium">
                  {isSerialConnected ? 'Hardware Linked' : 'Link Hardware'}
              </span>
          </button>
      </div>

      <FullscreenToggle /> {/* New persistent Fullscreen UI */}

      <TitleScreen 
        onStart={handleTitleClick}
        visible={showTitle}
      />

      <IntroGuide visible={showGuide} />

      <GuideOverlay 
        phase={phase}
        countdown={timer}
        visible={flowState === 'ACTIVE'}
        cycleInfo={`Cycle ${currentCycle} / ${TOTAL_CYCLES}`}
      />

      <CompletionScreen 
        onIdle={handleReturnToIdle}
        visible={flowState === 'COMPLETED'}
      />

      <ControlDock 
        isCameraReady={isCameraReady}
        isSessionActive={flowState === 'ACTIVE'}
        onConnect={handleConnect}
        onDisconnect={handleDisconnect}
        visible={showDock} 
        isPaused={isPaused}
        onTogglePause={handleTogglePause}
        scale={visualSettings.uiScale}
        zoom={visualSettings.videoZoom}
      />

      <SettingsPanel 
        settings={visualSettings} 
        onChange={setVisualSettings} 
      />
    </div>
  );
};

export default App;
