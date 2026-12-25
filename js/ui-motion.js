/**
 * SafeCity AI — Lightweight UI Motion & Polish (Design-Only)
 * Scroll reveals, subtle desktop 3D card tilt, stat/score count-up,
 * factor bar fill animation, and Chart.js dark theme defaults.
 * Strictly respects prefers-reduced-motion and changes zero app logic.
 */

(function () {
  const reducedMotion =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isDesktop = () => window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  // 1. Style Chart.js globally for the Night City glass theme
  function themeCharts() {
    if (typeof window.Chart === 'undefined') return;
    Chart.defaults.color = '#B4C0D3';
    Chart.defaults.borderColor = 'rgba(255, 255, 255, 0.08)';
    Chart.defaults.font.family = "'Inter', sans-serif";
  }

  // 2. Scroll reveal for cards & sections
  function initScrollReveal() {
    const targets = document.querySelectorAll('.card, .stat-card, .card-interactive, .demo-disclaimer-box');
    if (!targets.length) return;

    if (reducedMotion || !('IntersectionObserver' in window)) {
      targets.forEach(el => el.classList.add('is-visible'));
      return;
    }

    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -30px 0px' });

    targets.forEach((el, idx) => {
      if (el.closest('.hero-3d-section')) return;
      el.classList.add('sc-reveal');
      el.style.transitionDelay = `${(idx % 4) * 55}ms`;
      observer.observe(el);
    });
  }

  // 3. Subtle 3D hover tilt (max 6 deg, desktop only, respects reduced motion)
  function initCardTilt() {
    if (reducedMotion || !isDesktop()) return;
    document.querySelectorAll('.card-interactive, .feature-card').forEach(card => {
      card.addEventListener('pointermove', (e) => {
        const rect = card.getBoundingClientRect();
        const px = (e.clientX - rect.left) / rect.width - 0.5;
        const py = (e.clientY - rect.top) / rect.height - 0.5;
        card.style.transform = `perspective(800px) rotateX(${(-py * 6).toFixed(2)}deg) rotateY(${(px * 6).toFixed(2)}deg) translateY(-4px)`;
      });
      card.addEventListener('pointerleave', () => {
        card.style.transform = '';
      });
    });
  }

  // 4. Count-up helper for stat values & route score rings
  function animateNumber(el, targetNum, suffix = '', decimals = 0, duration = 700) {
    if (reducedMotion || isNaN(targetNum)) {
      el.textContent = decimals > 0 ? targetNum.toFixed(decimals) + suffix : Math.round(targetNum) + suffix;
      return;
    }
    const start = performance.now();
    function step(now) {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      const val = targetNum * eased;
      el.textContent = (decimals > 0 ? val.toFixed(decimals) : Math.round(val)) + suffix;
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  function animateScoresAndBars(root) {
    if (reducedMotion) return;
    root.querySelectorAll('.score-circle > div:first-child').forEach(el => {
      if (el.dataset.scAnimated) return;
      const raw = parseFloat(el.textContent);
      if (!isNaN(raw)) {
        el.dataset.scAnimated = '1';
        animateNumber(el, raw, '', 1, 820);
      }
    });

    root.querySelectorAll('.factor-row').forEach((row, idx) => {
      const fill = row.querySelector('div:nth-child(2) > div');
      if (!fill || fill.dataset.scAnimated) return;
      const targetWidth = fill.style.width;
      if (!targetWidth) return;
      fill.dataset.scAnimated = '1';
      fill.style.width = '0%';
      setTimeout(() => {
        fill.style.width = targetWidth;
      }, 60 + idx * 55);
    });
  }

  // Observe dynamic route cards on route.html
  function initDynamicScoreObserver() {
    const cardsRoot = document.getElementById('route-comparison-cards');
    if (cardsRoot && 'MutationObserver' in window) {
      animateScoresAndBars(cardsRoot);
      const mo = new MutationObserver(() => animateScoresAndBars(cardsRoot));
      mo.observe(cardsRoot, { childList: true, subtree: true });
    }

    // Count up static/updated stat tiles gently
    document.querySelectorAll('.stat-value').forEach(el => {
      const mo = new MutationObserver(() => {
        if (el.dataset.scCounting) return;
        const txt = el.textContent.trim();
        const match = txt.match(/^(\d+(?:\.\d+)?)(%?)$/);
        if (match && Number(match[1]) > 0) {
          el.dataset.scCounting = '1';
          const num = parseFloat(match[1]);
          const decimals = match[1].includes('.') ? 1 : 0;
          animateNumber(el, num, match[2], decimals, 650);
          setTimeout(() => { delete el.dataset.scCounting; }, 750);
        }
      });
      mo.observe(el, { childList: true, characterData: true, subtree: true });
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    themeCharts();
    initScrollReveal();
    initCardTilt();
    initDynamicScoreObserver();
  });
})();
