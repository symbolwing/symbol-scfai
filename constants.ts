import { BreathingPattern } from './types';

export const BREATHING_MODES: Record<string, BreathingPattern> = {
  '336': {
    id: '336',
    name: '3-3-6',
    label: 'Relieve',
    description: 'Calming',
    cycles: 5,
    steps: [
      { type: 'inhale', duration: 3 },
      { type: 'hold', duration: 3 },
      { type: 'exhale', duration: 6 }
    ]
  },
  'box': {
    id: 'box',
    name: 'Box',
    label: 'Focus',
    description: 'Stabilizing',
    cycles: 4,
    steps: [
      { type: 'inhale', duration: 4 },
      { type: 'hold', duration: 4 },
      { type: 'exhale', duration: 4 },
      { type: 'hold', duration: 4 }
    ]
  },
  '478': {
    id: '478',
    name: '4-7-8',
    label: 'Sleep',
    description: 'Relaxing',
    cycles: 4,
    steps: [
      { type: 'inhale', duration: 4 },
      { type: 'hold', duration: 7 },
      { type: 'exhale', duration: 8 }
    ]
  }
};