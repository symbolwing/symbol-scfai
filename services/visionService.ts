interface VisionServiceConfig {
    sensitivity: number;
}

type VisionDataCallback = (value: number) => void;

class VisionService {
    private video: HTMLVideoElement | null = null;
    private canvas: HTMLCanvasElement | null = null;
    private ctx: CanvasRenderingContext2D | null = null;
    private isActive: boolean = false;
    private isPaused: boolean = false; // New Pause State
    private stream: MediaStream | null = null;
    private subscribers: Set<VisionDataCallback> = new Set();
    private animationFrameId: number = 0;

    // Debug Visualization
    private debugCanvas: HTMLCanvasElement | null = null;
    private debugCtx: CanvasRenderingContext2D | null = null;

    // Analysis State
    private prevFrame: Uint8ClampedArray | null = null;
    private width = 64; // Analysis resolution
    private height = 48;
    
    // Face Masking (Dead Zone) - roughly center top
    // 64 width -> 30% to 70% = ~19 to ~45
    // 48 height -> 0% to 60% = 0 to ~29
    public readonly MASK = {
        xMin: Math.floor(64 * 0.3),
        xMax: Math.floor(64 * 0.7),
        yMin: 0,
        yMax: Math.floor(48 * 0.6)
    };
    
    // Output Value: -2.0 (Top/Gathered) to 2.5 (Bottom/Dispersed)
    private breathValue = -1.5; 
    
    // Logic for smoothing and latching
    private noMotionFrames = 0;
    private positionBuffer: number[] = []; 
    private readonly BUFFER_SIZE = 8;
    private lastActiveValue = -1.5;

    // Gesture State
    private swipeStartX: number = 0;
    private swipeStartTime: number = 0;
    private lastSwipeTime: number = 0;

    constructor() {}

    public subscribe(callback: VisionDataCallback) {
        this.subscribers.add(callback);
        return () => this.subscribers.delete(callback);
    }

    public setDebugCanvas(canvas: HTMLCanvasElement) {
        this.debugCanvas = canvas;
        this.debugCtx = canvas.getContext('2d');
    }

    public setPaused(paused: boolean) {
        this.isPaused = paused;
    }

    private notify(value: number) {
        this.subscribers.forEach(cb => cb(value));
    }

    public getStream(): MediaStream | null {
        return this.stream;
    }

    public async start() {
        if (this.isActive) return;

        try {
            this.stream = await navigator.mediaDevices.getUserMedia({ 
                video: { 
                    width: { ideal: 320 }, 
                    height: { ideal: 240 },
                    facingMode: 'user'
                }, 
                audio: false 
            });

            this.video = document.createElement('video');
            this.video.srcObject = this.stream;
            this.video.play();

            this.canvas = document.createElement('canvas');
            this.canvas.width = this.width;
            this.canvas.height = this.height;
            this.ctx = this.canvas.getContext('2d', { willReadFrequently: true });

            this.isActive = true;
            this.processLoop();

        } catch (err) {
            console.error("Error accessing camera:", err);
            alert("Could not access camera. Please allow permissions.");
        }
    }

    public stop() {
        this.isActive = false;
        cancelAnimationFrame(this.animationFrameId);

        if (this.stream) {
            this.stream.getTracks().forEach(track => track.stop());
            this.stream = null;
        }
        this.video = null;
        this.ctx = null;
        this.prevFrame = null;
        this.positionBuffer = [];

        // Clear Debug
        if (this.debugCtx && this.debugCanvas) {
            this.debugCtx.clearRect(0, 0, this.debugCanvas.width, this.debugCanvas.height);
        }
        this.debugCanvas = null;
        this.debugCtx = null;
    }

    private checkForSwipe(avgX: number, activePixels: number) {
        if (activePixels < 20) {
            this.swipeStartX = 0; // Reset if hand lost
            return;
        }

        const now = Date.now();
        if (now - this.lastSwipeTime < 2000) return; // Cooldown

        // NOTE: Camera Logic vs Screen Logic
        // The UI is mirrored (scale-x-[-1]).
        // Physical Left-to-Right Wave -> Appears Left-to-Right on Screen.
        // In raw camera data (facing user), Physical Left is Image Right (High X).
        // Physical Right is Image Left (Low X).
        // So "Screen Left to Right" means Raw Data X going from HIGH (>0.7) to LOW (<0.3).

        // 1. Start Detection (Hand on Screen Left / Image Right)
        if (this.swipeStartX === 0) {
            if (avgX > 0.75) {
                this.swipeStartX = avgX;
                this.swipeStartTime = now;
            }
        } 
        // 2. Complete Detection (Hand on Screen Right / Image Left)
        else {
            // Check timeout (must be fast swipe, < 1.5s)
            if (now - this.swipeStartTime > 1500) {
                this.swipeStartX = 0; // Too slow
                return;
            }

            // Check completion
            if (avgX < 0.25) {
                // SWIPE DETECTED!
                console.log("Swipe Detected - Refreshing");
                this.lastSwipeTime = now;
                window.location.reload();
            }
        }
    }

