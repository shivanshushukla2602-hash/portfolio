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

  // Expansive Hero Visual 3D Multiplane Parallax Tracking
  const homeSection = document.getElementById('home');
  const portraitRig = document.getElementById('uncontainedPortraitRig');
  const orbitalRig = document.getElementById('orbitalRig');
  const watermarkText = document.getElementById('heroWatermark');
  const badgeAlgo = document.getElementById('badgeAlgo');
  const badgeClones = document.getElementById('badgeClones');
  const badgeFilm = document.getElementById('badgeFilm');

  if (homeSection && portraitRig) {
    homeSection.addEventListener('mousemove', (e) => {
      const rect = homeSection.getBoundingClientRect();
      const xRatio = (e.clientX - rect.left - rect.width / 2) / (rect.width / 2);
      const yRatio = (e.clientY - rect.top - rect.height / 2) / (rect.height / 2);

      // Portrait tilt & shift forward with high depth
      portraitRig.style.transform = `perspective(1200px) rotateY(${(xRatio * 10).toFixed(2)}deg) rotateX(${(-yRatio * 8).toFixed(2)}deg) translate3d(${(xRatio * 16).toFixed(1)}px, ${(yRatio * 10).toFixed(1)}px, 30px)`;

      // Orbital rig counter-motion
      if (orbitalRig) {
        orbitalRig.style.transform = `translate(calc(-50% - ${(xRatio * 14).toFixed(1)}px), calc(-50% - ${(yRatio * 10).toFixed(1)}px)) scale(${1 + Math.abs(xRatio) * 0.03})`;
      }

      // Watermark depth drift
      if (watermarkText) {
        watermarkText.style.transform = `translateX(calc(-50% - ${(xRatio * 25).toFixed(1)}px)) translateY(${(-yRatio * 8).toFixed(1)}px)`;
      }

      // Multiplane 3D telemetry floating badges
      if (badgeAlgo) {
        badgeAlgo.style.transform = `translate3d(${(xRatio * 22).toFixed(1)}px, ${(yRatio * 16).toFixed(1)}px, 50px)`;
      }
      if (badgeClones) {
        badgeClones.style.transform = `translate3d(${(xRatio * 28).toFixed(1)}px, ${(yRatio * 20).toFixed(1)}px, 60px)`;
      }
      if (badgeFilm) {
        badgeFilm.style.transform = `translate3d(${(xRatio * 18).toFixed(1)}px, ${(yRatio * 14).toFixed(1)}px, 45px)`;
      }
    });

    homeSection.addEventListener('mouseleave', () => {
      portraitRig.style.transform = 'perspective(1200px) rotateY(0deg) rotateX(0deg) translate3d(0, 0, 0)';
      if (orbitalRig) {
        orbitalRig.style.transform = 'translate(-50%, -50%) scale(1)';
      }
      if (watermarkText) {
        watermarkText.style.transform = 'translateX(-50%) translateY(0)';
      }
      if (badgeAlgo) badgeAlgo.style.transform = 'translate(0, 0)';
      if (badgeClones) badgeClones.style.transform = 'translate(0, 0)';
      if (badgeFilm) badgeFilm.style.transform = 'translate(0, 0)';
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
