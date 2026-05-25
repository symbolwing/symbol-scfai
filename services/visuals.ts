import * as THREE from 'three';
import { BreathingPhase, PALETTES, PaletteKey } from '../types';
import { audioService } from './audioService';

interface VisualState {
    phase: BreathingPhase; 
    intensity: number;
    aberration: number;
    turbulence: number;
    particleSize: number;
    particleCount: number;
    treeScale: number;
    waterLevel: number;
    cameraDistance: number;
    particleSpread: number;
}

export class VisualSystem {
    private scene: THREE.Scene;
    private camera: THREE.PerspectiveCamera;
    private renderer: THREE.WebGLRenderer;
    private container: HTMLElement;
    
    // Post Processing
    private postScene: THREE.Scene;
    private postCamera: THREE.OrthographicCamera;
    private postMaterial: THREE.ShaderMaterial;
    private target: THREE.WebGLRenderTarget;

    // Objects
    private treeSystem: THREE.Points | null = null;
    private reflectionTree: THREE.Points | null = null;
    private waterMesh: THREE.Mesh | null = null;
    private waterMat: THREE.ShaderMaterial | null = null;
    private treeGeometry: THREE.BufferGeometry | null = null;
    
    // Pre-allocate a large buffer to support high density
    // Increased to 600,000 for ultra-dense visualization
    private maxParticleCount = 600000;

    // State for animation loop
    private time = 0;
    private isPaused = false;
    private currentState: VisualState = {
        phase: 'idle',
        intensity: 0,
        aberration: 0.3,
        turbulence: 0.5,
        particleSize: 1.0,
        particleCount: 250000,
        treeScale: 1.0,
        waterLevel: -10,
        cameraDistance: 62,
        particleSpread: 1.0
    };

    // Growth / Intro State
    private growthProgress = 0;
    private hasStarted = false;

    // Sensor Mode
    private isSensorMode = false;
    private currentSensorValue = 0; // Default Gathered (Tree State)
    
    // Animation interpolation values
    private animValues = {
        interaction: 0,
        phaseFactor: 0, // Start gathered
        holdPulse: 0,
        sizeBoost: 0
    };

    private animationFrameId: number = 0;

