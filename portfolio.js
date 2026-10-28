/**
 * SHIVANSHU SHUKLA — PORTFOLIO ENGINE
 * 3D Revolving Axis Carousel, Interactive Live Clones, and Monochrome UI Interactions
 */

(function () {
  'use strict';

  // State Management
  const state = {
    currentAngle: 0,
    targetAngle: 0,
    isRotating: true,
    isDragging: false,
    startX: 0,
    currentX: 0,
    dragStartAngle: 0,
    radius: 500,
    rotationSpeed: 0.18, // degrees per frame
    activeCardIndex: 0,
    viewMode: '3d', // '3d' | 'grid'
  };

  // DOM Elements
  const rig = document.getElementById('carouselRig');
  const axisCore = document.getElementById('centralAxisCore');
  const cards = document.querySelectorAll('.card-3d-item');
  const quickDots = document.querySelectorAll('.quick-dot');
  const sceneWrapper = document.getElementById('sceneWrapper');
  const playPauseBtn = document.getElementById('playPauseBtn');
  const playPauseIcon = document.getElementById('playPauseIcon');
  const prevBtn = document.getElementById('prevOrbitBtn');
  const nextBtn = document.getElementById('nextOrbitBtn');
  const tab3D = document.getElementById('tab3D');
  const tabGrid = document.getElementById('tabGrid');
  const gridView = document.getElementById('projectsGridView');
  const spotlight = document.querySelector('.cursor-spotlight');
  const header = document.querySelector('header.site-header');

  // Modal Elements
  const modalBackdrop = document.getElementById('cloneModal');
  const modalIframe = document.getElementById('modalIframe');
  const modalUrlText = document.getElementById('modalUrlText');
  const modalExternalBtn = document.getElementById('modalExternalBtn');
  const modalCloseBtn = document.getElementById('modalCloseBtn');
  const modalDeviceBtns = document.querySelectorAll('.device-btn');
  const toastNotice = document.getElementById('toastNotice');

  const TOTAL_CARDS = cards.length;
  const STEP_ANGLE = 360 / TOTAL_CARDS; // 60 degrees for 6 cards

  // Calculate dynamic radius based on screen size
  function updateRadius() {
    const width = window.innerWidth;
    if (width > 1400) {
      state.radius = 520;
    } else if (width > 1100) {
      state.radius = 460;
    } else if (width > 768) {
      state.radius = 380;
    } else {
      state.radius = 290;
    }
    positionCards(state.currentAngle);
  }

  // Position cards in 3D space around the central axis
  function positionCards(rotAngle) {
    if (!rig) return;

    if (axisCore) {
      axisCore.style.transform = `translate(-50%, -50%) rotateY(${-rotAngle}deg) translateZ(0)`;
    }

    cards.forEach((card, idx) => {
      // Calculate angular position of this card
      const baseAngle = idx * STEP_ANGLE;
      const totalAngle = (baseAngle + rotAngle) % 360;
      const rad = (totalAngle * Math.PI) / 180;

      // Transform card around the Y-axis by translating Z into orbital radius
      card.style.transform = `rotateY(${baseAngle + rotAngle}deg) translateZ(${state.radius}px)`;

      // Calculate depth from screen (cosine of angle) to handle visual layering & opacity
      const cosVal = Math.cos(rad);

      // Distinct handling for front hemisphere vs rear hemisphere
      if (cosVal >= 0) {
        // Front hemisphere: in front of the central axis core (zIndex > 10)
        const depthFactor = cosVal; // 0 to 1
        card.style.opacity = (0.7 + depthFactor * 0.3).toFixed(2);
        card.style.zIndex = 20 + Math.round(depthFactor * 50);
        card.style.pointerEvents = 'auto';
        card.style.filter = 'none';
      } else {
        // Rear hemisphere: behind the central axis core (zIndex < 10)
        const depthFactor = (cosVal + 1) / 2; // 0 to 0.5
        card.style.opacity = (0.18 + depthFactor * 0.3).toFixed(2);
        card.style.zIndex = Math.max(1, Math.round(depthFactor * 8));
        card.style.pointerEvents = 'none';
        card.style.filter = 'blur(1.2px) brightness(0.6)';
      }

      // Check which card is closest to the front (cosVal closest to 1)
      if (cosVal > 0.88) {
        state.activeCardIndex = idx;
        updateActiveDot(idx);
      }
    });
  }

  function updateActiveDot(index) {
    quickDots.forEach((dot, i) => {
      if (i === index) {
        dot.classList.add('active');
      } else {
        dot.classList.remove('active');
      }
    });
  }

  // Animation Loop (60fps requestAnimationFrame)
  let animationFrameId;
  function animate() {
    if (state.viewMode === '3d') {
      if (state.isRotating && !state.isDragging) {
        state.currentAngle = (state.currentAngle + state.rotationSpeed) % 360;
        positionCards(state.currentAngle);
      } else if (!state.isDragging && Math.abs(state.targetAngle - state.currentAngle) > 0.05) {
        // Smooth lerp to target angle when snapping or clicking buttons
        state.currentAngle += (state.targetAngle - state.currentAngle) * 0.08;
        positionCards(state.currentAngle);
      }
    }
    animationFrameId = requestAnimationFrame(animate);
  }

  // Interactive Drag / Touch Scrubbing on 3D Scene
  if (sceneWrapper) {
    // Mouse events
    sceneWrapper.addEventListener('mousedown', (e) => {
      // Ignore if clicking on an interactive button inside card
      if (e.target.closest('button') || e.target.closest('a')) return;
      state.isDragging = true;
      state.startX = e.clientX;
      state.dragStartAngle = state.currentAngle;
      state.isRotating = false;
      updatePlayPauseUI(false);
    });

    window.addEventListener('mousemove', (e) => {
      if (!state.isDragging) return;
      const deltaX = e.clientX - state.startX;
      // Convert pixel drag to degrees (sensible sensitivity)
      state.currentAngle = state.dragStartAngle + deltaX * 0.28;
      state.targetAngle = state.currentAngle;
      positionCards(state.currentAngle);
    });

    window.addEventListener('mouseup', () => {
      if (state.isDragging) {
        state.isDragging = false;
      }
    });

    // Touch events for mobile
    sceneWrapper.addEventListener('touchstart', (e) => {
      if (e.target.closest('button') || e.target.closest('a')) return;
      state.isDragging = true;
      state.startX = e.touches[0].clientX;
      state.dragStartAngle = state.currentAngle;
      state.isRotating = false;
      updatePlayPauseUI(false);
    }, { passive: true });

    window.addEventListener('touchmove', (e) => {
      if (!state.isDragging) return;
      const deltaX = e.touches[0].clientX - state.startX;
      state.currentAngle = state.dragStartAngle + deltaX * 0.32;
      state.targetAngle = state.currentAngle;
      positionCards(state.currentAngle);
    }, { passive: true });

    window.addEventListener('touchend', () => {
      state.isDragging = false;
    });

    // Pause on hover
    sceneWrapper.addEventListener('mouseenter', () => {
      if (state.isRotating) {
        state.isRotating = false;
        updatePlayPauseUI(false);
      }
    });

    sceneWrapper.addEventListener('mouseleave', () => {
      if (!state.isDragging) {
        state.isRotating = true;
        updatePlayPauseUI(true);
      }
    });
  }

  // Play / Pause Button
  function updatePlayPauseUI(isPlaying) {
    if (!playPauseIcon) return;
    if (isPlaying) {
      playPauseIcon.className = 'bi bi-pause-fill';
      playPauseBtn.setAttribute('title', 'Pause Rotation');
      playPauseBtn.classList.add('active-play');
    } else {
      playPauseIcon.className = 'bi bi-play-fill';
      playPauseBtn.setAttribute('title', 'Play Rotation');
      playPauseBtn.classList.remove('active-play');
    }
  }

  if (playPauseBtn) {
    playPauseBtn.addEventListener('click', () => {
      state.isRotating = !state.isRotating;
      updatePlayPauseUI(state.isRotating);
    });
  }

  // Next / Previous Buttons
  if (prevBtn) {
    prevBtn.addEventListener('click', () => {
      state.isRotating = false;
      updatePlayPauseUI(false);
      state.targetAngle = state.currentAngle + STEP_ANGLE;
    });
  }

  if (nextBtn) {
    nextBtn.addEventListener('click', () => {
      state.isRotating = false;
      updatePlayPauseUI(false);
      state.targetAngle = state.currentAngle - STEP_ANGLE;
    });
  }

  // Quick navigation dots
  quickDots.forEach((dot, index) => {
    dot.addEventListener('click', () => {
      state.isRotating = false;
      updatePlayPauseUI(false);
      // Bring selected card to front (angle = -index * STEP_ANGLE)
      state.targetAngle = -index * STEP_ANGLE;
    });
  });

  // View Mode Switcher (3D Orbit vs. Grid)
  if (tab3D && tabGrid && gridView && sceneWrapper) {
    tab3D.addEventListener('click', () => {
      state.viewMode = '3d';
      tab3D.classList.add('active');
      tabGrid.classList.remove('active');
      sceneWrapper.classList.remove('hidden');
      gridView.classList.remove('active');
      positionCards(state.currentAngle);
    });

    tabGrid.addEventListener('click', () => {
      state.viewMode = 'grid';
      tabGrid.classList.add('active');
      tab3D.classList.remove('active');
      sceneWrapper.classList.add('hidden');
      gridView.classList.add('active');
    });
  }

  // Clone Interactive Modal
  window.openCloneModal = function (clonePath, cloneTitle, urlDisplay) {
    if (!modalBackdrop || !modalIframe) return;

    modalIframe.src = clonePath;
    if (modalUrlText) {
      modalUrlText.textContent = urlDisplay || `https://shivanshu.dev/${clonePath}`;
    }
    if (modalExternalBtn) {
      modalExternalBtn.href = clonePath;
    }

    modalBackdrop.classList.add('active');
    document.body.style.overflow = 'hidden';
  };

  window.closeCloneModal = function () {
    if (!modalBackdrop || !modalIframe) return;
    modalBackdrop.classList.remove('active');
    modalIframe.src = 'about:blank';
    document.body.style.overflow = '';
  };

  if (modalCloseBtn) {
    modalCloseBtn.addEventListener('click', window.closeCloneModal);
  }

  if (modalBackdrop) {
    modalBackdrop.addEventListener('click', (e) => {
      if (e.target === modalBackdrop) {
        window.closeCloneModal();
      }
    });
  }

  // Modal Responsive Viewport Device Toggles
  modalDeviceBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      modalDeviceBtns.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      const width = btn.dataset.width;
      if (modalIframe) {
        modalIframe.style.width = width === '100%' ? '100%' : width;
      }
    });
  });

  // Modal keyboard ESC to close
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modalBackdrop.classList.contains('active')) {
      window.closeCloneModal();
    }
  });

  // Copy Email to Clipboard with Toast Notification
  window.copyEmail = function (email) {
    const textToCopy = email || 'shivanshushukla2602@gmail.com';
    navigator.clipboard.writeText(textToCopy).then(() => {
      showToast('Copied email to clipboard!');
    }).catch(() => {
      // Fallback
      showToast('Email: ' + textToCopy);
    });
  };

  function showToast(message) {
    if (!toastNotice) return;
    toastNotice.innerHTML = `<i class="bi bi-check-circle-fill"></i> ${message}`;
    toastNotice.classList.add('show');
    setTimeout(() => {
      toastNotice.classList.remove('show');
    }, 3000);
  }

  // Cursor Spotlight Follow
  if (spotlight) {
    window.addEventListener('mousemove', (e) => {
      spotlight.style.left = `${e.clientX}px`;
      spotlight.style.top = `${e.clientY}px`;
    });
  }

  // ==========================================================================
  // BESPOKE CREATIVE MOTION GRAPHICS ENGINE (#heroMotionCanvas)
  // Generative Harmonic Wave Ribbons, Topological Iso-Contours, Kinetic Particle Field
  // ==========================================================================
  function initHeroMotionGraphics() {
    const canvas = document.getElementById('heroMotionCanvas');
    const stage = document.getElementById('heroVisualStage');
    const home = document.getElementById('home');
    if (!canvas || !stage) return { onMouseMove: () => {}, onMouseLeave: () => {} };

    const ctx = canvas.getContext('2d');
    let width = 0;
    let height = 0;
    let dpr = 1;
    let isVisible = true;
    let animId = null;

    // Mouse interaction state
    const mouse = {
      x: -1000,
      y: -1000,
      targetX: -1000,
      targetY: -1000,
      radius: 170,
      active: false
    };

    function resize() {
      const rect = stage.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.scale(dpr, dpr);
      initParticles();
    }

    // Kinetic Particles
    const PARTICLE_COUNT = 48;
    let particles = [];

    function initParticles() {
      particles = [];
      for (let i = 0; i < PARTICLE_COUNT; i++) {
        particles.push({
          x: Math.random() * (width || 400),
          y: Math.random() * (height || 500),
          vx: (Math.random() - 0.5) * 0.45,
          vy: (Math.random() - 0.5) * 0.45,
          radius: Math.random() * 1.5 + 0.8,
          alpha: Math.random() * 0.45 + 0.15,
          phase: Math.random() * Math.PI * 2,
          pulseSpeed: 0.02 + Math.random() * 0.02
        });
      }
    }

    // Pause when scrolled out of view for 60fps performance
    if ('IntersectionObserver' in window && home) {
      const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          isVisible = entry.isIntersecting;
          if (isVisible && !animId) {
            lastTime = performance.now();
            animId = requestAnimationFrame(render);
          }
        });
      }, { threshold: 0.05 });
      observer.observe(home);
    }

    let time = 0;
    let lastTime = performance.now();

    function render(now) {
      if (!isVisible) {
        animId = null;
        return;
      }

      const delta = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;
      time += delta * 1.35;

      // Smooth mouse interpolation
      if (mouse.active) {
        mouse.x += (mouse.targetX - mouse.x) * 0.12;
        mouse.y += (mouse.targetY - mouse.y) * 0.12;
      } else {
        mouse.x += (-1000 - mouse.x) * 0.1;
        mouse.y += (-1000 - mouse.y) * 0.1;
      }

      ctx.clearRect(0, 0, width, height);

      const centerX = width * 0.5;
      const centerY = height * 0.5;

      // 1. Concentric Celestial Geometry & Harmonic Dial (Art-Directed Architectural Lines)
      ctx.save();
      ctx.translate(centerX, centerY * 0.92);

      // Cardinal Axis Lines
      const outerR = Math.min(width, height) * 0.46;
      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgba(183, 243, 107, 0.08)';
      ctx.beginPath();
      ctx.moveTo(-outerR * 1.18, 0); ctx.lineTo(outerR * 1.18, 0);
      ctx.moveTo(0, -outerR * 1.18); ctx.lineTo(0, outerR * 1.18);
      ctx.stroke();

      // Celestial Ring 1 - Outer segmented
      ctx.strokeStyle = 'rgba(183, 243, 107, 0.16)';
      ctx.setLineDash([5, 15]);
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(10, outerR), time * 0.04, time * 0.04 + Math.PI * 2);
      ctx.stroke();

      // Celestial Ring 2 - Mid fine circle with vernier ticks
      const midR = outerR * 0.74;
      ctx.setLineDash([]);
      ctx.strokeStyle = 'rgba(183, 243, 107, 0.24)';
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(10, midR), 0, Math.PI * 2);
      ctx.stroke();

      // Vernier scale ticks along mid ring
      const tickCount = 48;
      ctx.lineWidth = 1;
      for (let t = 0; t < tickCount; t++) {
        const angle = (t / tickCount) * Math.PI * 2 + time * 0.025;
        const isMajor = (t % 6 === 0);
        const innerLen = isMajor ? 10 : 4;
        const x1 = Math.cos(angle) * (midR - innerLen);
        const y1 = Math.sin(angle) * (midR - innerLen);
        const x2 = Math.cos(angle) * midR;
        const y2 = Math.sin(angle) * midR;
        ctx.strokeStyle = isMajor ? 'rgba(183, 243, 107, 0.65)' : 'rgba(183, 243, 107, 0.28)';
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }

      // Celestial Ring 3 - Inner delicate orbit
      const innerR = midR * 0.54;
      ctx.strokeStyle = 'rgba(183, 243, 107, 0.18)';
      ctx.setLineDash([2, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(8, innerR), -time * 0.06, -time * 0.06 + Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.restore();

      // 2. Kinetic Constellation Mesh (Node Drift + Distance Filaments + Magnetic Mouse Deflection)
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];

        // Harmonic velocity & drift
        p.x += p.vx + Math.sin(time * 0.5 + p.phase) * 0.25;
        p.y += p.vy + Math.cos(time * 0.5 + p.phase) * 0.25;

        // Wrap around bounds
        if (p.x < -20) p.x = width + 20;
        if (p.x > width + 20) p.x = -20;
        if (p.y < -20) p.y = height + 20;
        if (p.y > height + 20) p.y = -20;

        // Mouse elastic repulsion
        if (mouse.active) {
          const dx = p.x - mouse.x;
          const dy = p.y - mouse.y;
          const dist = Math.hypot(dx, dy);
          if (dist < mouse.radius && dist > 1) {
            const force = (1 - dist / mouse.radius) * 18;
            p.x += (dx / dist) * force * delta * 8;
            p.y += (dy / dist) * force * delta * 8;
          }
        }

        // Draw particle node with green bloom
        p.phase += p.pulseSpeed;
        const currentAlpha = p.alpha * (0.7 + 0.3 * Math.sin(p.phase));
        ctx.save();
        ctx.fillStyle = `rgba(183, 243, 107, ${currentAlpha.toFixed(3)})`;
        ctx.shadowColor = 'rgba(183, 243, 107, 0.6)';
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Connect nearby nodes with green geometric filaments
        for (let j = i + 1; j < particles.length; j++) {
          const p2 = particles[j];
          const dist = Math.hypot(p.x - p2.x, p.y - p2.y);
          if (dist < 95) {
            const lineAlpha = (1 - dist / 95) * 0.22;
            ctx.strokeStyle = `rgba(183, 243, 107, ${lineAlpha.toFixed(3)})`;
            ctx.lineWidth = 0.85;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(p2.x, p2.y);
            ctx.stroke();
          }
        }
      }

      // 3. Generative Harmonic Wave Ribbons & Topological Iso-Contours
      // Upper Crest Ribbon (Shoulder/Collar Level - clearly visible around portrait)
      const pointsRibbon1 = [];
      const pointsRibbon2 = [];
      const step = 7;
      const baseWaveY1 = height * 0.40;
      const baseWaveY2 = height * 0.54;

      for (let x = -20; x <= width + 20; x += step) {
        const normX = width > 0 ? x / width : 0;
        const wave1 =
          Math.sin(normX * 5.4 + time * 1.3) * 32 +
          Math.sin(normX * 11.2 - time * 0.95) * 16 +
          Math.cos(normX * 2.6 + time * 0.65) * 20;

        const wave2 =
          Math.sin(normX * 4.8 - time * 1.1 + 1.2) * 28 +
          Math.cos(normX * 9.6 + time * 0.85) * 14 +
          Math.sin(normX * 3.4 - time * 0.55) * 22;

        // Localized interactive cursor ripple swell
        let mouseInfluence = 0;
        if (mouse.active) {
          const distToMouseX = Math.abs(x - mouse.x);
          if (distToMouseX < 200) {
            const factor = Math.cos((distToMouseX / 200) * (Math.PI / 2));
            mouseInfluence = factor * Math.sin(time * 3.6) * 28;
          }
        }

        const y1 = baseWaveY1 + wave1 + mouseInfluence;
        const y2 = baseWaveY2 + wave2 - mouseInfluence * 0.55;

        pointsRibbon1.push({ x, y: y1 });
        pointsRibbon2.push({ x, y: y2 });
      }

      // Vertical Iso-Contour Ticks between Ribbon 1 and 2 (Generative Neural Wireframe)
      ctx.lineWidth = 1;
      for (let k = 0; k < pointsRibbon1.length; k += 3) {
        const pt1 = pointsRibbon1[k];
        const pt2 = pointsRibbon2[k];
        const normK = width > 0 ? pt1.x / width : 0;
        const tickAlpha = Math.max(0.04, 0.06 + 0.12 * Math.sin(normK * Math.PI + time)).toFixed(3);
        ctx.strokeStyle = `rgba(183, 243, 107, ${tickAlpha})`;
        ctx.beginPath();
        ctx.moveTo(pt1.x, pt1.y);
        ctx.lineTo(pt2.x, pt2.y);
        ctx.stroke();
      }

      // Stroke Ribbon 1 (Luminous Lime Green Fluid Wave with prominent soft glow)
      ctx.save();
      ctx.shadowColor = 'rgba(183, 243, 107, 0.55)';
      ctx.shadowBlur = 18;
      ctx.lineWidth = 2.0;
      const grad1 = ctx.createLinearGradient(0, 0, width, 0);
      grad1.addColorStop(0, 'rgba(183, 243, 107, 0.05)');
      grad1.addColorStop(0.25, 'rgba(183, 243, 107, 0.45)');
      grad1.addColorStop(0.5, 'rgba(183, 243, 107, 0.95)');
      grad1.addColorStop(0.75, 'rgba(183, 243, 107, 0.45)');
      grad1.addColorStop(1, 'rgba(183, 243, 107, 0.05)');
      ctx.strokeStyle = grad1;
      ctx.beginPath();
      for (let k = 0; k < pointsRibbon1.length; k++) {
        if (k === 0) ctx.moveTo(pointsRibbon1[k].x, pointsRibbon1[k].y);
        else ctx.lineTo(pointsRibbon1[k].x, pointsRibbon1[k].y);
      }
      ctx.stroke();
      ctx.restore();

      // Stroke Ribbon 2 (Emerald-to-Lime Counter-Harmonic)
      ctx.save();
      ctx.shadowColor = 'rgba(16, 185, 129, 0.35)';
      ctx.shadowBlur = 12;
      ctx.lineWidth = 1.4;
      const grad2 = ctx.createLinearGradient(0, 0, width, 0);
      grad2.addColorStop(0, 'rgba(16, 185, 129, 0.04)');
      grad2.addColorStop(0.25, 'rgba(16, 185, 129, 0.4)');
      grad2.addColorStop(0.5, 'rgba(183, 243, 107, 0.7)');
      grad2.addColorStop(0.75, 'rgba(16, 185, 129, 0.4)');
      grad2.addColorStop(1, 'rgba(16, 185, 129, 0.04)');
      ctx.strokeStyle = grad2;
      ctx.beginPath();
      for (let k = 0; k < pointsRibbon2.length; k++) {
        if (k === 0) ctx.moveTo(pointsRibbon2[k].x, pointsRibbon2[k].y);
        else ctx.lineTo(pointsRibbon2[k].x, pointsRibbon2[k].y);
      }
      ctx.stroke();
      ctx.restore();

      // Ribbon 3: Higher harmonic airy frequency wave (Green airy wave)
      ctx.lineWidth = 1.0;
      ctx.strokeStyle = 'rgba(183, 243, 107, 0.3)';
      ctx.beginPath();
      for (let x = -20; x <= width + 20; x += step) {
        const normX = width > 0 ? x / width : 0;
        const y3 =
          baseWaveY1 - 65 +
          Math.sin(normX * 8.5 - time * 1.6) * 22 +
          Math.cos(normX * 4.2 + time * 0.95) * 15;
        if (x === -20) ctx.moveTo(x, y3);
        else ctx.lineTo(x, y3);
      }
      ctx.stroke();

      // Ribbon 4: Lower grounding fluid wave (Deep emerald wave)
      ctx.lineWidth = 0.9;
      ctx.strokeStyle = 'rgba(16, 185, 129, 0.25)';
      ctx.beginPath();
      for (let x = -20; x <= width + 20; x += step) {
        const normX = width > 0 ? x / width : 0;
        const y4 =
          baseWaveY2 + 75 +
          Math.sin(normX * 6.0 + time * 1.1) * 24 +
          Math.cos(normX * 3.5 - time * 0.7) * 16;
        if (x === -20) ctx.moveTo(x, y4);
        else ctx.lineTo(x, y4);
      }
      ctx.stroke();

      animId = requestAnimationFrame(render);
    }

    resize();
    window.addEventListener('resize', resize);
    if (window.ResizeObserver) {
      new ResizeObserver(() => resize()).observe(stage);
    }

    animId = requestAnimationFrame(render);

    return {
      onMouseMove: (e) => {
        const rect = canvas.getBoundingClientRect();
        mouse.targetX = e.clientX - rect.left;
        mouse.targetY = e.clientY - rect.top;
        mouse.active = true;
      },
      onMouseLeave: () => {
        mouse.active = false;
      }
    };
  }

  // Initialize Motion Graphics
  const heroMotion = initHeroMotionGraphics();

  // Expansive Hero Visual 3D Tilt & Parallax Tracking
  const homeSection = document.getElementById('home');
  const portraitRig = document.getElementById('uncontainedPortraitRig');
  const watermarkText = document.getElementById('heroWatermark');

  if (homeSection && portraitRig) {
    homeSection.addEventListener('mousemove', (e) => {
      const rect = homeSection.getBoundingClientRect();
      const xRatio = (e.clientX - rect.left - rect.width / 2) / (rect.width / 2);
      const yRatio = (e.clientY - rect.top - rect.height / 2) / (rect.height / 2);

      // Clean portrait tilt & depth shift
      portraitRig.style.transform = `perspective(1200px) rotateY(${(xRatio * 7).toFixed(2)}deg) rotateX(${(-yRatio * 5).toFixed(2)}deg) translate3d(${(xRatio * 12).toFixed(1)}px, ${(yRatio * 8).toFixed(1)}px, 20px)`;

      // Subtle watermark drift
      if (watermarkText) {
        watermarkText.style.transform = `translateX(calc(-50% - ${(xRatio * 20).toFixed(1)}px)) translateY(${(-yRatio * 6).toFixed(1)}px)`;
      }

      // Motion canvas interactive physics
      heroMotion.onMouseMove(e);
    });

    homeSection.addEventListener('mouseleave', () => {
      portraitRig.style.transform = 'perspective(1200px) rotateY(0deg) rotateX(0deg) translate3d(0, 0, 0)';
      if (watermarkText) {
        watermarkText.style.transform = 'translateX(-50%) translateY(0)';
      }
      heroMotion.onMouseLeave();
    });
  }

  // Header Scroll Effect
  window.addEventListener('scroll', () => {
    if (!header) return;
    if (window.scrollY > 40) {
      header.classList.add('scrolled');
    } else {
      header.classList.remove('scrolled');
    }

    // Scroll Spy for Nav Links
    const sections = document.querySelectorAll('section[id]');
    const navLinks = document.querySelectorAll('nav.main-nav a');
    let currentId = '';

    sections.forEach((sec) => {
      const top = sec.offsetTop - 180;
      const height = sec.offsetHeight;
      if (window.scrollY >= top && window.scrollY < top + height) {
        currentId = sec.getAttribute('id');
      }
    });

    navLinks.forEach((link) => {
      link.classList.remove('active');
      if (link.getAttribute('href') === `#${currentId}`) {
        link.classList.add('active');
      }
    });
  }, { passive: true });

  // ==========================================================================
  // ABOUT SECTION: INTERACTIVE DOSSIER WORKBENCH & TERMINAL
  // ==========================================================================
  const dossierTabs = document.querySelectorAll('.dossier-tab');
  const dossierPanels = document.querySelectorAll('.dossier-panel');
  const terminalInput = document.getElementById('terminalInput');
  const terminalDynamicOutput = document.getElementById('terminalDynamicOutput');
  const aboutTerminalBody = document.getElementById('aboutTerminalBody');

  // Tab switching
  dossierTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const tabTarget = tab.getAttribute('data-tab');
      if (!tabTarget) return;

      dossierTabs.forEach((t) => {
        t.classList.remove('active');
        t.setAttribute('aria-selected', 'false');
      });
      tab.classList.add('active');
      tab.setAttribute('aria-selected', 'true');

      dossierPanels.forEach((panel) => {
        panel.classList.remove('active');
      });

      const activePanelId = `panel${tabTarget.charAt(0).toUpperCase() + tabTarget.slice(1)}`;
      const activePanel = document.getElementById(activePanelId);
      if (activePanel) {
        activePanel.classList.add('active');
      }

      // If switching to terminal tab, autofocus input
      if (tabTarget === 'terminal' && terminalInput) {
        setTimeout(() => terminalInput.focus(), 80);
      }
    });
  });

  // Terminal Execution Engine
  const TERMINAL_COMMANDS = {
    help: () => `
      <div class="terminal-response">
        <strong>Available Commands:</strong><br>
        &bull; <code>stats</code> &mdash; Real-time algorithmic & architecture telemetry<br>
        &bull; <code>projects</code> &mdash; Inspect live compilers & production AI systems<br>
        &bull; <code>skills</code> &mdash; Core languages, runtime engines & cloud frameworks<br>
        &bull; <code>philosophy</code> &mdash; First-principles engineering ethos<br>
        &bull; <code>trajectory</code> &mdash; Engineering evolution from Rewa to Bengaluru<br>
        &bull; <code>whoami</code> &mdash; Personal bio & contact coordinates<br>
        &bull; <code>contact</code> &mdash; Open direct email communication<br>
        &bull; <code>clear</code> &mdash; Clear dynamic console buffer
      </div>`,
    stats: () => `
      <div class="terminal-response">
        <strong>ENGINEERING TELEMETRY MATRIX [LIVE]:</strong><br>
        &bull; <strong>300+ DSA Solutions</strong> across Graphs, Trees, Heaps, and Dynamic Programming.<br>
        &bull; <strong>PyCosmos:</strong> 51 curriculum topics, 10 structured stages, 27 progression levels.<br>
        &bull; <strong>SevaRecover:</strong> 7-tool autonomous AWS Strands agent pipeline with OpenSearch k-NN hybrid RAG.<br>
        &bull; <strong>6 Production Platforms</strong> re-engineered with pixel-accurate 60fps architectures.<br>
        &bull; <strong>0 Layout Thrashing</strong> | Hardware-composited 3D CSS transforms.
      </div>`,
    projects: () => `
      <div class="terminal-response">
        <strong>PRIMARY ARCHITECTURES:</strong><br>
        1. <strong>PyCosmos</strong> &mdash; In-Browser CPython 3.12 WebAssembly sandbox with Pyodide & React 19. (<a href="https://pycosmos.vercel.app" target="_blank" style="color:#10B981;text-decoration:underline;">pycosmos.vercel.app</a>)<br>
        2. <strong>SevaRecover</strong> &mdash; AWS AI welfare rejection engine with Claude 3.5 Sonnet & 22+ Indian languages. (<a href="https://github.com/shivanshushukla2602-hash/SevaRecover" target="_blank" style="color:#10B981;text-decoration:underline;">GitHub Repository</a>)<br>
        3. <strong>YouTube Studio Platform</strong> &mdash; Streaming architecture with YouTube Data API v3.<br>
        4. <strong>Flipkart Commerce Interface</strong> &mdash; Production grid layout & dynamic cart states.<br>
        5. <strong>Starbucks Reward Ecosystem</strong> &mdash; Luxury card transitions & tiers.<br>
        6. <strong>MX Player Streaming UI</strong> &mdash; Dark mode streaming layout & responsive controls.
      </div>`,
    skills: () => `
      <div class="terminal-response">
        <strong>TECHNICAL STACK & COMPETENCIES:</strong><br>
        &bull; <strong>Languages:</strong> C, Python (CPython 3.12), JavaScript (ESNext), TypeScript, HTML5/CSS3.<br>
        &bull; <strong>AI & Cloud:</strong> AWS Bedrock, AWS Strands Agents, Amazon OpenSearch k-NN Vector Search, Hybrid RAG, Claude 3.5 Sonnet.<br>
        &bull; <strong>Web Runtimes:</strong> WebAssembly (Pyodide), React 19, Framer Motion, Vanilla Modern CSS, Responsive 3D Canvas.
      </div>`,
    philosophy: () => `
      <div class="terminal-response">
        <em>"Intuition isn't formed on slides—it is forged by building software from raw components. Dissect the machine, respect human cognition, and engineer with uncompromised intent."</em>
      </div>`,
    trajectory: () => `
      <div class="terminal-response">
        <strong>EVOLUTIONARY TRAJECTORY:</strong><br>
        &bull; <strong>Rewa, MP:</strong> Foundational curiosity, computer hardware teardowns, low-level C pointers.<br>
        &bull; <strong>Bengaluru:</strong> CS & AI/ML specialization, rigorous LeetCode discipline, production web engineering.<br>
        &bull; <strong>Open Source:</strong> Architected PyCosmos client-side compiler.<br>
        &bull; <strong>Production AI:</strong> Built SevaRecover autonomous agent pipeline for AWS Build-It.
      </div>`,
    whoami: () => `
      <div class="terminal-response">
        <strong>Shivanshu Shukla</strong> &mdash; Systems Thinker, Algorithmic Engineer, and Creative Developer based in Bengaluru, India.<br>
        Focus: Applied AI Systems, WebAssembly Compilers, Algorithmic Rigor.<br>
        Status: Open for engineering opportunities & high-impact technical collaborations.
      </div>`,
    contact: () => {
      setTimeout(() => {
        window.location.href = 'mailto:shivanshushukla2602@gmail.com?subject=Portfolio%20Inquiry';
      }, 500);
      return `
        <div class="terminal-response">
          Initiating direct mail connection to <strong>shivanshushukla2602@gmail.com</strong>...<br>
          GitHub: <a href="https://github.com/shivanshushukla2602-hash" target="_blank" style="color:#10B981;text-decoration:underline;">github.com/shivanshushukla2602-hash</a><br>
          LinkedIn: <a href="https://linkedin.com/in/shivanshushukla2602" target="_blank" style="color:#10B981;text-decoration:underline;">linkedin.com/in/shivanshushukla2602</a>
        </div>`;
    },
    clear: () => '__CLEAR__'
  };

  window.runTerminalCommand = function (rawCmd) {
    if (!terminalDynamicOutput) return;
    const cmd = (rawCmd || '').trim().toLowerCase();
    if (!cmd) return;

    if (cmd === 'clear') {
      terminalDynamicOutput.innerHTML = '';
      if (aboutTerminalBody) aboutTerminalBody.scrollTop = 0;
      return;
    }

    const commandEntry = document.createElement('div');
    commandEntry.className = 'terminal-line';
    commandEntry.innerHTML = `<span class="term-prompt">shivanshu@dev:~$</span> <span class="term-cmd">${escapeHtml(cmd)}</span>`;
    terminalDynamicOutput.appendChild(commandEntry);

    const handler = TERMINAL_COMMANDS[cmd];
    const outputContainer = document.createElement('div');
    if (handler) {
      outputContainer.innerHTML = handler();
    } else {
      outputContainer.innerHTML = `
        <div class="terminal-response" style="border-left-color: #EF4444;">
          <span style="color:#EF4444;">zsh: command not found: ${escapeHtml(cmd)}</span>. Type <code>help</code> for available commands.
        </div>`;
    }
    terminalDynamicOutput.appendChild(outputContainer);

    if (aboutTerminalBody) {
      aboutTerminalBody.scrollTop = aboutTerminalBody.scrollHeight;
    }
  };

  if (terminalInput) {
    terminalInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        const val = terminalInput.value;
        window.runTerminalCommand(val);
        terminalInput.value = '';
      }
    });
  }

  function escapeHtml(str) {
    return str.replace(/[&<>'"]/g, 
      tag => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        "'": '&#39;',
        '"': '&quot;'
      }[tag] || tag)
    );
  }

  // Contact Form Submission (Real mailto compose with prompt feedback)
  window.handleContactSubmit = function (e) {
    e.preventDefault();
    const name = document.getElementById('senderName')?.value || '';
    const email = document.getElementById('senderEmail')?.value || '';
    const message = document.getElementById('messageBody')?.value || '';

    const subject = encodeURIComponent(`Portfolio Inquiry from ${name}`);
    const body = encodeURIComponent(`Hi Shivanshu,\n\n${message}\n\nFrom: ${name} (${email})`);
    const mailtoUrl = `mailto:shivanshushukla2602@gmail.com?subject=${subject}&body=${body}`;

    // Open mail client
    window.location.href = mailtoUrl;
    showToast('Opening your email client to send message...');
    e.target.reset();
  };

  // Dynamic Year in Footer
  const yearElem = document.getElementById('currentYear');
  if (yearElem) {
    yearElem.textContent = new Date().getFullYear();
  }

  // Mobile Navigation Drawer Toggle
  const mobileMenuBtn = document.getElementById('mobileMenuBtn');
  const mobileMenuIcon = document.getElementById('mobileMenuIcon');
  const mobileNavDrawer = document.getElementById('mobileNavDrawer');
  const mobileNavLinks = document.querySelectorAll('.mobile-nav-link');

  function toggleMobileMenu(open) {
    if (!mobileNavDrawer || !mobileMenuBtn) return;
    const shouldOpen = open !== undefined ? open : !mobileNavDrawer.classList.contains('open');
    if (shouldOpen) {
      mobileNavDrawer.classList.add('open');
      mobileNavDrawer.setAttribute('aria-hidden', 'false');
      mobileMenuBtn.setAttribute('aria-expanded', 'true');
      if (mobileMenuIcon) {
        mobileMenuIcon.className = 'bi bi-x-lg';
      }
    } else {
      mobileNavDrawer.classList.remove('open');
      mobileNavDrawer.setAttribute('aria-hidden', 'true');
      mobileMenuBtn.setAttribute('aria-expanded', 'false');
      if (mobileMenuIcon) {
        mobileMenuIcon.className = 'bi bi-list';
      }
    }
  }

  if (mobileMenuBtn) {
    mobileMenuBtn.addEventListener('click', () => toggleMobileMenu());
  }

  mobileNavLinks.forEach((link) => {
    link.addEventListener('click', () => {
      toggleMobileMenu(false);
    });
  });

  // Window Resize handling
  window.addEventListener('resize', () => {
    updateRadius();
    if (window.innerWidth > 768) {
      toggleMobileMenu(false);
    }
  });

  // Initialize
  updateRadius();
  animate();
})();
