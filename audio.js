/* ==========================================================================
   NIBBANA ZEN SANCTUARY - WEB AUDIO API SYNTHESIS ENGINE
   ========================================================================== */

class ZenAudioEngine {
  constructor() {
    this.ctx = null;
    
    // Volume Control Nodes
    this.masterGain = null;
    this.droneGain = null;
    this.beatsGain = null;
    this.rainGain = null;

    // Active Sound Sources
    this.droneNodes = [];
    this.beatsNodes = [];
    this.rainSource = null;
    this.rainFilter = null;

    // Synthesizer running states
    this.isDronePlaying = false;
    this.isBeatsPlaying = false;
    this.isRainPlaying = false;
  }

  // Lazy-initialize Audio Context on user interaction (browser security policy)
  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
      return;
    }

    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      
      // Setup master gain block
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(0.85, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);

      // Setup mixer sub-gains
      this.droneGain = this.ctx.createGain();
      this.droneGain.gain.setValueAtTime(0.0, this.ctx.currentTime);
      this.droneGain.connect(this.masterGain);

      this.beatsGain = this.ctx.createGain();
      this.beatsGain.gain.setValueAtTime(0.0, this.ctx.currentTime);
      this.beatsGain.connect(this.masterGain);

      this.rainGain = this.ctx.createGain();
      this.rainGain.gain.setValueAtTime(0.0, this.ctx.currentTime);
      this.rainGain.connect(this.masterGain);

    } catch (e) {
      console.error("Web Audio API failed to load: ", e);
    }
  }

  // ==========================================================================
  // TIBETAN SINGING BOWL SYNTHESIS ENGINE
  // ==========================================================================

  strikeBowl() {
    this.init();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    
    // Fundamental frequency for singing bowl: deep E3 = 150 Hz
    const f0 = 150;
    
    // Non-harmonic metallic overtones
    const overtones = [
      { freq: f0, gain: 0.55, decay: 10.0, tremSpeed: 0.8, tremDepth: 0.12 },
      { freq: f0 * 2.76, gain: 0.28, decay: 8.0, tremSpeed: 1.5, tremDepth: 0.15 }, // 414 Hz
      { freq: f0 * 5.40, gain: 0.15, decay: 6.0, tremSpeed: 2.2, tremDepth: 0.10 }, // 810 Hz
      { freq: f0 * 8.12, gain: 0.08, decay: 4.5, tremSpeed: 3.1, tremDepth: 0.08 }, // 1218 Hz
      { freq: f0 * 11.2, gain: 0.04, decay: 3.0, tremSpeed: 4.0, tremDepth: 0.05 }  // 1680 Hz
    ];

    // Create a local master envelope for the strike
    const strikeGain = this.ctx.createGain();
    strikeGain.gain.setValueAtTime(0.0, now);
    // Instant attack spike followed by linear envelope ramp down
    strikeGain.gain.linearRampToValueAtTime(0.9, now + 0.01);
    strikeGain.gain.exponentialRampToValueAtTime(0.001, now + 12.0); // Rings out over 12s
    strikeGain.connect(this.masterGain);

    overtones.forEach(tone => {
      // 1. Overtone Oscillator
      const osc = this.ctx.createOscillator();
      // Mix sine and triangle for that organic physical bronze hammer clash
      osc.type = tone.freq === f0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(tone.freq, now);

      // Add a slight frequency detune drift to model physical bell impurities
      osc.frequency.linearRampToValueAtTime(tone.freq + (Math.random() * 2 - 1), now + tone.decay);

      // 2. Individual overtone gain envelope
      const toneGain = this.ctx.createGain();
      toneGain.gain.setValueAtTime(tone.gain, now);
      toneGain.gain.exponentialRampToValueAtTime(0.0001, now + tone.decay);

      // 3. Amplitude Tremolo Modulator (LFO)
      // Models the rotating sound waves inside the metal bowl
      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      
      lfo.frequency.setValueAtTime(tone.tremSpeed, now);
      lfoGain.gain.setValueAtTime(tone.tremDepth, now);

      lfo.connect(lfoGain);
      lfoGain.connect(toneGain.gain); // Modulates the overtone amplitude!

      // Connect nodes
      osc.connect(toneGain);
      toneGain.connect(strikeGain);

      // Start synthesizers
      lfo.start(now);
      osc.start(now);

      // Terminate nodes after decay to release memory
      lfo.stop(now + tone.decay + 1);
      osc.stop(now + tone.decay + 1);
    });
  }

  // ==========================================================================
  // COSMIC ZEN DRONE ENGINE (LFO DETUNED SYNTH PAD)
  // ==========================================================================

  setDroneVolume(volume) {
    this.init();
    if (!this.ctx) return;

    const targetVal = parseFloat(volume) / 100 * 0.45; // scale to max 45% volume
    this.droneGain.gain.setTargetAtTime(targetVal, this.ctx.currentTime, 0.2);

    if (volume > 0 && !this.isDronePlaying) {
      this.startDrone();
    } else if (volume === 0 && this.isDronePlaying) {
      this.stopDrone();
    }
  }

  startDrone() {
    this.isDronePlaying = true;
    const now = this.ctx.currentTime;

    // Harmonious minor chord: C2 (65.4Hz), G2 (98Hz), C3 (130.8Hz), E3 (150Hz)
    const pitches = [65.41, 98.00, 130.81, 196.00];
    
    // High-cut filter to remove harsh edge of triangle waves, leaving deep pad hum
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(280, now); // Warm low cut
    filter.connect(this.droneGain);

    pitches.forEach((freq, index) => {
      const osc = this.ctx.createOscillator();
      const gainNode = this.ctx.createGain();

      osc.type = 'triangle';
      // Detune slightly to create thick rich analog chorus swell
      const detuneFactor = index * 0.15;
      osc.frequency.setValueAtTime(freq + detuneFactor, now);

      gainNode.gain.setValueAtTime(0.2, now);

      // Slow LFO to swell the volume of individual drone notes at different periods
      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      
      lfo.frequency.setValueAtTime(0.08 + index * 0.02, now); // Extremely slow rates (e.g. 0.08Hz)
      lfoGain.gain.setValueAtTime(0.07, now);

      lfo.connect(lfoGain);
      lfoGain.connect(gainNode.gain);

      osc.connect(gainNode);
      gainNode.connect(filter);

      lfo.start(now);
      osc.start(now);

      this.droneNodes.push({ osc, lfo, gainNode });
    });
  }

  stopDrone() {
    this.isDronePlaying = false;
    const now = this.ctx.currentTime;

    this.droneNodes.forEach(node => {
      try {
        node.osc.stop(now);
        node.lfo.stop(now);
      } catch (e) {}
    });
    this.droneNodes = [];
  }

  // ==========================================================================
  // BINAURAL MEDITATION THETA BEATS ENGINE (STEREO PANNER OFFSET)
  // ==========================================================================

  setBeatsVolume(volume) {
    this.init();
    if (!this.ctx) return;

    const targetVal = parseFloat(volume) / 100 * 0.28; // scale to 28% max volume
    this.beatsGain.gain.setTargetAtTime(targetVal, this.ctx.currentTime, 0.2);

    if (volume > 0 && !this.isBeatsPlaying) {
      this.startBeats();
    } else if (volume === 0 && this.isBeatsPlaying) {
      this.stopBeats();
    }
  }

  startBeats() {
    this.isBeatsPlaying = true;
    const now = this.ctx.currentTime;

    // Carrier frequency in left ear = 110 Hz (A2)
    // Carrier frequency in right ear = 116 Hz -> creates a 6 Hz difference (Theta brainwave entrainment!)
    const leftOsc = this.ctx.createOscillator();
    leftOsc.type = 'sine';
    leftOsc.frequency.setValueAtTime(110, now);

    const rightOsc = this.ctx.createOscillator();
    rightOsc.type = 'sine';
    rightOsc.frequency.setValueAtTime(116, now);

    // Channel Panning
    const leftPanner = this.ctx.createStereoPanner();
    leftPanner.pan.setValueAtTime(-1, now); // fully left

    const rightPanner = this.ctx.createStereoPanner();
    rightPanner.pan.setValueAtTime(1, now); // fully right

    // Connections
    leftOsc.connect(leftPanner);
    rightOsc.connect(rightPanner);

    leftPanner.connect(this.beatsGain);
    rightPanner.connect(this.beatsGain);

    leftOsc.start(now);
    rightOsc.start(now);

    this.beatsNodes = [leftOsc, rightOsc];
  }

  stopBeats() {
    this.isBeatsPlaying = false;
    const now = this.ctx.currentTime;
    
    this.beatsNodes.forEach(node => {
      try {
        node.stop(now);
      } catch (e) {}
    });
    this.beatsNodes = [];
  }

  // ==========================================================================
  // ZEN SOFT RAIN SYNTHESIZER (WARM PINK-NOISE GENERATOR)
  // ==========================================================================

  setRainVolume(volume) {
    this.init();
    if (!this.ctx) return;

    const targetVal = parseFloat(volume) / 100 * 0.40; // scale to 40% max volume
    this.rainGain.gain.setTargetAtTime(targetVal, this.ctx.currentTime, 0.25);

    if (volume > 0 && !this.isRainPlaying) {
      this.startRain();
    } else if (volume === 0 && this.isRainPlaying) {
      this.stopRain();
    }
  }

  startRain() {
    this.isRainPlaying = true;
    const now = this.ctx.currentTime;

    // 1. Generate Warm Pink Noise Buffer
    const bufferSize = 2 * this.ctx.sampleRate; // 2 seconds of audio
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);

    // Pink noise filter algorithm (Voss-McCartney method)
    let b0, b1, b2, b3, b4, b5, b6;
    b0 = b1 = b2 = b3 = b4 = b5 = b6 = 0.0;

    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      
      const pink = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362;
      b6 = white * 0.115926;
      
      output[i] = pink * 0.12; // normalise volume
    }

    // 2. Play Noise Node in Loop
    this.rainSource = this.ctx.createBufferSource();
    this.rainSource.buffer = noiseBuffer;
    this.rainSource.loop = true;

    // 3. Set Filter Node to model rain softness (low-pass filter)
    this.rainFilter = this.ctx.createBiquadFilter();
    this.rainFilter.type = 'lowpass';
    this.rainFilter.frequency.setValueAtTime(950, now); // Soft rain cut-off

    // Connections
    this.rainSource.connect(this.rainFilter);
    this.rainFilter.connect(this.rainGain);

    this.rainSource.start(now);
  }

  stopRain() {
    this.isRainPlaying = false;
    const now = this.ctx.currentTime;
    
    if (this.rainSource) {
      try {
        this.rainSource.stop(now);
      } catch (e) {}
      this.rainSource = null;
    }
    this.rainFilter = null;
  }
}