    constructor(container: HTMLElement) {
        this.container = container;
        this.scene = new THREE.Scene();
        this.camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
        this.camera.position.set(0, 8, 62);

        this.renderer = new THREE.WebGLRenderer({ antialias: false, alpha: false });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
        container.appendChild(this.renderer.domElement);

        // Setup Post Processing
        this.target = new THREE.WebGLRenderTarget(window.innerWidth, window.innerHeight, {
            minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat
        });
        this.postScene = new THREE.Scene();
        this.postCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
        this.postMaterial = new THREE.ShaderMaterial({
            uniforms: { 
                tDiffuse: { value: null }, 
                uAberration: { value: 0.3 }, 
                uTime: { value: 0 } 
            },
            vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
            fragmentShader: `
                uniform sampler2D tDiffuse; uniform float uAberration; uniform float uTime; varying vec2 vUv;
                void main() {
                    vec2 dist = vUv - 0.5; float len = length(dist);
                    float abAmount = uAberration * len * 0.05 + sin(uTime * 0.5) * 0.002;
                    vec4 cr = texture2D(tDiffuse, vUv + dist * abAmount);
                    vec4 cg = texture2D(tDiffuse, vUv);
                    vec4 cb = texture2D(tDiffuse, vUv - dist * abAmount);
                    vec3 color = vec3(cr.r, cg.g, cb.b);
                    float vignette = 1.0 - smoothstep(0.4, 1.2, len);
                    gl_FragColor = vec4(color * vignette, 1.0);
                }
            `
        });
        this.postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.postMaterial));

        this.initScene();
        window.addEventListener('resize', this.resize.bind(this));
        this.animate();
    }

    private initScene() {
        this.createAdvancedTree();
        this.createWater();
        
        // Initial State: Hidden
        if (this.treeSystem) {
            this.treeSystem.scale.setScalar(0.001);
            this.treeSystem.position.y = -50;
        }
        if (this.reflectionTree) {
             this.reflectionTree.scale.setScalar(0.001);
             this.reflectionTree.visible = false;
        }
        if (this.waterMesh) {
            this.waterMesh.position.y = -50;
        }
    }

    public startGrowth() {
        if (this.hasStarted) return;
        this.hasStarted = true;
    }

    public setPaused(paused: boolean) {
        this.isPaused = paused;
    }

    private createBranch(positions: Float32Array, colors: Float32Array, randoms: Float32Array, sizes: Float32Array, isCanopy: Float32Array, pIndexObj: {val: number}, start: THREE.Vector3, dir: THREE.Vector3, length: number, width: number, depth: number, isCanopyParticle: boolean) {
        if (depth === 0) return;
        const end = new THREE.Vector3().copy(start).add(dir.clone().multiplyScalar(length));
        
        // Significantly increased density multiplier (was 32, now 100)
        const numParticles = Math.floor(length * 100 * width); 
        
        for (let i = 0; i < numParticles; i++) {
            if (pIndexObj.val >= this.maxParticleCount) break;
            const t = Math.random();
            const pos = new THREE.Vector3().lerpVectors(start, end, t);
            
            // Slightly reduced spread for tighter, more concrete shape
            const spread = width * 1.0; 
            const offset = new THREE.Vector3(
                (Math.random() - 0.5), (Math.random() - 0.5), (Math.random() - 0.5)
            ).normalize().multiplyScalar(Math.random() * spread);
            pos.add(offset);

            const idx = pIndexObj.val;
            positions[idx * 3] = pos.x;
            positions[idx * 3 + 1] = pos.y;
            positions[idx * 3 + 2] = pos.z;
            
            randoms[idx * 3] = Math.random(); 
            randoms[idx * 3 + 1] = Math.random(); 
            randoms[idx * 3 + 2] = Math.random(); 

            // Adjusted size calculation for higher density
            const baseSize = (Math.random() * 0.5 + 0.15) * (width * 1.1);
            sizes[idx] = baseSize;

            let canopyFactor = 1.0;
            if (depth >= 6) canopyFactor = 0.0; 
            else if (depth >= 5) canopyFactor = 0.2 + Math.random() * 0.3; 
            else if (depth >= 4) canopyFactor = 0.5 + Math.random() * 0.4; 
            else if (depth >= 2) canopyFactor = 0.8 + Math.random() * 0.2; 
            
            const heightFactor = Math.max(0, Math.min(1, (pos.y + 25) / 40)); 
            canopyFactor = Math.min(1.0, canopyFactor + heightFactor * 0.3);
            canopyFactor += (Math.random() - 0.5) * 0.1;
            canopyFactor = Math.max(0.0, Math.min(1.0, canopyFactor));
            
            isCanopy[idx] = canopyFactor;
            pIndexObj.val++;
        }

        const branchCount = 3 + Math.floor(Math.random() * 2.5); 
        for (let i = 0; i < branchCount; i++) {
            const upwardBias = 0.7; 
            const angleX = (Math.random() - 0.5) * 2.2; 
            const angleZ = (Math.random() - 0.5) * 2.2;
            const upwardAngle = (Math.random() * 0.5 - 0.1) * upwardBias;
            let newDir = dir.clone().applyEuler(new THREE.Euler(angleX, 0, angleZ)).normalize();
            newDir.y += upwardAngle;
            newDir.normalize();
            
            this.createBranch(positions, colors, randoms, sizes, isCanopy, pIndexObj, end, newDir, length * 0.8, width * 0.7, depth - 1, isCanopyParticle || (depth < 5));
        }
    }

    private shuffleAttributes(pos: Float32Array, col: Float32Array, rnd: Float32Array, siz: Float32Array, can: Float32Array, count: number) {
        for (let i = count - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            
            const swap3 = (arr: Float32Array, a: number, b: number) => {
                const x = arr[a*3], y = arr[a*3+1], z = arr[a*3+2];
                arr[a*3] = arr[b*3]; arr[a*3+1] = arr[b*3+1]; arr[a*3+2] = arr[b*3+2];
                arr[b*3] = x; arr[b*3+1] = y; arr[b*3+2] = z;
            };
            
            const swap1 = (arr: Float32Array, a: number, b: number) => {
                const t = arr[a]; arr[a] = arr[b]; arr[b] = t;
            };

            swap3(pos, i, j);
            swap3(col, i, j);
            swap3(rnd, i, j);
            swap1(siz, i, j);
            swap1(can, i, j);
        }
    }

    private createAdvancedTree() {
        const positions = new Float32Array(this.maxParticleCount * 3);
        const colors = new Float32Array(this.maxParticleCount * 3);
        const randoms = new Float32Array(this.maxParticleCount * 3);
        const sizes = new Float32Array(this.maxParticleCount);
        const isCanopy = new Float32Array(this.maxParticleCount);
        
        let pIndexObj = { val: 0 };
        this.createBranch(positions, colors, randoms, sizes, isCanopy, pIndexObj, 
            new THREE.Vector3(0, -10, 0), new THREE.Vector3(0, 1, 0), 12, 3.0, 7, false);

        this.shuffleAttributes(positions, colors, randoms, sizes, isCanopy, pIndexObj.val);

        this.treeGeometry = new THREE.BufferGeometry();
        this.treeGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        this.treeGeometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
        this.treeGeometry.setAttribute('aRandom', new THREE.BufferAttribute(randoms, 3));
        this.treeGeometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
        this.treeGeometry.setAttribute('isCanopy', new THREE.BufferAttribute(isCanopy, 1));

        this.treeGeometry.setDrawRange(0, this.currentState.particleCount);

        this.updatePalette('ethereal');

        const treeMaterial = new THREE.ShaderMaterial({
            uniforms: {
                uTime: { value: 0 },
                uInteraction: { value: 0 },
                uEffectIntensity: { value: 1.0 },
                uPhaseFactor: { value: 0 },
                uHoldPulse: { value: 0 },
                uSizeBoost: { value: 0 },
                uTrunkAlphaFactor: { value: 1.0 },
                uReflectionPlaneY: { value: -9999.0 },
                uIsReflection: { value: 0.0 },
                uParticleSize: { value: 1.0 },
                uSpread: { value: 1.0 }
            },
            vertexShader: `
                uniform float uTime;
                uniform float uInteraction;
                uniform float uEffectIntensity;
                uniform float uPhaseFactor;
                uniform float uHoldPulse;
                uniform float uSizeBoost;
                uniform float uParticleSize;
                uniform float uSpread;
                attribute vec3 color;
                attribute vec3 aRandom;
                attribute float size;
                attribute float isCanopy;
                varying vec3 vColor;
                varying float vAlpha;
                varying float vIsCanopy;
                varying float vWorldY;

                vec3 getNoise(vec3 p, float time) {
                    float x = sin(p.y * 0.5 + time) * cos(p.z * 0.5 + time * 0.5);
                    float y = sin(p.z * 0.5 + time) * cos(p.x * 0.5 + time * 0.5);
                    float z = sin(p.x * 0.5 + time) * cos(p.y * 0.5 + time * 0.5);
                    return vec3(x, y, z);
                }

                void main() {
                    vColor = color;
                    vIsCanopy = isCanopy;
                    vec3 pos = position;

                    vec3 noise = getNoise(pos * 0.08, uTime * 0.4);
                    // Apply Spread to the base noise displacement
                    pos += noise * 0.8 * uSpread;

                    float effectiveInteraction = uInteraction * vIsCanopy * uEffectIntensity;
                    float baseActiveness = effectiveInteraction * (1.5 + aRandom.z * 3.0);
                    float gentleFactor = vIsCanopy < 0.5 ? vIsCanopy * 2.0 : 1.0;
                    float activeness = baseActiveness * (0.5 + gentleFactor * 0.5);
                    
                    vec3 fineNoise = getNoise(pos * 0.2, uTime * 1.5) * activeness * 1.5;
                    vec3 broadNoise = getNoise(pos * 0.6, uTime * 2.5) * activeness * 2.5;
                    vec3 burst = fineNoise + broadNoise;
                    
                    float distanceFactor = length(pos) / 25.0;
                    
                    float expansionStrength = activeness * (1.0 + distanceFactor * 0.5);
                    pos += normalize(pos) * expansionStrength * 3.5 * uPhaseFactor;
                    
                    pos += burst;
                    pos += getNoise(pos * 0.3, uTime * 2.0) * uHoldPulse;

                    vec4 worldPos = modelMatrix * vec4(pos, 1.0);
                    vWorldY = worldPos.y;
                    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
                    gl_Position = projectionMatrix * mvPosition;

                    float sizeInteraction = effectiveInteraction * (0.5 + vIsCanopy * 0.5);
                    float targetSize = size * (1.0 + sizeInteraction * 3.0);
                    
                    gl_PointSize = targetSize * (90.0 / -mvPosition.z) * (1.0 + uSizeBoost) * uParticleSize;
            
                    float glowInteraction = effectiveInteraction * (0.3 + vIsCanopy * 0.7);
                    vAlpha = 0.6 + glowInteraction * 0.4;
                }
            `,
            fragmentShader: `
                varying vec3 vColor;
                varying float vAlpha;
                varying float vIsCanopy;
                uniform float uInteraction;
                uniform float uEffectIntensity;
                uniform float uTrunkAlphaFactor;
                uniform float uReflectionPlaneY;
                uniform float uIsReflection;
                varying float vWorldY;

                void main() {
                    vec2 uv = gl_PointCoord - vec2(0.5);
                    float dist = length(uv);
                    if (dist > 0.5) discard;
                    float glow = 1.0 - (dist * 2.0);
                    glow = pow(glow, 1.8);
                    
                    float effectiveInteraction = uInteraction * vIsCanopy * uEffectIntensity;
                    float colorMixFactor = effectiveInteraction * 0.3 + glow * 0.2;
                    vec3 finalColor = mix(vColor, vec3(1.0), colorMixFactor * (0.5 + vIsCanopy * 0.5));
                    
                    float alphaAdj = mix(uTrunkAlphaFactor, 1.0, vIsCanopy);
                    
                    if (uIsReflection > 0.5) {
                        float distY = abs(vWorldY - uReflectionPlaneY);
                        float fade = 1.0 - smoothstep(0.0, 20.0, distY);
                        fade = clamp(fade, 0.35, 1.0);
                    }
                    
                    gl_FragColor = vec4(finalColor, vAlpha * glow * alphaAdj * 1.3);
                }
            `,
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending
        });

        this.treeSystem = new THREE.Points(this.treeGeometry, treeMaterial);
        this.scene.add(this.treeSystem);

        this.reflectionTree = this.treeSystem.clone();
        this.reflectionTree.material = treeMaterial.clone();
        this.reflectionTree.scale.y = -1;
        this.reflectionTree.position.y = -20; 

        // @ts-ignore
        this.reflectionTree.material.uniforms.uIsReflection.value = 1.0;
        // @ts-ignore
        this.reflectionTree.material.uniforms.uReflectionPlaneY.value = -10.0;
        // @ts-ignore
        this.reflectionTree.material.uniforms.uTrunkAlphaFactor.value = 0.5;

        this.scene.add(this.reflectionTree);
    }

    private createWater() {
        const geo = new THREE.PlaneGeometry(100, 100, 64, 64);
        this.waterMat = new THREE.ShaderMaterial({
            uniforms: {
                uTime: { value: 0 },
                uBaseColor: { value: new THREE.Color('#05101a') },
                uTurbulence: { value: 0.5 },
                uOpacity: { value: 0.0 }
            },
            vertexShader: `
                varying vec2 vUv;
                varying vec3 vPos;
                void main() {
                    vUv = uv;
                    vPos = position;
                    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
                }
            `,
            fragmentShader: `
                uniform float uTime;
                uniform vec3 uBaseColor;
                uniform float uTurbulence;
                uniform float uOpacity;
                varying vec2 vUv;
                varying vec3 vPos;

                float random(vec2 st) { return fract(sin(dot(st.xy, vec2(12.9898,78.233))) * 43758.5453123); }
                float noise(vec2 st) {
                    vec2 i = floor(st); vec2 f = fract(st);
                    float a = random(i); float b = random(i + vec2(1.0, 0.0));
                    float c = random(i + vec2(0.0, 1.0)); float d = random(i + vec2(1.0, 1.0));
                    vec2 u = f * f * (3.0 - 2.0 * f);
                    return mix(a, b, u.x) + (c - a)* u.y * (1.0 - u.x) + (d - b) * u.x * u.y;
                }
                float fbm(vec2 st) {
                    float v = 0.0; float a = 0.5;
                    for (int i=0; i<4; i++) { v += a * noise(st); st *= 2.0; a *= 0.5; }
                    return v;
                }

                void main() {
                    vec2 p = vUv * 10.0;
                    float t = uTime * 0.5;
                    float wave = fbm(p + t);
                    float wave2 = fbm(p * 2.0 - t * 0.8);
                    
                    vec3 normal = normalize(vec3(wave - 0.5, 1.0, wave2 - 0.5));
                    vec3 viewDir = normalize(vec3(0.0, 5.0, 50.0) - vPos);
                    
                    // Reduced fresnel range to prevent white washout
                    float fresnel = 0.02 + 0.98 * pow(1.0 - dot(viewDir, normal), 5.0);
                    vec3 sunDir = normalize(vec3(0.5, 0.8, 0.5));
                    float spec = pow(max(dot(reflect(-sunDir, normal), viewDir), 0.0), 30.0);
                    
                    vec3 waterColor = mix(uBaseColor, vec3(0.1, 0.2, 0.3), wave * uTurbulence);
                    
                    // Emphasize sparkle (spec) over fresnel white
                    vec3 finalColor = waterColor + vec3(spec) * 0.7 + vec3(fresnel) * 0.05;

                    finalColor.r += wave * 0.02 * uTurbulence;
                    finalColor.b -= wave2 * 0.02 * uTurbulence;

                    float alpha = 0.6 + fresnel * 0.2;
                    float dist = length(vPos.xz);
                    
                    // Shorten water to remove distant glare section (Fade 15 -> 45)
                    float fade = 1.0 - smoothstep(15.0, 45.0, dist);
                    alpha *= fade;
                    
                    // Apply global fade in
                    alpha *= uOpacity;

                    gl_FragColor = vec4(finalColor, alpha);
                }
            `,
            transparent: true,
            side: THREE.DoubleSide
        });

        this.waterMesh = new THREE.Mesh(geo, this.waterMat);
        this.waterMesh.rotation.x = -Math.PI / 2;
        this.waterMesh.position.y = -50; // Initial low position
        this.scene.add(this.waterMesh);
    }

    public updatePalette(name: string) {
        if (!this.treeGeometry) return;
        const palette = PALETTES[name as PaletteKey];
        if (!palette) return;

        const colors = this.treeGeometry.attributes.color.array as Float32Array;
        const count = this.maxParticleCount;
        let colorIndex = 0;
        
        for (let i = 0; i < count; i++) {
            const depth = Math.floor(Math.random() * 7) + 1; 
            const colorIdx = depth % palette.length;
            const mixFactor = Math.random();
            const c1 = new THREE.Color(palette[colorIdx]);
            const c2 = new THREE.Color(palette[(colorIdx + 1) % palette.length]);
            
            colors[colorIndex++] = c1.r * (1-mixFactor) + c2.r * mixFactor;
            colors[colorIndex++] = c1.g * (1-mixFactor) + c2.g * mixFactor;
            colors[colorIndex++] = c1.b * (1-mixFactor) + c2.b * mixFactor;
        }
        this.treeGeometry.attributes.color.needsUpdate = true;
    }

    public updateState(phase: BreathingPhase, aberration: number, turbulence: number, particleSize: number, particleCount: number, treeScale: number, waterLevel: number, cameraDistance: number, particleSpread: number) {
        this.currentState.phase = phase;
        this.currentState.aberration = aberration;
        this.currentState.turbulence = turbulence;
        this.currentState.particleSize = particleSize;
        this.currentState.particleCount = Math.min(particleCount, this.maxParticleCount);
        this.currentState.treeScale = treeScale;
        this.currentState.waterLevel = waterLevel;
        this.currentState.cameraDistance = cameraDistance;
        this.currentState.particleSpread = particleSpread;
        
        // Update Camera Position based on Distance
        if (this.camera) {
             this.camera.position.z = cameraDistance;
        }

        if (this.treeSystem && this.treeSystem.geometry) {
            this.treeSystem.geometry.setDrawRange(0, this.currentState.particleCount);
            
            const u = (this.treeSystem.material as THREE.ShaderMaterial).uniforms;
            if (u.uSpread) u.uSpread.value = particleSpread;
        }

        if (this.reflectionTree && this.reflectionTree.geometry) {
             this.reflectionTree.geometry.setDrawRange(0, this.currentState.particleCount);
             
             // Reflection Logic
             // Formula: PosY = 2W + 10 - 10s
             const s = treeScale;
             const w = waterLevel;
             this.reflectionTree.scale.set(s, -s, s);
             // We only update static position here if growth is finished
             if (this.growthProgress >= 1.0) {
                this.reflectionTree.position.y = (2 * w) + 10 - (10 * s);
             }
             
             const u = (this.reflectionTree.material as THREE.ShaderMaterial).uniforms;
             // @ts-ignore
             if (u.uReflectionPlaneY) u.uReflectionPlaneY.value = waterLevel;
             if (u.uSpread) u.uSpread.value = particleSpread;
        }

        // We only set Water level here if growth is done, otherwise animation loop handles it
        if (this.waterMesh && this.growthProgress >= 1.0) {
            this.waterMesh.position.y = waterLevel;
        }
    }
    
    public setSensorValue(value: number) {
        this.isSensorMode = true;
        this.currentSensorValue = value;
    }

    private resize() {
        if (!this.container) return;
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.target.setSize(window.innerWidth, window.innerHeight);
    }

    private animate() {
        this.animationFrameId = requestAnimationFrame(this.animate.bind(this));
        
        // PAUSE LOGIC: If paused, we render the same frame but do not update physics/time
        if (!this.isPaused) {
            this.time += 0.016;

            // GROWTH ANIMATION LOGIC
            if (this.hasStarted && this.growthProgress < 1.0) {
                this.growthProgress += 0.005; // Growth speed
                if (this.growthProgress > 1.0) this.growthProgress = 1.0;
                
                const ease = (t: number) => t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t; // Ease in out
                const p = ease(this.growthProgress);

                const finalTreeScale = this.currentState.treeScale;
                const currentTreeScale = finalTreeScale * p;
                
                // Tree grows up from -30 to final position (10 * (s-1))
                const finalTreeY = 10 * (finalTreeScale - 1);
                const startTreeY = -30;
                const currentTreeY = startTreeY + (finalTreeY - startTreeY) * p;

                if (this.treeSystem) {
                    this.treeSystem.scale.setScalar(currentTreeScale);
                    this.treeSystem.position.y = currentTreeY;
                }

                // Water rises from -40 to final level
                const finalWaterY = this.currentState.waterLevel;
                const startWaterY = -40;
                const currentWaterY = startWaterY + (finalWaterY - startWaterY) * p;
                
                if (this.waterMesh) {
                    this.waterMesh.position.y = currentWaterY;
                    this.waterMat!.uniforms.uOpacity.value = p; // Fade in
                }

                // Reflection follows water and tree logic
                if (this.reflectionTree) {
                    this.reflectionTree.visible = true;
                    this.reflectionTree.scale.set(currentTreeScale, -currentTreeScale, currentTreeScale);
                    // Formula: 2W + 10 - 10s. Since tree Y moves, we calculate reflection Y based on current water and tree pos
                    this.reflectionTree.position.y = (2 * currentWaterY) - currentTreeY; 
                }

            } else if (!this.hasStarted) {
                // Ensure hidden before start
                if (this.waterMat) this.waterMat.uniforms.uOpacity.value = 0;
            } else {
                // Normal State Updates (Post-Growth)
                if (this.treeSystem) {
                    const s = this.currentState.treeScale;
                    this.treeSystem.scale.setScalar(s);
                    this.treeSystem.position.y = 10 * (s - 1);
                }
                if (this.waterMesh) {
                    this.waterMesh.position.y = this.currentState.waterLevel;
                }
                if (this.reflectionTree) {
                    const s = this.currentState.treeScale;
                    const w = this.currentState.waterLevel;
                    this.reflectionTree.scale.set(s, -s, s);
                    this.reflectionTree.position.y = (2 * w) + 10 - (10 * s);
                }
            }

            if (this.treeSystem) this.treeSystem.rotation.y += 0.0005;
            if (this.reflectionTree) this.reflectionTree.rotation.y += 0.0005;

            let targetInt = 0, targetPhase = 0, targetPulse = 0, targetBoost = 0;

            if (this.isSensorMode) {
                // CAMERA / SENSOR CONTROLLED MODE
                const visualLerp = 0.05; 
                
                const rawVal = this.currentSensorValue;
                targetPhase = rawVal; 
                
                const activity = Math.abs(rawVal + 1.5); 
                targetInt = 0.2 + (activity * 0.6);
                
                targetBoost = Math.max(0, rawVal) * 0.4;

                const lerp = (a: number, b: number, f: number) => a + (b - a) * f;
                this.animValues.interaction = lerp(this.animValues.interaction, targetInt, visualLerp);
                this.animValues.phaseFactor = lerp(this.animValues.phaseFactor, targetPhase, visualLerp);
                this.animValues.sizeBoost = lerp(this.animValues.sizeBoost, targetBoost, visualLerp);
                this.animValues.holdPulse = lerp(this.animValues.holdPulse, 0, 0.1);

            } else {
                // CLASSIC MODE
                const lerp = (a: number, b: number, f: number) => a + (b - a) * f;
                
                if (this.currentState.phase === 'inhale') {
                    targetInt = 1.0; targetPhase = 1.0; targetPulse = 0.0; targetBoost = 0.15;
                } else if (this.currentState.phase === 'hold') {
                    targetInt = 0.5; targetPhase = 0.0; targetPulse = 1.0; targetBoost = 0.0;
                } else {
                    targetInt = 0.0; targetPhase = 0.0; targetPulse = 0.0; targetBoost = 0.0;
                }
                
                this.animValues.interaction = lerp(this.animValues.interaction, targetInt, 0.03);
                this.animValues.phaseFactor = lerp(this.animValues.phaseFactor, targetPhase, 0.05);
                this.animValues.holdPulse = lerp(this.animValues.holdPulse, targetPulse, 0.05);
                this.animValues.sizeBoost = lerp(this.animValues.sizeBoost, targetBoost, 0.04);
            }

            // --- AUDIO LINKING ---
            // Calculate a total "Activity" value from 0.0 to 1.0 to drive wind
            // When phaseFactor (expansion) is high, wind is high.
            let windIntensity = 0;
            if (this.isSensorMode) {
                // currentSensorValue ranges roughly 0 (calm) to 3 (dispersed)
                windIntensity = Math.max(0, Math.min(1, this.currentSensorValue / 3.0));
            } else {
                // In breathing mode, map inhale/hold to intensity
                windIntensity = this.animValues.phaseFactor;
            }
            
            // Add a bit of noise/turbulence to the wind value itself
            windIntensity += (Math.sin(this.time * 0.5) * 0.05);
            
            // NOTE: audioService now handles a minimum floor (0.2), so passing 0 here is safe,
            // but we can clamp it to be safe.
            audioService.updateWindParameters(windIntensity);
            // ---------------------
        }

        // Always render, even if paused (keeps current frame visible)
        if (this.treeSystem) {
             const u = (this.treeSystem.material as THREE.ShaderMaterial).uniforms;
             u.uTime.value = this.time;
             u.uInteraction.value = this.animValues.interaction;
             u.uPhaseFactor.value = this.animValues.phaseFactor;
             u.uHoldPulse.value = this.animValues.holdPulse;
             u.uSizeBoost.value = this.animValues.sizeBoost;
             u.uParticleSize.value = this.currentState.particleSize;
        }
        if (this.reflectionTree) {
            const u = (this.reflectionTree.material as THREE.ShaderMaterial).uniforms;
            u.uTime.value = this.time;
            u.uInteraction.value = this.animValues.interaction;
            u.uPhaseFactor.value = this.animValues.phaseFactor;
            u.uHoldPulse.value = this.animValues.holdPulse;
            u.uSizeBoost.value = this.animValues.sizeBoost;
            u.uParticleSize.value = this.currentState.particleSize;
        }
        
        if (this.waterMat) {
            this.waterMat.uniforms.uTime.value = this.time;
            this.waterMat.uniforms.uTurbulence.value = this.currentState.turbulence;
        }

        this.renderer.setRenderTarget(this.target);
        this.renderer.render(this.scene, this.camera);
        
        this.renderer.setRenderTarget(null);
        this.postMaterial.uniforms.tDiffuse.value = this.target.texture;
        this.postMaterial.uniforms.uAberration.value = this.currentState.aberration;
        this.postMaterial.uniforms.uTime.value = this.time;
        this.renderer.render(this.postScene, this.postCamera);
    }

    public destroy() {
        cancelAnimationFrame(this.animationFrameId);
        window.removeEventListener('resize', this.resize.bind(this));
        if (this.renderer && this.renderer.domElement) {
            this.container.removeChild(this.renderer.domElement);
        }
    }
}