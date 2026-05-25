export type BreathingPhase = 'idle' | 'warmup' | 'inhale' | 'hold' | 'exhale';

export type AppState = 'IDLE' | 'ACTIVE' | 'COMPLETED';

export interface BreathingStep {
  type: BreathingPhase;
  duration: number;
}

export interface BreathingPattern {
  id: string;
  name: string;
  label: string;
  description: string;
  cycles: number;
  steps: BreathingStep[];
}

export interface VisualSettings {
  aberration: number;
  turbulence: number;
  palette: string;
  particleSize: number;
  particleCount: number;
  treeScale: number;
  waterLevel: number;
  cameraDistance: number;
  particleSpread: number;
  // New UI Settings
  uiScale: number;
  videoZoom: number;
}

export const PALETTES = {
  ethereal: ['#FFD27F', '#EA5C9B', '#58D68D', '#5DADE2'],
  twilight: ['#FF9A76', '#FF6B9D', '#A8E6CF', '#74B9FF'],
  aurora: ['#00D2D3', '#FF9FF3', '#54A0FF', '#5F27CD'],
  sunset: ['#FF6B35', '#FDCB6E', '#E17055', '#74B9FF'],
  cosmic: ['#A29BFE', '#FD79A8', '#00B894', '#0984E3']
};

export type PaletteKey = keyof typeof PALETTES;