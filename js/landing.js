/* ===================================================
   landing.js – Landing page interactions
   =================================================== */

/* ──────────────────────────────────────────────────
   Animated Counter
   ────────────────────────────────────────────────── */
function animateCounter(el, target, duration = 2000) {
  const start = Date.now();
  const step = () => {
    const progress = Math.min((Date.now() - start) / duration, 1);
    const easedProgress = 1 - Math.pow(1 - progress, 3);
    el.textContent = Math.floor(easedProgress * target).toLocaleString();
    if (progress < 1) requestAnimationFrame(step);
    else el.textContent = target.toLocaleString();
  };
  requestAnimationFrame(step);
}

/* Observer to start counters when in view */
const counterEls = document.querySelectorAll('.impact-num[data-target]');
const observerOpts = { threshold: 0.5 };
const counterObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      const el = entry.target;
      const target = parseInt(el.dataset.target, 10);
      animateCounter(el, target);
      counterObserver.unobserve(el);
    }
  });
}, observerOpts);

counterEls.forEach(el => counterObserver.observe(el));

/* ──────────────────────────────────────────────────
   Scroll reveal animations
   ────────────────────────────────────────────────── */
const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.style.opacity = '1';
      entry.target.style.transform = 'translateY(0)';
    }
  });
}, { threshold: 0.15 });

document.querySelectorAll('.step-card, .feature-card, .role-card, .testimonial-card').forEach(el => {
  el.style.opacity = '0';
  el.style.transform = 'translateY(24px)';
  el.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
  revealObserver.observe(el);
});

/* ──────────────────────────────────────────────────
   Smooth scroll for nav links
   ────────────────────────────────────────────────── */
document.querySelectorAll('a[href^="#"]').forEach(link => {
  link.addEventListener('click', (e) => {
    const target = document.querySelector(link.getAttribute('href'));
    if (target) {
      e.preventDefault();
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  });
});

/* ──────────────────────────────────────────────────
   Redirect if already logged in
   ────────────────────────────────────────────────── */
const user = JSON.parse(localStorage.getItem('fw_user') || 'null');
if (user && localStorage.getItem('fw_token')) {
  // Don't auto-redirect on landing, let them see the page
}
