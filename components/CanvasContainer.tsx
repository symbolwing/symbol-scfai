import React, { useEffect, useRef } from 'react';
import { VisualSystem } from '../services/visuals';
import { BreathingPhase, VisualSettings } from '../types';
import { visionService } from '../services/visionService';

interface CanvasContainerProps {
    phase: BreathingPhase;
    settings: VisualSettings;
    hasStarted: boolean;
    isPaused?: boolean;
}

const CanvasContainer: React.FC<CanvasContainerProps> = ({ phase, settings, hasStarted, isPaused = false }) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const visualsRef = useRef<VisualSystem | null>(null);

    useEffect(() => {
        if (!containerRef.current) return;
        
        visualsRef.current = new VisualSystem(containerRef.current);
        visualsRef.current.updatePalette(settings.palette);

        // Direct subscription to vision service for high performance updates
        const unsubscribe = visionService.subscribe((value) => {
            if (visualsRef.current) {
                visualsRef.current.setSensorValue(value);
            }
        });

        return () => {
            unsubscribe();
            visualsRef.current?.destroy();
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Trigger growth when started
    useEffect(() => {
        if (hasStarted && visualsRef.current) {
            visualsRef.current.startGrowth();
        }
    }, [hasStarted]);

    // Update paused state
    useEffect(() => {
        if (visualsRef.current) {
            visualsRef.current.setPaused(isPaused);
        }
    }, [isPaused]);

    // Update visuals with settings/state
    useEffect(() => {
        if (visualsRef.current) {
            visualsRef.current.updateState(
                phase, 
                settings.aberration, 
                settings.turbulence, 
                settings.particleSize,
                settings.particleCount,
                settings.treeScale,
                settings.waterLevel,
                settings.cameraDistance,
                settings.particleSpread
            );
        }
    }, [phase, settings.aberration, settings.turbulence, settings.particleSize, settings.particleCount, settings.treeScale, settings.waterLevel, settings.cameraDistance, settings.particleSpread]);

    useEffect(() => {
        if (visualsRef.current) {
            visualsRef.current.updatePalette(settings.palette);
        }
    }, [settings.palette]);

    return <div ref={containerRef} className="fixed top-0 left-0 w-full h-full z-0" />;
};

export default CanvasContainer;