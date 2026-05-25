
class AudioService {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private isInitialized = false;

  // Buffers
  private whiteNoiseBuffer: AudioBuffer | null = null;
  private customWaterBuffer: AudioBuffer | null = null; // Store the user's file

  // Nodes - Wind (Layer 1 - Synthetic Background)
  private windSource: AudioBufferSourceNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private windGain: GainNode | null = null;

  // Nodes - Water (Layer 2 - Sample or Synthetic)
  private waterSourceNode: AudioBufferSourceNode | null = null;
  private waterFilter: BiquadFilterNode | null = null;
  private waterGain: GainNode | null = null;

  // Nodes - Drone & Birds
  private droneGain: GainNode | null = null;
  private birdGain: GainNode | null = null;

  constructor() {}

  // 1. Initialize Audio Context
  public async init() {
    if (this.isInitialized) {
        await this.resume();
        return;
    }

    try {
        const AC = window.AudioContext || (window as any).webkitAudioContext;
        this.ctx = new AC();
        
        // Master Volume
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = 0.8; 
        this.masterGain.connect(this.ctx.destination);

        // Generate Basic White Noise (for Wind/Fallback)
        this.createWhiteNoiseBuffer();

        // Try to load user's custom audio
        await this.loadCustomAmbience('/water.mp3');

        // Setup the layers
        this.setupWind();
        this.setupWater(); // Will decide between Sample or Synth
        this.setupDrone();
        this.setupBirds();

        this.isInitialized = true;
        console.log("Audio Engine: Started");

        // Force resume immediately
        await this.resume();

    } catch (e) {
        console.error("Audio Engine Error:", e);
    }
  }

  // New: Load external audio file
  private async loadCustomAmbience(url: string) {
      if (!this.ctx) return;
      try {
          console.log(`Audio: Attempting to load ${url}...`);
          const response = await fetch(url);
          if (!response.ok) throw new Error("File not found");
          const arrayBuffer = await response.arrayBuffer();
          this.customWaterBuffer = await this.ctx.decodeAudioData(arrayBuffer);
          console.log("Audio: Custom water sample loaded successfully.");
      } catch (e) {
          console.log("Audio: Custom sample not found, falling back to synthesis.");
          this.customWaterBuffer = null;
      }
  }

  public async resume() {
      if (this.ctx && this.ctx.state === 'suspended') {
          await this.ctx.resume();
      }
  }

  public suspend() {
      if (this.ctx) this.ctx.suspend();
  }

  // --- Core Generators ---

