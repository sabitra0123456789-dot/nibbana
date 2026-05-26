/* ==========================================================================
   NIBBANA ZEN SANCTUARY - SANCTUARY APP CONTROLLER
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  // Engines
  const audio = new ZenAudioEngine();

  // Application States
  let totalSessions = 0;
  let totalMinutes = 0;

  // Active Meditation Timer States
  let timerDuration = 600; // default 10 minutes (in seconds)
  let timerTimeLeft = 600;
  let isTimerRunning = false;
  let timerInterval = null;

  // Breathing Loop Variables
  let activeRhythm = "sama"; // sama, relax, box
  let currentPhaseIndex = 0;
  let phaseStartTime = 0;
  let isBreathingActive = true; // breathing visualizer is always running softly
  
  // Custom breathing ratios (in milliseconds)
  const breathingRhythms = {
    sama: [
      { name: "BREATHE IN", duration: 4000, startScale: 1.0, endScale: 1.6, ringColor: "var(--primary-color)", glow: 0.8 },
      { name: "HOLD BREATH", duration: 4000, startScale: 1.6, endScale: 1.6, ringColor: "var(--primary-color)", glow: 1.0 },
      { name: "BREATHE OUT", duration: 4000, startScale: 1.6, endScale: 1.0, ringColor: "var(--secondary-color)", glow: 0.4 },
      { name: "SUSPEND RETENTION", duration: 4000, startScale: 1.0, endScale: 1.0, ringColor: "rgba(255,255,255,0.05)", glow: 0.1 }
    ],
    relax: [
      { name: "BREATHE IN", duration: 4000, startScale: 1.0, endScale: 1.6, ringColor: "var(--primary-color)", glow: 0.8 },
      { name: "HOLD BREATH", duration: 7000, startScale: 1.6, endScale: 1.6, ringColor: "var(--primary-color)", glow: 1.0 },
      { name: "BREATHE OUT", duration: 8000, startScale: 1.6, endScale: 1.0, ringColor: "var(--secondary-color)", glow: 0.3 }
    ],
    box: [
      { name: "BREATHE IN", duration: 4000, startScale: 1.0, endScale: 1.6, ringColor: "var(--primary-color)", glow: 0.8 },
      { name: "HOLD BREATH", duration: 4000, startScale: 1.6, endScale: 1.6, ringColor: "var(--primary-color)", glow: 1.0 },
      { name: "BREATHE OUT", duration: 4000, startScale: 1.6, endScale: 1.0, ringColor: "var(--secondary-color)", glow: 0.4 },
      { name: "HOLD RETENTION", duration: 4000, startScale: 1.0, endScale: 1.0, ringColor: "rgba(255,255,255,0.05)", glow: 0.1 }
    ]
  };

  // Quotes Database (Dhammapada Verses)
  const verses = [
    { text: "Mind precedes all mental states. Mind is their chief; they are mind-made. If one speaks or acts with a pure mind, happiness follows like a shadow that never departs.", ref: "Dhammapada, Verse 1-2" },
    { text: "Better than a thousand useless words is one single word that gives peace when heard.", ref: "Dhammapada, Verse 100" },
    { text: "Irrigators channel water; fletchers shape arrows; carpenters carve wood; the wise discipline themselves.", ref: "Dhammapada, Verse 80" },
    { text: "As a solid rock is not shaken by the wind, even so the wise are not ruffled by praise or blame.", ref: "Dhammapada, Verse 81" },
    { text: "Overcoming anger with non-anger; overcoming evil with good; overcoming meanness with generosity; overcoming deceit with truth.", ref: "Dhammapada, Verse 223" },
    { text: "There is no fire like lust; no crime like hatred; no sorrow like attachment; no happiness like peace.", ref: "Dhammapada, Verse 202" },
    { text: "Let go of the past, let go of the future, let go of the present. Cross to the farther shore. With a mind entirely freed, you will no longer enter birth and decay.", ref: "Dhammapada, Verse 348" },
    { text: "Arise! Be mindful! Follow the Path of virtue. The virtuous rest in happiness, both in this world and the next.", ref: "Dhammapada, Verse 168" }
  ];

  // DOM Elements
  const breatheStageText = document.getElementById('breathe-stage');
  const breatheProgressBar = document.getElementById('breathe-progress');
  const lotusWrapper = document.getElementById('lotus-wrapper');
  const bgGlowCircle = document.querySelector('.bg-glow-circle');
  const rippleRings = document.querySelectorAll('.ripple-ring');
  
  // Mixer Sliders
  const sliderDrone = document.getElementById('slider-drone');
  const sliderBeats = document.getElementById('slider-beats');
  const sliderRain = document.getElementById('slider-rain');
  
  const valDrone = document.getElementById('val-drone');
  const valBeats = document.getElementById('val-beats');
  const valRain = document.getElementById('val-rain');

  // Tibetan Strike button
  const strikeBowlBtn = document.getElementById('strike-bowl-btn');

  // Meditation Timer
  const meditationTimerText = document.getElementById('meditation-timer');
  const timerToggleBtn = document.getElementById('timer-toggle-btn');
  const timerResetBtn = document.getElementById('timer-reset-btn');
  const presetBtns = document.querySelectorAll('.preset-btn');
  const timerProgressRing = document.getElementById('timer-progress-ring');
  
  // Accordions and Tabs
  const accordionTriggers = document.querySelectorAll('.accordion-trigger');
  const tabBtns = document.querySelectorAll('.tab-btn');
  const tabPanels = document.querySelectorAll('.tab-panel');

  // Quotes
  const quoteText = document.getElementById('quote-text');
  const quoteRef = document.getElementById('quote-reference');
  const nextQuoteBtn = document.getElementById('next-quote-btn');

  // Stats
  const totalSessionsText = document.getElementById('stats-total-sessions');
  const totalMinutesText = document.getElementById('stats-total-minutes');
  
  // Customizers
  const themeCards = document.querySelectorAll('.theme-card');

  // Load Initial stats and settings
  loadSanctuaryStats();
  initBreathingLoop();

  // ==========================================================================
  // ORGANIC BREATHING MANDALA MOTOR (SINE-EASED SCALE & ROTATION)
  // ==========================================================================

  function initBreathingLoop() {
    phaseStartTime = performance.now();
    currentPhaseIndex = 0;
    
    // Start Butter-smooth Frame Loop
    requestAnimationFrame(renderBreathingMandala);
  }

  function renderBreathingMandala(now) {
    if (!isBreathingActive) return;

    const rhythmPhases = breathingRhythms[activeRhythm];
    const currentPhase = rhythmPhases[currentPhaseIndex];
    
    let elapsed = now - phaseStartTime;
    
    // Cycle completed: advance to next breathing phase
    if (elapsed >= currentPhase.duration) {
      currentPhaseIndex = (currentPhaseIndex + 1) % rhythmPhases.length;
      phaseStartTime = now;
      elapsed = 0;
      
      const newPhase = rhythmPhases[currentPhaseIndex];
      
      // Update HUD stage texts
      breatheStageText.textContent = newPhase.name;
      
      // Update dynamic ripple ring colors and pulses
      rippleRings.forEach(ring => {
        ring.style.borderColor = newPhase.ringColor;
        if (newPhase.name === "BREATHE IN") {
          ring.classList.add('inhale-pulse');
        } else {
          ring.classList.remove('inhale-pulse');
        }
      });

      // Update background glow intensity inside SVG
      if (bgGlowCircle) {
        bgGlowCircle.style.fillOpacity = newPhase.glow;
      }
    }

    const progress = Math.min(elapsed / currentPhase.duration, 1);
    
    // Apply organic sine-wave easing to represent lung expansions smoothly
    // Inhale / Exhale ease calculations
    const easeProgress = 0.5 - 0.5 * Math.cos(progress * Math.PI);
    
    const currentScale = currentPhase.startScale + (currentPhase.endScale - currentPhase.startScale) * easeProgress;
    
    // Subtle rotation of lotus layers in opposite directions to create an active mandala effect
    const totalPhaseAngle = 8; // rotate 8 degrees per phase
    const currentRotation = (currentPhaseIndex * totalPhaseAngle) + (totalPhaseAngle * easeProgress);

    // Apply 3D scale transforms for hardware-accelerated transitions
    lotusWrapper.style.transform = `scale(${currentScale}) rotate(${currentRotation}deg)`;

    // Update Breathing Progress bar (top)
    breatheProgressBar.style.width = `${progress * 100}%`;

    // Continuously render
    requestAnimationFrame(renderBreathingMandala);
  }

  // Handle Breathing Rhythm selection
  const modeCards = document.querySelectorAll('.mode-card');
  modeCards.forEach(card => {
    card.addEventListener('click', () => {
      modeCards.forEach(c => c.classList.remove('active'));
      card.classList.add('active');

      activeRhythm = card.dataset.rhythm;
      
      // Reset breathing cycle instantly
      phaseStartTime = performance.now();
      currentPhaseIndex = 0;
      
      showNotification(`Breathing rhythm switched: ${card.querySelector('.mode-name').textContent}`, "success");
    });
  });

  // ==========================================================================
  // MEDITATION TIMER MOTOR
  // ==========================================================================

  function updateTimerDisplay() {
    const min = Math.floor(timerTimeLeft / 60);
    const sec = timerTimeLeft % 60;
    const minStr = min < 10 ? `0${min}` : min;
    const secStr = sec < 10 ? `0${sec}` : sec;
    
    meditationTimerText.textContent = `${minStr}:${secStr}`;

    // Update SVG Circular progress ring
    // Full dash array is 339.292
    const totalDash = 339.292;
    const progressPercent = timerTimeLeft / timerDuration;
    const offset = totalDash * (1 - progressPercent);
    timerProgressRing.style.strokeDashoffset = offset;
  }

  function startMeditation() {
    isTimerRunning = true;
    timerToggleBtn.innerHTML = `<i class="fa-solid fa-pause"></i> Pause silence`;
    timerToggleBtn.classList.remove('pulse-glow');
    
    // Strike bowl to mark start of session
    audio.strikeBowl();
    showNotification("Silence begins. Rest in awareness.", "success");

    timerInterval = setInterval(() => {
      if (timerTimeLeft > 0) {
        timerTimeLeft--;
        updateTimerDisplay();
      } else {
        // Session complete!
        completeMeditation();
      }
    }, 1000);
  }

  function pauseMeditation() {
    isTimerRunning = false;
    timerToggleBtn.innerHTML = `<i class="fa-solid fa-play"></i> Resume Meditation`;
    timerToggleBtn.classList.add('pulse-glow');
    
    clearInterval(timerInterval);
    showNotification("Meditation paused.", "info");
  }

  function completeMeditation() {
    clearInterval(timerInterval);
    isTimerRunning = false;
    
    // Strike bowl three times to conclude the session beautifully
    audio.strikeBowl();
    setTimeout(() => audio.strikeBowl(), 1500);
    setTimeout(() => audio.strikeBowl(), 3000);

    timerToggleBtn.innerHTML = `<i class="fa-solid fa-play"></i> Start Meditation`;
    timerToggleBtn.classList.add('pulse-glow');

    // Save statistics
    const activeMinutes = Math.round(timerDuration / 60);
    totalSessions++;
    totalMinutes += activeMinutes;
    
    saveSanctuaryStats();
    
    // Reset timer
    timerTimeLeft = timerDuration;
    updateTimerDisplay();

    showNotification("Peace to all beings. Session complete!", "success");
  }

  function resetMeditation() {
    clearInterval(timerInterval);
    isTimerRunning = false;
    timerTimeLeft = timerDuration;
    updateTimerDisplay();
    
    timerToggleBtn.innerHTML = `<i class="fa-solid fa-play"></i> Start Meditation`;
    timerToggleBtn.classList.add('pulse-glow');
    
    showNotification("Timer reset.", "info");
  }

  timerToggleBtn.addEventListener('click', () => {
    if (isTimerRunning) {
      pauseMeditation();
    } else {
      startMeditation();
    }
  });

  timerResetBtn.addEventListener('click', () => {
    resetMeditation();
  });

  // Presets trigger
  presetBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      if (isTimerRunning) return; // prevent resetting during meditation

      presetBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      const minutes = parseInt(btn.dataset.time);
      timerDuration = minutes * 60;
      timerTimeLeft = timerDuration;
      
      updateTimerDisplay();
    });
  });

  // ==========================================================================
  // SOUNDSCAPE MIXER ROUTING
  // ==========================================================================

  sliderDrone.addEventListener('input', (e) => {
    const val = e.target.value;
    valDrone.textContent = `${val}%`;
    audio.setDroneVolume(val);
  });

  sliderBeats.addEventListener('input', (e) => {
    const val = e.target.value;
    valBeats.textContent = `${val}%`;
    audio.setBeatsVolume(val);
  });

  sliderRain.addEventListener('input', (e) => {
    const val = e.target.value;
    valRain.textContent = `${val}%`;
    audio.setRainVolume(val);
  });

  // Strike Bowl Manual trigger
  strikeBowlBtn.addEventListener('click', () => {
    // Satisfy ripple animation
    const ripple = strikeBowlBtn.querySelector('.btn-ripple');
    ripple.classList.remove('strike-active');
    void ripple.offsetWidth; // trigger reflow to reset keyframes
    ripple.classList.add('strike-active');

    audio.strikeBowl();
    showNotification("Singing bowl ringing out...", "success");
  });

  // ==========================================================================
  // STATS & LOCALSTORAGE
  // ==========================================================================

  function saveSanctuaryStats() {
    localStorage.setItem('nibbana_stats_sessions', totalSessions);
    localStorage.setItem('nibbana_stats_minutes', totalMinutes);
    
    totalSessionsText.textContent = totalSessions;
    totalMinutesText.textContent = totalMinutes;
  }

  function loadSanctuaryStats() {
    const storedSessions = localStorage.getItem('nibbana_stats_sessions');
    const storedMinutes = localStorage.getItem('nibbana_stats_minutes');

    if (storedSessions) totalSessions = parseInt(storedSessions);
    if (storedMinutes) totalMinutes = parseInt(storedMinutes);

    totalSessionsText.textContent = totalSessions;
    totalMinutesText.textContent = totalMinutes;

    updateTimerDisplay(); // sync ring and numbers on boot
  }

  // ==========================================================================
  // DHAMMAPADA VERSES & ACCORDIONS
  // ==========================================================================

  // Next Verse triggers
  nextQuoteBtn.addEventListener('click', () => {
    quoteText.style.opacity = 0;
    quoteRef.style.opacity = 0;

    setTimeout(() => {
      // Pick random different verse
      let newVerse;
      do {
        newVerse = verses[Math.floor(Math.random() * verses.length)];
      } while (newVerse.ref === quoteRef.textContent);

      quoteText.textContent = `"${newVerse.text}"`;
      quoteRef.textContent = newVerse.ref;

      quoteText.style.opacity = 1;
      quoteRef.style.opacity = 1;
    }, 450);
  });

  // Collapsible Accordion triggers
  accordionTriggers.forEach(trigger => {
    trigger.addEventListener('click', () => {
      const item = trigger.closest('.accordion-item');
      const isActive = item.classList.contains('active');

      // Close all other items first (exclusive accordion)
      document.querySelectorAll('.accordion-item').forEach(i => {
        i.classList.remove('active');
      });

      if (!isActive) {
        item.classList.add('active');
      }
    });
  });

  // Accordion inside Eightfold Path tabs
  tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      tabBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      const targetTab = btn.dataset.tab;
      
      tabPanels.forEach(panel => {
        panel.classList.remove('active');
        if (panel.id === `tab-${targetTab}`) {
          panel.classList.add('active');
        }
      });
    });
  });

  // Theme Customizer trigger
  themeCards.forEach(card => {
    card.addEventListener('click', () => {
      themeCards.forEach(c => c.classList.remove('active'));
      card.classList.add('active');

      const theme = card.dataset.theme;
      document.body.setAttribute('data-active-theme', theme);
      showNotification(`Sanctuary theme changed to ${card.querySelector('.theme-name').textContent}`, "info");
    });
  });

  // ==========================================================================
  // NOTIFICATION BANNER UTILITIES
  // ==========================================================================

  function showNotification(text, type = "info") {
    const banner = document.getElementById('notification-banner');
    const bannerText = document.getElementById('notification-text');
    
    let icon = '<i class="fa-solid fa-peace"></i>';
    if (type === "success") {
      icon = '<i class="fa-solid fa-circle-check" style="color: var(--primary-color);"></i>';
      banner.style.borderColor = "var(--primary-color)";
      banner.style.boxShadow = "0 8px 32px rgba(0,0,0,0.5), 0 0 16px var(--primary-glow)";
    } else {
      banner.style.borderColor = "var(--panel-border)";
      banner.style.boxShadow = "0 8px 32px rgba(0,0,0,0.5)";
    }

    bannerText.innerHTML = `${icon} ${text}`;
    banner.classList.remove('hidden');

    // Automatically dismiss after 3.5 seconds
    clearTimeout(window.notificationTimeout);
    window.notificationTimeout = setTimeout(() => {
      banner.classList.add('hidden');
    }, 3500);
  }
});