    private processLoop = () => {
        if (!this.isActive || !this.video || !this.ctx || !this.canvas) return;

        if (this.video.readyState === this.video.HAVE_ENOUGH_DATA) {
            
            this.ctx.drawImage(this.video, 0, 0, this.width, this.height);
            
            // If paused, we keep drawing video but skip logic processing
            if (this.isPaused) {
                this.animationFrameId = requestAnimationFrame(this.processLoop);
                return;
            }

            const frame = this.ctx.getImageData(0, 0, this.width, this.height);
            const data = frame.data;
            
            let totalY = 0;
            let totalX = 0;
            let activePixelCount = 0;

            // Prepare debug drawing if available
            if (this.debugCtx && this.debugCanvas) {
                this.debugCtx.clearRect(0, 0, this.debugCanvas.width, this.debugCanvas.height);
                this.debugCtx.fillStyle = '#4ade80'; // Bright Green
            }

            if (this.prevFrame) {
                // Check every 4th pixel for green channel diff
                for (let i = 0; i < data.length; i += 16) {
                    const pixelIndex = i / 4;
                    const x = pixelIndex % this.width;
                    const y = Math.floor(pixelIndex / this.width);

                    // FACE MASKING: Ignore center-top pixels
                    if (x >= this.MASK.xMin && x <= this.MASK.xMax && y >= this.MASK.yMin && y <= this.MASK.yMax) {
                        continue;
                    }

                    const diff = Math.abs(data[i+1] - this.prevFrame[i+1]);
                    
                    if (diff > 25) { 
                        totalY += y;
                        totalX += x;
                        activePixelCount++;

                        // Visualizing the detection
                        if (this.debugCtx) {
                             this.debugCtx.fillRect(x, y, 1, 1);
                        }
                    }
                }
            }

            this.prevFrame = new Uint8ClampedArray(data);

            // Logic Decision
            if (activePixelCount > 15) { 
                // Motion Detected
                this.noMotionFrames = 0;
                
                // Calculate average Y (0.0 = Top, 1.0 = Bottom)
                const avgY = totalY / activePixelCount;
                const normalizedY = avgY / this.height; 
                
                // Calculate average X for Gestures (0.0 = Image Left, 1.0 = Image Right)
                const avgX = totalX / activePixelCount;
                const normalizedX = avgX / this.width;

                this.checkForSwipe(normalizedX, activePixelCount);

                // Add to smoothing buffer
                this.positionBuffer.push(normalizedY);
                if (this.positionBuffer.length > this.BUFFER_SIZE) {
                    this.positionBuffer.shift();
                }

                // Get smoothed Y
                const smoothedY = this.positionBuffer.reduce((a, b) => a + b, 0) / this.positionBuffer.length;

                // MAPPING STRATEGY:
                // Top (0.0) -> Gather (-2.5)
                // Bottom (1.0) -> Disperse (3.0)
                
                const targetValue = -2.5 + (smoothedY * 5.5);
                this.lastActiveValue = targetValue;
                
                // Lerp towards target (Response speed)
                this.breathValue += (targetValue - this.breathValue) * 0.1;

            } else {
                // No Motion Detected
                this.noMotionFrames++;
                this.swipeStartX = 0; // Reset swipe if motion stops
                
                if (this.noMotionFrames < 120) {
                     this.breathValue += (this.lastActiveValue - this.breathValue) * 0.05;
                } else {
                    this.breathValue += (-1.5 - this.breathValue) * 0.02;
                    this.positionBuffer = []; 
                }
            }

            this.notify(this.breathValue);
        }

        this.animationFrameId = requestAnimationFrame(this.processLoop);
    };
}

export const visionService = new VisionService();