import React, { useState } from 'react';
import { VisualSettings, PALETTES, PaletteKey } from '../../types';

interface SettingsPanelProps {
  settings: VisualSettings;
  onChange: (newSettings: VisualSettings) => void;
}

const SettingsPanel: React.FC<SettingsPanelProps> = ({ settings, onChange }) => {
  const [isOpen, setIsOpen] = useState(false);

  const updateSetting = <K extends keyof VisualSettings>(key: K, value: VisualSettings[K]) => {
    onChange({ ...settings, [key]: value });
  };

  return (
    <>
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className={`fixed top-6 right-6 z-50 w-10 h-10 rounded-full flex items-center justify-center border transition-colors duration-300 backdrop-blur-md ${isOpen ? 'bg-white/20 border-white/40 text-white' : 'bg-white/5 border-white/10 text-white/70 hover:bg-white/10'}`}
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
          {isOpen ? (
             <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          ) : (
             <path strokeLinecap="round" strokeLinejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426-1.756-2.924-1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
          )}
          {!isOpen && <circle cx="12" cy="12" r="3" />}
        </svg>
      </button>

      <div className={`fixed top-0 right-0 h-full w-80 bg-black/80 backdrop-blur-xl border-l border-white/10 transform transition-transform duration-500 ease-in-out z-40 overflow-y-auto ${isOpen ? 'translate-x-0' : 'translate-x-full'}`}>
        <div className="p-8 pt-24 space-y-8">
            <div>
                <h3 className="text-xs uppercase tracking-widest text-white/50 mb-4 font-bold">Palette</h3>
                <div className="flex flex-wrap gap-2">
                    {(Object.keys(PALETTES) as PaletteKey[]).map(key => (
                        <button
                            key={key}
                            onClick={() => updateSetting('palette', key)}
                            className={`px-3 py-1 rounded-full text-xs uppercase tracking-wide border transition-all ${settings.palette === key ? 'bg-white text-black border-white' : 'bg-transparent text-white/50 border-white/20 hover:border-white/50'}`}
                        >
                            {key}
                        </button>
                    ))}
                </div>
            </div>

            <div className="space-y-6">
                <h3 className="text-xs uppercase tracking-widest text-white/50 font-bold border-b border-white/10 pb-2">Interface</h3>
                 {/* UI Scale */}
                 <div className="space-y-2">
                    <div className="flex justify-between text-xs text-white/70">
                        <span>Preview Size</span>
                        <span>{settings.uiScale.toFixed(1)}x</span>
                    </div>
                    <input 
                        type="range" min="0.5" max="1.5" step="0.1"
                        value={settings.uiScale}
                        onChange={(e) => updateSetting('uiScale', parseFloat(e.target.value))}
                        className="w-full accent-white h-1 bg-white/20 rounded-lg appearance-none cursor-pointer"
                    />
                </div>
                 {/* Video Zoom */}
                 <div className="space-y-2">
                    <div className="flex justify-between text-xs text-white/70">
                        <span>Camera Zoom</span>
                        <span>{settings.videoZoom.toFixed(1)}x</span>
                    </div>
                    <input 
                        type="range" min="1.0" max="3.0" step="0.1"
                        value={settings.videoZoom}
                        onChange={(e) => updateSetting('videoZoom', parseFloat(e.target.value))}
                        className="w-full accent-white h-1 bg-white/20 rounded-lg appearance-none cursor-pointer"
                    />
                </div>
            </div>

            <div className="space-y-6">
                <h3 className="text-xs uppercase tracking-widest text-white/50 font-bold border-b border-white/10 pb-2">Visuals</h3>
                
                {/* Aberration */}
                <div className="space-y-2">
                    <div className="flex justify-between text-xs text-white/70">
                        <span>Chromatic Aberration</span>
                        <span>{(settings.aberration * 100).toFixed(0)}%</span>
                    </div>
                    <input 
                        type="range" min="0" max="1" step="0.01"
                        value={settings.aberration}
                        onChange={(e) => updateSetting('aberration', parseFloat(e.target.value))}
                        className="w-full accent-white h-1 bg-white/20 rounded-lg appearance-none cursor-pointer"
                    />
                </div>

                {/* Turbulence */}
                <div className="space-y-2">
                    <div className="flex justify-between text-xs text-white/70">
                        <span>Water Turbulence</span>
                        <span>{(settings.turbulence * 100).toFixed(0)}%</span>
                    </div>
                    <input 
                        type="range" min="0" max="2" step="0.01"
                        value={settings.turbulence}
                        onChange={(e) => updateSetting('turbulence', parseFloat(e.target.value))}
                        className="w-full accent-white h-1 bg-white/20 rounded-lg appearance-none cursor-pointer"
                    />
                </div>

                 {/* Particle Size */}
                 <div className="space-y-2">
                    <div className="flex justify-between text-xs text-white/70">
                        <span>Particle Size</span>
                        <span>{settings.particleSize.toFixed(1)}</span>
                    </div>
                    <input 
                        type="range" min="0.1" max="5.0" step="0.1"
                        value={settings.particleSize}
                        onChange={(e) => updateSetting('particleSize', parseFloat(e.target.value))}
                        className="w-full accent-white h-1 bg-white/20 rounded-lg appearance-none cursor-pointer"
                    />
                </div>

                {/* Particle Count */}
                 <div className="space-y-2">
                    <div className="flex justify-between text-xs text-white/70">
                        <span>Density</span>
                        <span>{(settings.particleCount / 1000).toFixed(0)}k</span>
                    </div>
                    <input 
                        type="range" min="10000" max="500000" step="10000"
                        value={settings.particleCount}
                        onChange={(e) => updateSetting('particleCount', parseInt(e.target.value))}
                        className="w-full accent-white h-1 bg-white/20 rounded-lg appearance-none cursor-pointer"
                    />
                </div>

                 {/* Tree Scale */}
                 <div className="space-y-2">
                    <div className="flex justify-between text-xs text-white/70">
                        <span>Tree Scale</span>
                        <span>{settings.treeScale.toFixed(1)}x</span>
                    </div>
                    <input 
                        type="range" min="0.5" max="2.0" step="0.1"
                        value={settings.treeScale}
                        onChange={(e) => updateSetting('treeScale', parseFloat(e.target.value))}
                        className="w-full accent-white h-1 bg-white/20 rounded-lg appearance-none cursor-pointer"
                    />
                </div>

                 {/* Camera Distance */}
                 <div className="space-y-2">
                    <div className="flex justify-between text-xs text-white/70">
                        <span>View Distance</span>
                        <span>{settings.cameraDistance.toFixed(0)}</span>
                    </div>
                    <input 
                        type="range" min="20" max="150" step="1"
                        value={settings.cameraDistance}
                        onChange={(e) => updateSetting('cameraDistance', parseFloat(e.target.value))}
                        className="w-full accent-white h-1 bg-white/20 rounded-lg appearance-none cursor-pointer"
                    />
                </div>
            </div>
        </div>
      </div>
    </>
  );
};

export default SettingsPanel;