  private createWhiteNoiseBuffer() {
      if (!this.ctx) return;
      const bufferSize = 5 * this.ctx.sampleRate;
      this.whiteNoiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = this.whiteNoiseBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
          data[i] = Math.random() * 2 - 1;
      }
  }

  // --- Sound Layers ---

  private setupWind() {
      if (!this.ctx || !this.whiteNoiseBuffer || !this.masterGain) return;

      this.windSource = this.ctx.createBufferSource();
      this.windSource.buffer = this.whiteNoiseBuffer;
      this.windSource.loop = true;

      this.windFilter = this.ctx.createBiquadFilter();
      this.windFilter.type = 'lowpass';
      this.windFilter.frequency.value = 300; 

      this.windGain = this.ctx.createGain();
      this.windGain.gain.value = 0.0;

      this.windSource.connect(this.windFilter);
      this.windFilter.connect(this.windGain);
      this.windGain.connect(this.masterGain);

      this.windSource.start();
  }

  private setupWater() {
      if (!this.ctx || !this.masterGain) return;

      this.waterGain = this.ctx.createGain();
      this.waterGain.gain.value = 0.0; 
      this.waterGain.connect(this.masterGain);

      this.waterFilter = this.ctx.createBiquadFilter();
      this.waterFilter.type = 'lowpass';

      // DECISION: Custom Sample OR Synthetic Fallback?
      if (this.customWaterBuffer) {
          // --- MODE A: Custom Sample ---
          this.waterSourceNode = this.ctx.createBufferSource();
          this.waterSourceNode.buffer = this.customWaterBuffer;
          this.waterSourceNode.loop = true;
          
          // Slight pitch shift to make it dreamy
          this.waterSourceNode.playbackRate.value = 0.95; 

          // Filter allows us to "muffle" the water when breath is low
          this.waterFilter.frequency.value = 2000; // Start bright-ish

          this.waterSourceNode.connect(this.waterFilter);
          this.waterFilter.connect(this.waterGain);
          
          this.waterSourceNode.start();

      } else {
          // --- MODE B: Synthetic Fallback (Stereo) ---
          if (!this.whiteNoiseBuffer) return;

          // We create a complex synthetic setup similar to before but simpler to manage
          const srcL = this.ctx.createBufferSource();
          srcL.buffer = this.whiteNoiseBuffer;
          srcL.loop = true;
          srcL.playbackRate.value = 0.8;

          const filtL = this.ctx.createBiquadFilter();
          filtL.type = 'lowpass';
          filtL.frequency.value = 600;
          filtL.Q.value = 3;

          const panL = this.ctx.createStereoPanner();
          panL.pan.value = -0.5;

          srcL.connect(filtL).connect(panL).connect(this.waterFilter); // Connect to main filter

          const srcR = this.ctx.createBufferSource();
          srcR.buffer = this.whiteNoiseBuffer;
          srcR.loop = true;
          srcR.playbackRate.value = 0.6;

          const filtR = this.ctx.createBiquadFilter();
          filtR.type = 'lowpass';
          filtR.frequency.value = 400;
          filtR.Q.value = 2;

          const panR = this.ctx.createStereoPanner();
          panR.pan.value = 0.5;

          srcR.connect(filtR).connect(panR).connect(this.waterFilter);

          this.waterFilter.frequency.value = 1000; // Master filter for synth
          this.waterFilter.connect(this.waterGain);

          srcL.start();
          srcR.start();
      }
  }

  private setupDrone() {
      if (!this.ctx || !this.masterGain) return;
      this.droneGain = this.ctx.createGain();
      this.droneGain.gain.value = 0.0;
      this.droneGain.connect(this.masterGain);
  }

  private setupBirds() {
      if (!this.ctx || !this.masterGain) return;
      this.birdGain = this.ctx.createGain();
      this.birdGain.gain.value = 0.4; 
      this.birdGain.connect(this.masterGain);
      this.scheduleBird();
  }

  // --- Logic ---

  public startAmbience() {
      if (!this.ctx) return;
      const t = this.ctx.currentTime;

      // Wind (Background)
      if (this.windGain) {
          this.windGain.gain.cancelScheduledValues(t);
          this.windGain.gain.setValueAtTime(this.windGain.gain.value, t);
          this.windGain.gain.linearRampToValueAtTime(0.15, t + 2); 
      }

      // Water (Main)
      if (this.waterGain) {
          this.waterGain.gain.cancelScheduledValues(t);
          this.waterGain.gain.setValueAtTime(this.waterGain.gain.value, t);
          // If custom sample, we can go a bit louder as it's usually cleaner
          const targetVol = this.customWaterBuffer ? 0.6 : 0.35;
          this.waterGain.gain.linearRampToValueAtTime(targetVol, t + 4); 
      }
  }

  public playStartChime() {
      if (!this.ctx || !this.masterGain) return;
      this.resume();
      
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      
      osc.type = 'sine';
      osc.frequency.setValueAtTime(440, t);
      osc.frequency.exponentialRampToValueAtTime(880, t + 0.1); 

      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(0.5, t + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 2.0);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 2.0);
  }

  public updateWindParameters(intensity: number) {
      if (!this.ctx || !this.windFilter || !this.windGain) return;
      
      const safeInt = Math.max(0, Math.min(1, intensity));
      const t = this.ctx.currentTime;

      // 1. Wind (Background)
      const targetFreq = 200 + (safeInt * 800);
      const targetVol = 0.1 + (safeInt * 0.2);
      this.windFilter.frequency.setTargetAtTime(targetFreq, t, 0.2);
      this.windGain.gain.setTargetAtTime(targetVol, t, 0.2);

      // 2. Water Modulation (Crucial for "Living" feel)
      if (this.waterFilter && this.waterGain) {
          // Frequency mapping:
          // Low Breath -> Muffled water (Underwater feeling)
          // High Breath -> Crisp water (Surface feeling)
          
          let baseFreq = this.customWaterBuffer ? 800 : 600;
          let range = this.customWaterBuffer ? 4000 : 1000;
          
          const waterFreq = baseFreq + (safeInt * range);
          this.waterFilter.frequency.setTargetAtTime(waterFreq, t, 0.3);

          // Volume swelling
          // If custom buffer, base volume is higher
          const baseVol = this.customWaterBuffer ? 0.4 : 0.2;
          const volRange = this.customWaterBuffer ? 0.4 : 0.2;
          
          this.waterGain.gain.setTargetAtTime(baseVol + (safeInt * volRange), t, 0.3);
      }
  }

  // --- Breathing Tones ---

  public breatheIn(duration: number) {
      this.playTone(261.63, duration, 'in'); // C4
  }

  public hold() {
      // Sustain logic
  }

  public breatheOut(duration: number) {
      this.playTone(196.00, duration, 'out'); // G3
  }

  private playTone(freq: number, duration: number, type: 'in' | 'out') {
      if (!this.ctx || !this.droneGain) return;
      const t = this.ctx.currentTime;

      const osc = this.ctx.createOscillator();
      const oscGain = this.ctx.createGain();

      osc.frequency.value = freq;
      osc.type = type === 'in' ? 'sine' : 'triangle'; 

      oscGain.gain.setValueAtTime(0, t);
      if (type === 'in') {
          oscGain.gain.linearRampToValueAtTime(0.3, t + duration);
      } else {
          oscGain.gain.setValueAtTime(0.2, t);
          oscGain.gain.linearRampToValueAtTime(0, t + duration);
      }

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 400;

      osc.connect(filter);
      filter.connect(oscGain);
      oscGain.connect(this.droneGain);

      osc.start(t);
      osc.stop(t + duration + 1); 
  }

  public stop() {
     if (!this.ctx) return;
     const t = this.ctx.currentTime;
     if (this.windGain) this.windGain.gain.setTargetAtTime(0, t, 1);
     if (this.waterGain) this.waterGain.gain.setTargetAtTime(0, t, 1);
     if (this.droneGain) this.droneGain.gain.setTargetAtTime(0, t, 1);
  }

  // --- Birds ---
  private scheduleBird() {
      if (!this.ctx) return;
      const gap = 3000 + Math.random() * 7000;
      setTimeout(() => {
          if (this.ctx && this.ctx.state === 'running') {
              this.tweet();
          }
          this.scheduleBird();
      }, gap);
  }

  private tweet() {
      if (!this.ctx || !this.birdGain) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      
      osc.frequency.setValueAtTime(2000 + Math.random()*1000, t);
      osc.frequency.exponentialRampToValueAtTime(1500, t + 0.1);
      
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(0.1, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);

      osc.connect(gain).connect(this.birdGain);
      osc.start(t);
      osc.stop(t + 0.3);
  }
}

export const audioService = new AudioService();
