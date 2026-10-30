/**
 * SHIVANSHU SHUKLA — EDITORIAL PORTFOLIO RUNTIME
 * Minimalist Editorial Dark UX, Dynamic Navigation, Live Modal Sandbox
 */

(function () {
  'use strict';

  // Smooth Scroll Helper
  window.scrollToSection = function (sectionId) {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    // Close mobile dropdown if open
    const mobileDropdown = document.getElementById('mobileDropdownMenu');
    const mobileMenuBtn = document.getElementById('mobileMenuBtn');
    if (mobileDropdown && mobileDropdown.classList.contains('open')) {
      mobileDropdown.classList.remove('open');
      mobileDropdown.classList.add('hidden');
      if (mobileMenuBtn) mobileMenuBtn.textContent = 'Menu';
    }
  };

  // Mobile Menu Toggle
  const mobileMenuBtn = document.getElementById('mobileMenuBtn');
  const mobileDropdownMenu = document.getElementById('mobileDropdownMenu');

  if (mobileMenuBtn && mobileDropdownMenu) {
    mobileMenuBtn.addEventListener('click', () => {
      const isOpen = mobileDropdownMenu.classList.contains('open');
      if (isOpen) {
        mobileDropdownMenu.classList.remove('open');
        mobileDropdownMenu.classList.add('hidden');
        mobileMenuBtn.textContent = 'Menu';
      } else {
        mobileDropdownMenu.classList.remove('hidden');
        mobileDropdownMenu.classList.add('open');
        mobileMenuBtn.textContent = 'Close';
      }
    });

    // Close when clicking outside
    document.addEventListener('click', (e) => {
      if (
        mobileDropdownMenu.classList.contains('open') &&
        !mobileDropdownMenu.contains(e.target) &&
        e.target !== mobileMenuBtn
      ) {
        mobileDropdownMenu.classList.remove('open');
        mobileDropdownMenu.classList.add('hidden');
        mobileMenuBtn.textContent = 'Menu';
      }
    });
  }

  // Active Section Observer for Right-Side Sticky Navigation
  const navAnchorBtns = document.querySelectorAll('.fixed-vertical-nav .nav-anchor-btn');
  const sectionsToObserve = ['about', 'skills', 'work', 'education', 'writing', 'contact'];

  function updateActiveNav(activeId) {
    navAnchorBtns.forEach((btn) => {
      if (btn.getAttribute('data-target') === activeId) {
        btn.classList.add('active');
      } else {
        btn.classList.remove('active');
      }
    });
  }

  // Scroll Spy with passive scroll listener
  function handleScrollSpy() {
    const scrollPos = window.scrollY + window.innerHeight * 0.35;
    let currentSectionId = '';

    for (let i = sectionsToObserve.length - 1; i >= 0; i--) {
      const sId = sectionsToObserve[i];
      const el = document.getElementById(sId);
      if (el) {
        const top = el.offsetTop;
        if (scrollPos >= top) {
          currentSectionId = sId;
          break;
        }
      }
    }

    if (currentSectionId) {
      updateActiveNav(currentSectionId);
    } else {
      // If above 'about' (i.e. in hero), clear active
      navAnchorBtns.forEach((b) => b.classList.remove('active'));
    }
  }

  window.addEventListener('scroll', handleScrollSpy, { passive: true });
  handleScrollSpy();

  // Scroll Reveal Animations with IntersectionObserver
  const revealElements = document.querySelectorAll('.reveal-fade-up');
  if ('IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-revealed');
            observer.unobserve(entry.target);
          }
        });
      },
      {
        threshold: 0.05,
        rootMargin: '0px 0px 100px 0px',
      }
    );

    revealElements.forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight + 150) {
        el.classList.add('is-revealed');
      } else {
        revealObserver.observe(el);
      }
    });
  } else {
    // Fallback: reveal all immediately
    revealElements.forEach((el) => el.classList.add('is-revealed'));
  }

  // Interactive Live Clone Modal
  const modalBackdrop = document.getElementById('cloneModal');
  const modalIframe = document.getElementById('modalIframe');
  const modalUrlText = document.getElementById('modalUrlText');
  const modalExternalBtn = document.getElementById('modalExternalBtn');
  const modalDeviceBtns = document.querySelectorAll('.device-btn');
  const toastNotice = document.getElementById('toastNotice');

  window.openCloneModal = function (clonePath, cloneTitle, urlDisplay) {
    if (!modalBackdrop || !modalIframe) return;

    modalIframe.src = clonePath;
    if (modalUrlText) {
      modalUrlText.textContent = urlDisplay || `https://shivanshu.dev/${clonePath}`;
    }
    if (modalExternalBtn) {
      modalExternalBtn.href = clonePath;
    }

    // Reset device toggle to desktop
    modalDeviceBtns.forEach((b) => b.classList.remove('active'));
    const desktopBtn = document.querySelector('.device-btn[data-width="100%"]');
    if (desktopBtn) desktopBtn.classList.add('active');
    modalIframe.style.width = '100%';

    modalBackdrop.classList.add('active');
    document.body.style.overflow = 'hidden';
  };

  window.closeCloneModal = function () {
    if (!modalBackdrop || !modalIframe) return;
    modalBackdrop.classList.remove('active');
    modalIframe.src = 'about:blank';
    document.body.style.overflow = '';
  };

  // Close modal when clicking on backdrop
  if (modalBackdrop) {
    modalBackdrop.addEventListener('click', (e) => {
      if (e.target === modalBackdrop) {
        window.closeCloneModal();
      }
    });
  }

  // Responsive device width toggles
  modalDeviceBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      modalDeviceBtns.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      const width = btn.getAttribute('data-width');
      if (modalIframe) {
        modalIframe.style.width = width === '100%' ? '100%' : width;
      }
    });
  });

  // Keyboard Escape key to close modal
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modalBackdrop && modalBackdrop.classList.contains('active')) {
      window.closeCloneModal();
    }
  });

  // Toast notification
  window.showToast = function (message) {
    if (!toastNotice) return;
    toastNotice.textContent = message;
    toastNotice.classList.add('show');
    setTimeout(() => {
      toastNotice.classList.remove('show');
    }, 2800);
  };

  // Footer Dynamic Year
  const yearElem = document.getElementById('currentYear');
  if (yearElem) {
    yearElem.textContent = new Date().getFullYear();
  }
})();
