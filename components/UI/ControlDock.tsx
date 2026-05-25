
import React, { useEffect, useRef } from 'react';
import { visionService } from '../../services/visionService';

interface ControlDockProps {
  isCameraReady: boolean;
  isSessionActive: boolean;
  onConnect: () => void;
  onDisconnect: () => void;
  visible: boolean;
  isPaused?: boolean;
  onTogglePause?: () => void;
  scale?: number;
  zoom?: number;
}

const ControlDock: React.FC<ControlDockProps> = ({ 
  isCameraReady,
  isSessionActive,
  onConnect, 
  visible, 
  isPaused = false, 
  onTogglePause,
  scale = 1.0,
  zoom = 1.0
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // 核心修复：增加一个专门的函数来挂载视频流
  useEffect(() => {
    const mountStream = () => {
      if (isCameraReady && videoRef.current) {
        const stream = visionService.getStream();
        if (stream && videoRef.current.srcObject !== stream) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(err => console.warn("Video play failed:", err));
        }
      }
      if (isCameraReady && canvasRef.current) {
        visionService.setDebugCanvas(canvasRef.current);
      }
    };

    // 只要可见性或准备状态变化，就尝试挂载
    if (visible) {
      mountStream();
    }
  }, [isCameraReady, visible, isPaused]); // 增加依赖项

  if (!visible) return null;

  return (
    <div className={`fixed inset-x-0 bottom-0 z-30 transition-all duration-1000 ${visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}>
        
        {/* 中央提示文本：仅在准备阶段显示 */}
        {!isSessionActive && (
          <div className="absolute bottom-24 left-1/2 -translate-x-1/2 flex flex-col items-center animate-pulse pointer-events-none">
            <div className="text-[10px] tracking-[0.5em] text-white/40 uppercase mb-2">
              Ready to Breathe
            </div>
            <div className="text-xs tracking-[0.2em] text-white/80 font-light">
              Touch Sensor to Start
            </div>
          </div>
        )}

        {/* 预览窗口：左下角 */}
        <div className="fixed bottom-6 left-6 flex items-end gap-4 pointer-events-none">
            <div className={`relative group pointer-events-auto transition-transform duration-500 origin-bottom-left`} style={{ transform: `scale(${scale})` }}>
                <div 
                    className={`
                        relative bg-black/50 rounded-xl overflow-hidden border border-white/20 backdrop-blur-sm shadow-2xl 
                        transition-all duration-500 ease-in-out
                        ${isPaused ? 'w-24 h-18 opacity-50' : 'w-48 h-36 opacity-100'}
                    `}
                >
                    <video 
                        ref={videoRef} 
                        className="w-full h-full object-cover"
                        style={{ transform: `scaleX(-1) scale(${zoom})` }}
                        muted 
                        playsInline 
                        autoPlay
                    />
                    <canvas 
                        ref={canvasRef}
                        width={64}
                        height={48}
                        className="absolute top-0 left-0 w-full h-full object-cover pointer-events-none opacity-40"
                        style={{ transform: `scaleX(-1) scale(${zoom})` }}
                    />
                </div>
                {/* 状态指示灯 */}
                <div className={`absolute -top-1 -right-1 w-3 h-3 rounded-full border-2 border-black transition-colors ${isPaused ? 'bg-yellow-500' : 'bg-green-500 animate-pulse'}`} />
            </div>

            {/* 控制按钮：仅在练习中显示 */}
            {isSessionActive && onTogglePause && (
                <button 
                    onClick={onTogglePause}
                    className="h-10 w-10 flex items-center justify-center rounded-full border border-white/10 bg-white/5 hover:bg-white/10 text-white/70 transition-colors pointer-events-auto"
                >
                    {isPaused ? (
                        <svg width="16" height="16" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
                    ) : (
                        <svg width="16" height="16" fill="currentColor" viewBox="0 0 24 24"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/></svg>
                    )}
                </button>
            )}
        </div>
    </div>
  );
};

export default ControlDock;
