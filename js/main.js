/**
 * NEXCELL CLUB — NEO-BRUTALIST INTERACTIVE SCRIPTS
 */

document.addEventListener('DOMContentLoaded', () => {
  initMobileNav();
  initFaqAccordion();
  initLightbox();
  initReviewLivePreview();
  initTeamFilters();
  initCrimeSceneTapeScroll();
  initTiltedCards();
  initNavigationHighlight();
  initInkBleedThemeChanger();
});

/* --------------------------------------------------------------------------
   CRIME SCENE TAPE: STRICT OPPOSITE-DIRECTION PULL-BACK SCROLL EFFECT
   -------------------------------------------------------------------------- */
function initCrimeSceneTapeScroll() {
  const wrapper = document.getElementById('heroPinnedWrapper');
  const tapeEls = [
    document.getElementById('crimeTape1'),
    document.getElementById('crimeTape2'),
    document.getElementById('crimeTape3'),
    document.getElementById('crimeTape4'),
    document.getElementById('crimeTape5')
  ];
  const siteHeader = document.getElementById('siteHeader');

  if (!tapeEls[0] && !tapeEls[1]) return;

  // Strict collinear tape configurations:
  // Each tape's movement is 100% locked to its exact physical strip angle (angle in deg).
  // dirSign = -1 pulls back towards the negative end along the strip (Top-Left / Bottom-Left).
  // dirSign = +1 pulls back towards the positive end along the strip (Bottom-Right / Top-Right).
  const tapeConfigs = [
    {
      baseY: -65,
      angle: 6,     // Slanted Top-Left to Bottom-Right (+6deg)
      dirSign: -1   // STRICT PULL-BACK: Retracts along length towards Top-Left (-X, -Y)
    },
    {
      baseY: 45,
      angle: -7,    // Slanted Bottom-Left to Top-Right (-7deg)
      dirSign: -1   // STRICT PULL-BACK: Retracts along length towards Bottom-Left (-X, +Y)
    },
    {
      baseY: -10,
      angle: 3.5,   // Slanted Top-Left to Bottom-Right (+3.5deg)
      dirSign: 1    // STRICT PULL-BACK: Retracts along length towards Bottom-Right (+X, +Y)
    },
    {
      baseY: 20,
      angle: -4.5,  // Slanted Bottom-Left to Top-Right (-4.5deg)
      dirSign: 1    // STRICT PULL-BACK: Retracts along length towards Top-Right (+X, -Y)
    },
    {
      baseY: 80,
      angle: 8,     // Slanted Top-Left to Bottom-Right (+8deg)
      dirSign: -1   // STRICT PULL-BACK: Retracts along length towards Top-Left (-X, -Y)
    }
  ];

  const tapes = tapeEls.map((el, i) => ({ el, cfg: tapeConfigs[i] })).filter(t => t.el);

  let isIntroAnimating = false;
  let ticking = false;

  function updateTape() {
    if (isIntroAnimating) return;

    const scrollY = window.pageYOffset || document.documentElement.scrollTop;

    let progress = 0;
    if (wrapper) {
      const wrapperTop = wrapper.offsetTop;
      const scrollDistance = wrapper.offsetHeight - window.innerHeight;
      if (scrollDistance > 0) {
        progress = Math.max(0, Math.min(1, (scrollY - wrapperTop) / scrollDistance));
      }
    } else {
      progress = Math.max(0, Math.min(1, scrollY / 600));
    }

    // Travel distance: sized so tapes retract 100% past the viewport edges along their strip
    const travelDistance = Math.max(window.innerWidth * 1.95, 2700);

    // STRICT OPPOSITE-DIRECTION RETRACTION:
    // Move vector (dx, dy) is strictly collinear with the tape strip angle (cos(rad), sin(rad)).
    // Rotation remains fixed at cfg.angle so tape reels back purely along its length.
    tapes.forEach(({ el, cfg }) => {
      const rad = (cfg.angle * Math.PI) / 180;
      const move = cfg.dirSign * progress * travelDistance;
      const x = move * Math.cos(rad);
      const y = cfg.baseY + (move * Math.sin(rad));
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${cfg.angle}deg)`;
    });

    // Reveal top navigation bar as the tapes leave
    if (siteHeader && siteHeader.classList.contains('reveal-on-tape')) {
      const navProgress = Math.max(0, Math.min(1, (progress - 0.20) / 0.65));
      siteHeader.style.transform = `translate3d(0, ${(-100 * (1 - navProgress)).toFixed(1)}%, 0)`;
      siteHeader.style.opacity = navProgress.toFixed(2);
      siteHeader.style.pointerEvents = navProgress > 0.4 ? 'auto' : 'none';
    }

    ticking = false;
  }

  // Entrance animation on page load: tapes enter along their exact strip trajectories from diverse directions
  function playEntrance() {
    const currentScroll = window.pageYOffset || document.documentElement.scrollTop;
    if (currentScroll > 40) {
      // User refreshed while scrolled down, skip intro entrance
      updateTape();
      return;
    }

    isIntroAnimating = true;
    const travelDistance = Math.max(window.innerWidth * 1.6, 2200);

    // 1. Initial offscreen position strictly along each tape's strip trajectory
    tapes.forEach(({ el, cfg }) => {
      const rad = (cfg.angle * Math.PI) / 180;
      const startMove = cfg.dirSign * travelDistance;
      const startX = startMove * Math.cos(rad);
      const startY = cfg.baseY + (startMove * Math.sin(rad));
      el.style.transition = 'none';
      el.style.transform = `translate3d(${startX.toFixed(1)}px, ${startY.toFixed(1)}px, 0) rotate(${cfg.angle}deg)`;
      el.style.opacity = '0';
    });

    // 2. Staggered slam-in entrance along the strip
    tapes.forEach(({ el, cfg }, index) => {
      const delay = 60 + index * 95;
      setTimeout(() => {
        el.style.transition = 'transform 0.65s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.35s ease';
        el.style.transform = `translate3d(0px, ${cfg.baseY}px, 0) rotate(${cfg.angle}deg)`;
        el.style.opacity = '1';
      }, delay);
    });

    // 3. Once entrance animation finishes, hand control over to scroll scrubbing
    const totalDuration = 60 + (tapes.length * 95) + 700;
    setTimeout(() => {
      tapes.forEach(({ el }) => {
        el.style.transition = '';
      });
      isIntroAnimating = false;
      updateTape();
    }, totalDuration);
  }

  window.addEventListener('scroll', () => {
    if (isIntroAnimating) {
      // If user scrolls during intro, cancel intro instantly and scrub smoothly
      isIntroAnimating = false;
      tapes.forEach(({ el }) => { el.style.transition = ''; });
    }
    if (!ticking) {
      window.requestAnimationFrame(updateTape);
      ticking = true;
    }
  }, { passive: true });

  window.addEventListener('resize', () => {
    if (!ticking) {
      window.requestAnimationFrame(updateTape);
      ticking = true;
    }
  }, { passive: true });

  // Trigger entrance on initial load
  playEntrance();
}

/* --------------------------------------------------------------------------
   MOBILE NAVIGATION DRAWER
   -------------------------------------------------------------------------- */
function initMobileNav() {
  const toggleBtn = document.getElementById('mobileToggle');
  const drawer = document.getElementById('mobileDrawer');

  if (!toggleBtn || !drawer) return;

  toggleBtn.addEventListener('click', () => {
    const isOpen = drawer.classList.toggle('is-open');
    toggleBtn.classList.toggle('is-active', isOpen);
    toggleBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
  });

  // Close drawer on link click
  const drawerLinks = drawer.querySelectorAll('a');
  drawerLinks.forEach(link => {
    link.addEventListener('click', () => {
      drawer.classList.remove('is-open');
      toggleBtn.classList.remove('is-active');
      toggleBtn.setAttribute('aria-expanded', 'false');
    });
  });
}

/* --------------------------------------------------------------------------
   FAQ ACCORDION
   -------------------------------------------------------------------------- */
function initFaqAccordion() {
  const faqItems = document.querySelectorAll('.faq-item');
  if (!faqItems.length) return;

  faqItems.forEach(item => {
    const questionBtn = item.querySelector('.faq-question');
    if (!questionBtn) return;

    questionBtn.addEventListener('click', () => {
      const isOpen = item.classList.contains('is-open');
      
      // Close other open items
      faqItems.forEach(other => {
        if (other !== item) {
          other.classList.remove('is-open');
        }
      });

      item.classList.toggle('is-open', !isOpen);
    });
  });
}

/* --------------------------------------------------------------------------
   LIGHTBOX MODAL FOR GALLERY
   -------------------------------------------------------------------------- */
function initLightbox() {
  const galleryItems = document.querySelectorAll('.gallery-item');
  const modal = document.getElementById('lightboxModal');
  const lightboxImg = document.getElementById('lightboxImg');
  const closeBtn = document.getElementById('lightboxClose');

  if (!modal || !lightboxImg) return;

  galleryItems.forEach(item => {
    item.addEventListener('click', () => {
      const img = item.querySelector('img');
      if (img) {
        lightboxImg.src = img.src;
        lightboxImg.alt = img.alt || 'NexCell Event Photo';
        modal.classList.add('is-open');
      }
    });
  });

  const closeModal = () => {
    modal.classList.remove('is-open');
    lightboxImg.src = 'images/logo.png';
  };

  if (closeBtn) closeBtn.addEventListener('click', closeModal);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal.classList.contains('is-open')) {
      closeModal();
    }
  });
}

/* --------------------------------------------------------------------------
   REVIEWS: LIVE PREVIEW & INTERACTIVE STARS
   -------------------------------------------------------------------------- */
function initReviewLivePreview() {
  const form = document.getElementById('reviewForm');
  if (!form) return;

  const nameInput = document.getElementById('reviewName');
  const roleInput = document.getElementById('reviewRole');
  const textInput = document.getElementById('reviewText');
  const ratingInput = document.getElementById('reviewRating');
  const starBtns = document.querySelectorAll('.star-btn');

  // Preview elements
  const prevAuthor = document.getElementById('previewAuthor');
  const prevRole = document.getElementById('previewRole');
  const prevText = document.getElementById('previewText');
  const prevStars = document.getElementById('previewStars');

  // Interactive stars
  starBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const val = parseInt(btn.getAttribute('data-value') || '5', 10);
      if (ratingInput) ratingInput.value = val;

      starBtns.forEach(s => {
        const sVal = parseInt(s.getAttribute('data-value') || '0', 10);
        s.classList.toggle('selected', sVal <= val);
        s.textContent = sVal <= val ? '★' : '☆';
      });

      if (prevStars) {
        prevStars.textContent = '★'.repeat(val) + '☆'.repeat(5 - val);
      }
    });
  });

  // Real-time input binding
  if (nameInput && prevAuthor) {
    nameInput.addEventListener('input', () => {
      prevAuthor.textContent = nameInput.value.trim() || 'Your Name Here';
    });
  }

  if (roleInput && prevRole) {
    roleInput.addEventListener('input', () => {
      prevRole.textContent = roleInput.value.trim() || 'Student / Innovator';
    });
  }

  if (textInput && prevText) {
    textInput.addEventListener('input', () => {
      prevText.textContent = textInput.value.trim() ? `"${textInput.value.trim()}"` : '"Start typing below to see your review preview card in real-time..."';
    });
  }
}

/* --------------------------------------------------------------------------
   TEAM SEARCH & CATEGORY FILTERING
   -------------------------------------------------------------------------- */
function initTeamFilters() {
  const filterBtns = document.querySelectorAll('.filter-btn');
  const searchInput = document.getElementById('teamSearch');
  const cards = document.querySelectorAll('.team-card');

  if (!cards.length) return;

  let currentCategory = 'all';
  let currentSearch = '';

  function applyFilters() {
    cards.forEach(card => {
      const category = card.getAttribute('data-category') || 'member';
      const name = (card.querySelector('.team-name')?.textContent || '').toLowerCase();
      const role = (card.querySelector('.team-role')?.textContent || '').toLowerCase();
      
      const matchesCategory = (currentCategory === 'all') || (category === currentCategory);
      const matchesSearch = !currentSearch || name.includes(currentSearch) || role.includes(currentSearch);

      if (matchesCategory && matchesSearch) {
        card.style.display = 'flex';
      } else {
        card.style.display = 'none';
      }
    });
  }

  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      filterBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentCategory = btn.getAttribute('data-filter') || 'all';
      applyFilters();
    });
  });

  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      currentSearch = e.target.value.trim().toLowerCase();
      applyFilters();
    });
  }
}

/* --------------------------------------------------------------------------
   TILTED CARD COMPONENT (PORTED FROM REACT BITS JAVASCRIPT + CSS)
   -------------------------------------------------------------------------- */
const tcClamp = (value, min, max) => Math.min(max, Math.max(min, value));

const tcStep = (state, key, target, omega, zeta, dt) => {
  const velocity = `v${key}`;
  const steps = Math.max(1, Math.ceil(dt / (1 / 240)));
  const h = dt / steps;
  for (let index = 0; index < steps; index++) {
    state[velocity] += (omega * omega * (target - state[key]) - 2 * zeta * omega * state[velocity]) * h;
    state[key] += state[velocity] * h;
  }
  const settled = Math.abs(target - state[key]) < 0.001 && Math.abs(state[velocity]) < 0.01;
  if (settled) {
    state[key] = target;
    state[velocity] = 0;
  }
  return !settled;
};

// Generates role-specific brief for card back face
function getRoleBrief(role) {
  const r = (role || '').toLowerCase();
  if (r.includes('president') && !r.includes('vice')) {
    return 'Club President leading overall organizational strategy, flagship ideathons, venture incubation, and university alliances.';
  }
  if (r.includes('vice president')) {
    return 'Club Vice President coordinating internal operations, development tracks, team execution, and mentorship pipelines.';
  }
  if (r.includes('treasurer')) {
    return 'Treasurer managing club finance, event budgets, prize allocations, sponsor funds, and financial logistics.';
  }
  if (r.includes('lead') || r.includes('head')) {
    return `${role} spearheading core initiatives, student mentorship, and delivery of high-impact campus projects.`;
  }
  if (r.includes('developer') || r.includes('tech') || r.includes('engineer')) {
    return 'Technical builder architecting software infrastructure, digital portals, hackathon tools, and venture MVPs.';
  }
  if (r.includes('design') || r.includes('creative') || r.includes('media')) {
    return 'Creative builder shaping brutalist brand design, user interfaces, media assets, and storytelling.';
  }
  if (r.includes('growth') || r.includes('operations')) {
    return 'Operations contributor driving campus community engagement, event execution, and speaker sessions.';
  }
  return `Core Member (${role}) active in student entrepreneurship, rapid prototyping, and startup acceleration at NexCell.`;
}

function initTiltedCards() {
  const cards = document.querySelectorAll('.team-card');
  if (!cards.length) return;

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const coarse = window.matchMedia('(hover: none) and (pointer: coarse)').matches;

  cards.forEach((card, index) => {
    if (card.dataset.tiltedInit) return;
    card.dataset.tiltedInit = 'true';
    card.classList.add('tilted-card');

    // Props configuration based on React Bits specification (reduced tilt & glare removed)
    const config = {
      amplitude: 6.5,      // Reduced tilt amplitude from 14deg to 6.5deg
      scale: 1.02,         // Subtle, elegant lift
      smoothness: 0.65,    // Smooth damping
      glare: 0,            // Glare completely removed
      shadow: 0.35,        // Soft shadow
      parallax: 0.4,       // Subtle parallax
      showTooltip: true,   // Tooltip pill enabled
      gyroscope: true
    };

    // Extract caption info from existing member DOM
    const name = card.querySelector('.team-name')?.textContent?.trim() || '';
    const role = card.querySelector('.team-role')?.textContent?.trim() || '';
    const captionText = role ? `${name} ✦ ${role}` : name;

    // Create shadow element
    const shadow = document.createElement('div');
    shadow.className = 'tilted-card__shadow';
    shadow.setAttribute('aria-hidden', 'true');

    // Create 3D body element
    const body = document.createElement('div');
    body.className = 'tilted-card__body';

    // FRONT FACE: transfer existing children into it
    const front = document.createElement('div');
    front.className = 'tilted-card__face tilted-card__front';

    while (card.firstChild) {
      front.appendChild(card.firstChild);
    }

    const frontRim = document.createElement('span');
    frontRim.className = 'tilted-card__rim';
    frontRim.setAttribute('aria-hidden', 'true');
    front.appendChild(frontRim);

    // BACK FACE: role, small content brief & flip hint
    const back = document.createElement('div');
    back.className = 'tilted-card__face tilted-card__back';
    back.setAttribute('aria-hidden', 'true');
    back.innerHTML = `
      <div class="card-back-header">
        <span class="badge-brutal badge-yellow" style="font-size: 0.72rem;">NEXCELL CREW</span>
        <span class="badge-brutal badge-black" style="font-size: 0.72rem;">#${String(index + 1).padStart(2, '0')}</span>
      </div>
      <div class="card-back-body">
        <div class="card-back-icon"><span>⚡</span></div>
        <h3 class="card-back-name">${name}</h3>
        <div class="card-back-role-pill">ROLE: ${role}</div>
        <div class="card-back-desc-box">
          <div class="desc-label">MEMBER BRIEF &amp; FOCUS</div>
          <p class="desc-text">${getRoleBrief(role)}</p>
        </div>
      </div>
      <div class="card-back-footer">
        <div class="card-back-flip-pill">↺ CLICK TO FLIP BACK</div>
      </div>
    `;

    const backRim = document.createElement('span');
    backRim.className = 'tilted-card__rim';
    backRim.setAttribute('aria-hidden', 'true');
    back.appendChild(backRim);

    body.appendChild(front);
    body.appendChild(back);

    // Create caption tooltip tag
    const caption = document.createElement('figcaption');
    caption.className = 'tilted-card__caption';
    caption.textContent = captionText;

    card.appendChild(shadow);
    card.appendChild(body);
    card.appendChild(caption);

    // Physics state including 3D flip spring
    let isFlipped = false;
    const state = {
      rx: 0, vrx: 0, ry: 0, vry: 0,
      lift: 0, vlift: 0, ty: 0, vty: 0,
      flip: 0, vflip: 0,
      press: 0, vpress: 0, tip: 0, vtip: 0,
      shown: 0, vshown: 0, tx: 0, tyy: 0
    };
    const pointer = { nx: 0, ny: 0, x: 0, y: 0, inside: false, mouse: false, vx: 0, last: 0 };
    const press = { active: false, x: 0, y: 0, moved: false };
    const tilt = { gamma: 0, beta: 0, baseGamma: 0, baseBeta: 0, calibrated: false, live: false };
    let raf = 0;
    let last = 0;
    let visible = true;

    const frame = now => {
      raf = 0;
      const dt = tcClamp((now - last) / 1000 || 0, 0, 0.05);
      last = Math.max(last, now);
      let busy = false;

      const amplitude = config.amplitude * (reduced ? 0.3 : 1);
      const hovering = pointer.inside && pointer.mouse;
      const touching = press.active && !pointer.mouse;
      const following = hovering || touching;

      let inputX = 0;
      let inputY = 0;
      if (following) {
        inputX = pointer.nx;
        inputY = pointer.ny;
      } else if (tilt.live && config.gyroscope) {
        inputX = tcClamp((tilt.gamma - tilt.baseGamma) / 22, -1, 1);
        inputY = tcClamp((tilt.beta - tilt.baseBeta) / 22, -1, 1);
        tilt.baseGamma += (tilt.gamma - tilt.baseGamma) * (1 - Math.exp(-dt / 4));
        tilt.baseBeta += (tilt.beta - tilt.baseBeta) * (1 - Math.exp(-dt / 4));
        busy = true;
      }

      const omega = 20 * Math.pow(0.2, config.smoothness);
      const zeta = 1 - 0.3 * config.smoothness;
      const lifted = hovering || touching ? 1 : 0;

      busy = tcStep(state, 'rx', -inputY * amplitude, omega, zeta, dt) || busy;
      busy = tcStep(state, 'ry', inputX * amplitude, omega, zeta, dt) || busy;
      busy = tcStep(state, 'ty', 0, omega * 0.8, 0.9, dt) || busy;
      busy = tcStep(state, 'lift', lifted, omega, Math.max(zeta, 0.85), dt) || busy;
      busy = tcStep(state, 'flip', isFlipped ? 180 : 0, reduced ? 18 : 9.5, 0.72, dt) || busy;
      busy = tcStep(state, 'press', press.active && !press.moved ? 1 : 0, 26, 0.8, dt) || busy;

      const active = lifted > 0 || state.lift > 0.01;
      if (active !== card.hasAttribute('data-active')) card.toggleAttribute('data-active', active);

      const scale = 1 + (config.scale - 1) * state.lift - 0.02 * state.press;
      const rx = state.rx;
      const ry = state.ry;
      const currentFlip = state.flip;
      const radiansX = (rx * Math.PI) / 180;
      const radiansY = (ry * Math.PI) / 180;

      body.style.transform = `translate3d(0, ${state.ty.toFixed(2)}px, 0) rotateX(${rx.toFixed(3)}deg) rotateY(${(ry + currentFlip).toFixed(3)}deg) scale(${scale.toFixed(4)})`;
      body.style.setProperty('--tc-px', (Math.sin(radiansY) * config.parallax).toFixed(4));
      body.style.setProperty('--tc-py', (-Math.sin(radiansX) * config.parallax).toFixed(4));

      const reach = Math.max(amplitude, 1);
      body.style.setProperty('--tc-gx', `${(50 + (ry / reach) * 46).toFixed(2)}%`);
      body.style.setProperty('--tc-gy', `${(50 - (rx / reach) * 46).toFixed(2)}%`);
      const energy = Math.min(1, Math.hypot(rx, ry) / reach);
      body.style.setProperty('--tc-glare', (config.glare * Math.max(state.lift, energy)).toFixed(3));

      // Dynamic soft shadow tracking with flip turn factor
      const turn = Math.abs(Math.cos((state.flip * Math.PI) / 180));
      const strength = config.shadow;
      const offsetX = -Math.sin(radiansY) * 20;
      const offsetY = 10 + 16 * state.lift + Math.sin(radiansX) * 16;
      const spread = scale * (0.88 + 0.04 * state.lift);
      shadow.style.transform = `translate3d(${offsetX.toFixed(2)}px, ${offsetY.toFixed(2)}px, 0) scale(${(spread * (0.2 + 0.8 * turn)).toFixed(4)}, ${spread.toFixed(4)})`;
      shadow.style.opacity = (strength * (0.6 + 0.4 * state.lift)).toFixed(3);

      // Tooltip caption tracking & swinging (ONLY show on front face; NEVER show after flipping)
      const show = config.showTooltip && hovering && !isFlipped ? 1 : 0;
      busy = tcStep(state, 'shown', show, 20, 1, dt) || busy;
      const follow = 1 - Math.exp(-dt / 0.035);
      state.tx += (pointer.x - state.tx) * follow;
      state.tyy += (pointer.y - state.tyy) * follow;
      if (Math.abs(pointer.x - state.tx) + Math.abs(pointer.y - state.tyy) > 0.2) busy = true;
      pointer.vx *= Math.exp(-dt / 0.08);
      busy = tcStep(state, 'tip', reduced ? 0 : tcClamp(-pointer.vx * 0.012, -14, 14), 18, 0.62, dt) || busy;
      caption.style.transform = `translate3d(${state.tx.toFixed(1)}px, ${state.tyy.toFixed(1)}px, 0) rotate(${state.tip.toFixed(2)}deg)`;
      caption.style.opacity = (!isFlipped && show) ? Math.max(0, state.shown).toFixed(3) : '0';

      if (busy && visible) raf = requestAnimationFrame(frame);
    };

    const wake = () => {
      if (raf || !visible) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };

    const locate = event => {
      const rect = card.getBoundingClientRect();
      return {
        x: event.clientX - rect.left,
        y: event.clientY - rect.top,
        width: Math.max(1, rect.width),
        height: Math.max(1, rect.height)
      };
    };

    const track = event => {
      const spot = locate(event);
      const now = performance.now();
      const elapsed = Math.max(8, now - (pointer.last || now - 16)) / 1000;
      const dx = spot.x - pointer.x;
      pointer.vx += (dx / elapsed - pointer.vx) * 0.5;
      pointer.last = now;
      pointer.x = spot.x;
      pointer.y = spot.y;
      pointer.nx = tcClamp((spot.x - spot.width / 2) / (spot.width / 2), -1, 1);
      pointer.ny = tcClamp((spot.y - spot.height / 2) / (spot.height / 2), -1, 1);
    };

    card.addEventListener('pointerenter', event => {
      pointer.inside = true;
      pointer.mouse = event.pointerType === 'mouse' || event.pointerType === 'pen';
      const spot = locate(event);
      pointer.x = spot.x;
      pointer.y = spot.y;
      state.tx = spot.x;
      state.tyy = spot.y;
      pointer.vx = 0;
      track(event);
      wake();
    });

    card.addEventListener('pointermove', event => {
      pointer.mouse = event.pointerType === 'mouse' || event.pointerType === 'pen';
      if (!pointer.inside && pointer.mouse) {
        pointer.inside = true;
        const spot = locate(event);
        pointer.x = spot.x;
        pointer.y = spot.y;
        state.tx = spot.x;
        state.tyy = spot.y;
        pointer.vx = 0;
      }
      track(event);
      if (press.active && Math.hypot(event.clientX - press.x, event.clientY - press.y) > 6) {
        press.moved = true;
      }
      wake();
    });

    card.addEventListener('pointerleave', () => {
      pointer.inside = false;
      pointer.vx = 0;
      state.shown = 0;
      caption.style.opacity = '0';
      wake();
    });

    card.addEventListener('pointerdown', event => {
      press.active = true;
      press.moved = false;
      press.x = event.clientX;
      press.y = event.clientY;
      pointer.mouse = event.pointerType === 'mouse' || event.pointerType === 'pen';
      if (!pointer.mouse) {
        pointer.inside = true;
        track(event);
      }
      wake();
    });

    window.addEventListener('pointerup', event => {
      if (!press.active) return;
      press.active = false;
      if (event.pointerType !== 'mouse' && event.pointerType !== 'pen') pointer.inside = false;
      wake();
    }, { passive: true });

    window.addEventListener('pointercancel', () => {
      press.active = false;
      press.moved = true;
      pointer.inside = false;
      wake();
    }, { passive: true });

    // Flip card on click (ignoring social links & drag)
    card.addEventListener('click', event => {
      if (event.target.closest('a')) return;
      if (press.moved) return;
      isFlipped = !isFlipped;
      card.setAttribute('data-flipped', isFlipped ? 'true' : 'false');
      back.setAttribute('aria-hidden', isFlipped ? 'false' : 'true');
      front.setAttribute('aria-hidden', isFlipped ? 'true' : 'false');
      // Completely dismiss hover tooltip after flipping
      state.shown = 0;
      caption.style.opacity = '0';
      wake();
    });

    // Keyboard support for flipping
    card.setAttribute('tabindex', '0');
    card.setAttribute('role', 'button');
    card.setAttribute('aria-label', `${name} - ${role}. Click to flip card.`);
    card.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        isFlipped = !isFlipped;
        card.setAttribute('data-flipped', isFlipped ? 'true' : 'false');
        back.setAttribute('aria-hidden', isFlipped ? 'false' : 'true');
        front.setAttribute('aria-hidden', isFlipped ? 'true' : 'false');
        state.shown = 0;
        caption.style.opacity = '0';
        wake();
      }
    });

    // Gyroscope orientation
    window.addEventListener('deviceorientation', event => {
      if (event.gamma == null || event.beta == null) return;
      tilt.gamma = event.gamma;
      tilt.beta = event.beta;
      if (!tilt.calibrated) {
        tilt.baseGamma = event.gamma;
        tilt.baseBeta = event.beta;
        tilt.calibrated = true;
      }
      tilt.live = coarse;
      wake();
    });

    // Observer to pause RAF when out of viewport
    const observer = new IntersectionObserver(entries => {
      visible = entries.some(entry => entry.isIntersecting);
      wake();
    });
    observer.observe(card);
  });
}

/* --------------------------------------------------------------------------
   NAVIGATION SCROLL-SPY & CURRENT PAGE HIGHLIGHTING
   -------------------------------------------------------------------------- */
function initNavigationHighlight() {
  const siteHeader = document.getElementById('siteHeader') || document.querySelector('.site-header');
  const navLinks = document.querySelectorAll('.site-header .nav-link');
  const sections = Array.from(document.querySelectorAll('.scroll-page[data-section]'));

  if (!navLinks.length) return;

  // Standalone multi-page fallback: match current filename
  if (!sections.length) {
    const currentFile = window.location.pathname.split('/').pop() || 'index.html';
    navLinks.forEach(link => {
      const hrefFile = (link.getAttribute('href') || '').split('#')[0];
      const isMatch = hrefFile === currentFile;
      link.classList.toggle('active', isMatch);
      if (isMatch) {
        link.setAttribute('aria-current', 'page');
      } else {
        link.removeAttribute('aria-current');
      }
    });
    return;
  }

  let currentActiveId = '';
  let scrollTargetLock = null;
  let lockTimeout = null;
  let ticking = false;

  function setActiveNav(sectionId) {
    if (!sectionId || sectionId === currentActiveId) return;
    currentActiveId = sectionId;

    navLinks.forEach(link => {
      const target = link.getAttribute('data-section') || (link.getAttribute('href') || '').replace(/^#/, '');
      const isMatch = target === sectionId;
      link.classList.toggle('active', isMatch);
      if (isMatch) {
        link.setAttribute('aria-current', 'page');
      } else {
        link.removeAttribute('aria-current');
      }
    });
  }

  function clearLock() {
    scrollTargetLock = null;
    if (lockTimeout) {
      clearTimeout(lockTimeout);
      lockTimeout = null;
    }
  }

  function updateActiveSection() {
    ticking = false;

    const scrollY = window.pageYOffset || document.documentElement.scrollTop;
    const docHeight = document.documentElement.scrollHeight;
    const winHeight = window.innerHeight;
    const headerHeight = siteHeader ? siteHeader.offsetHeight : 80;

    // Trigger highlight as soon as a section reaches the upper-middle of the viewport
    const triggerOffset = Math.max(headerHeight + 90, winHeight * 0.45);

    let activeId = sections[0].getAttribute('data-section');
    if (winHeight + scrollY >= docHeight - 60) {
      activeId = sections[sections.length - 1].getAttribute('data-section');
    } else {
      for (const section of sections) {
        const rect = section.getBoundingClientRect();
        if (rect.top <= triggerOffset) {
          activeId = section.getAttribute('data-section');
        } else {
          break;
        }
      }
    }

    // While programmatic smooth scroll is still travelling, keep clicked nav highlighted
    if (scrollTargetLock) {
      if (activeId === scrollTargetLock) {
        clearLock();
      } else {
        setActiveNav(scrollTargetLock);
        return;
      }
    }

    setActiveNav(activeId);
  }

  // Smooth scrolling for internal #home and section links
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', (e) => {
      const hash = anchor.getAttribute('href');
      if (!hash || hash === '#') return;

      if (hash === '#home') {
        e.preventDefault();
        scrollTargetLock = 'home';
        clearTimeout(lockTimeout);
        lockTimeout = setTimeout(clearLock, 950);
        setActiveNav('home');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        if (history.replaceState) history.replaceState(null, '', '#home');
        return;
      }

      const targetEl = document.querySelector(hash);
      if (targetEl) {
        const sectionEl = targetEl.closest('.scroll-page[data-section]');
        if (sectionEl) {
          const targetId = sectionEl.getAttribute('data-section');
          scrollTargetLock = targetId;
          clearTimeout(lockTimeout);
          lockTimeout = setTimeout(clearLock, 950);
          setActiveNav(targetId);
        }
      }
    });
  });

  // Cancel smooth-scroll lock immediately if the user scrolls manually
  window.addEventListener('wheel', clearLock, { passive: true });
  window.addEventListener('touchstart', clearLock, { passive: true });

  window.addEventListener('scroll', () => {
    if (!ticking) {
      window.requestAnimationFrame(updateActiveSection);
      ticking = true;
    }
  }, { passive: true });

  window.addEventListener('resize', () => {
    if (!ticking) {
      window.requestAnimationFrame(updateActiveSection);
      ticking = true;
    }
  }, { passive: true });

  // Initial sync on load
  updateActiveSection();
}

/* --------------------------------------------------------------------------
   INK BLEED THEME CHANGER (LIGHT / DARK MODE)
   Ported from codemure-official/ink-bleed-theme-changer
   -------------------------------------------------------------------------- */
function initInkBleedThemeChanger() {
  const root = document.documentElement;
  const toggleBtn = document.getElementById('theme-toggle');
  const STORAGE_KEY = 'nexcell-theme';
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  // Stagger the 8 sun rays like ink sweeping around the dial
  if (toggleBtn) {
    const rays = toggleBtn.querySelectorAll('.theme-toggle__rays line');
    rays.forEach((ray, i) => {
      ray.style.transitionDelay = `${i * 35}ms`;
    });
  }

  function getTheme() {
    return root.dataset.theme === 'dark' ? 'dark' : 'light';
  }

  function otherTheme(theme) {
    return theme === 'dark' ? 'light' : 'dark';
  }

  function applyTheme(theme) {
    root.dataset.theme = theme;
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch (e) {}
    if (toggleBtn) {
      const isDark = theme === 'dark';
      toggleBtn.setAttribute('aria-pressed', String(isDark));
      toggleBtn.setAttribute('aria-label', isDark ? 'Switch to light mode' : 'Switch to dark mode');
    }
  }

  // Sync initial ARIA state
  applyTheme(getTheme());

  // ---------- Seeded Perlin Gradient Noise (from Codemure noiseTexture.ts & shaders.ts) ----------
  const NOISE_CELLS = 32;

  function mulberry32(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function makeNoiseChannel(rand) {
    const len = NOISE_CELLS * NOISE_CELLS;
    const gx = new Float32Array(len);
    const gy = new Float32Array(len);
    for (let i = 0; i < len; i++) {
      const angle = rand() * Math.PI * 2;
      gx[i] = Math.cos(angle);
      gy[i] = Math.sin(angle);
    }
    const fade = t => t * t * t * (t * (t * 6 - 15) + 10);
    return (x, y) => {
      const cx = Math.floor(x);
      const cy = Math.floor(y);
      const fx = x - cx;
      const fy = y - cy;
      const u = fade(fx);
      const v = fade(fy);

      const x0 = ((cx % NOISE_CELLS) + NOISE_CELLS) % NOISE_CELLS;
      const y0 = ((cy % NOISE_CELLS) + NOISE_CELLS) % NOISE_CELLS;
      const x1 = (x0 + 1) % NOISE_CELLS;
      const y1 = (y0 + 1) % NOISE_CELLS;

      const i00 = y0 * NOISE_CELLS + x0;
      const i10 = y0 * NOISE_CELLS + x1;
      const i01 = y1 * NOISE_CELLS + x0;
      const i11 = y1 * NOISE_CELLS + x1;

      const n00 = gx[i00] * fx + gy[i00] * fy;
      const n10 = gx[i10] * (fx - 1) + gy[i10] * fy;
      const n01 = gx[i01] * fx + gy[i01] * (fy - 1);
      const n11 = gx[i11] * (fx - 1) + gy[i11] * (fy - 1);

      const nx0 = n00 + (n10 - n00) * u;
      const nx1 = n01 + (n11 - n01) * u;
      return Math.max(-1, Math.min(1, (nx0 + (nx1 - nx0) * v) * 1.45));
    };
  }

  const rand = mulberry32(0x1b1eed);
  const gnoise = makeNoiseChannel(rand);
  const gnoise2 = makeNoiseChannel(rand);

  const clampVal = (v, min, max) => Math.min(max, Math.max(min, v));
  const smoothstep = (e0, e1, x) => {
    const t = clampVal((x - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  };
  const power3Out = t => 1 - Math.pow(1 - t, 3);

  function fbm3(x, y) {
    let s = 0, a = 0.5;
    for (let i = 0; i < 3; i++) {
      s += a * gnoise(x, y);
      const nx = (0.8 * x - 0.6 * y) * 2.03 + 17.13;
      const ny = (0.6 * x + 0.8 * y) * 2.03 + 17.13;
      x = nx;
      y = ny;
      a *= 0.5;
    }
    return s / 0.875;
  }

  function fbm4(x, y) {
    let s = 0, a = 0.5;
    for (let i = 0; i < 4; i++) {
      s += a * gnoise(x, y);
      const nx = (0.8 * x - 0.6 * y) * 2.03 + 17.13;
      const ny = (0.6 * x + 0.8 * y) * 2.03 + 17.13;
      x = nx;
      y = ny;
      a *= 0.5;
    }
    return s / 0.9375;
  }

  // Spread constants matching Codemure inkTransition.ts & shaders.ts
  const SPREAD = { growth: 0.7, cleanupFrom: 0.45, cleanupReach: 0.4, cleanupPow: 2 };
  const A_LOBE = 0.22;
  const A_BLOB = 0.20;
  const A_SUM = A_LOBE + A_BLOB;
  const TENDRIL_REACH = 0.26;
  const FIBRE_PX = 2.0;
  const DURATION_MS = 1200;

  function buildInkKeyframes(center, maxDist, seed) {
    const vw = document.documentElement.clientWidth || window.innerWidth;
    const vh = document.documentElement.clientHeight || window.innerHeight;
    const ref = Math.max(vw, vh);
    const cosSeed = Math.cos(seed.angle);
    const sinSeed = Math.sin(seed.angle);

    const FRAMES = 44;
    const POINTS = 180;
    const keyframes = [];

    for (let f = 0; f < FRAMES; f++) {
      const linear = f / (FRAMES - 1);
      const progress = power3Out(linear);
      const R = progress * maxDist * SPREAD.growth;
      const ramp = Math.max(0, (linear - SPREAD.cleanupFrom) / (1 - SPREAD.cleanupFrom));
      const cleanup =
        Math.pow(ramp, SPREAD.cleanupPow) * maxDist * SPREAD.cleanupReach +
        Math.max(0, (linear - 0.96) / 0.04) * maxDist;

      const t = linear * 1.4;
      const coords = [];

      for (let i = 0; i < POINTS; i++) {
        const theta = (i / POINTS) * Math.PI * 2;
        const ux = Math.cos(theta);
        const uy = Math.sin(theta);

        // Rotated unit direction
        const dirX = ux * cosSeed - uy * sinSeed;
        const dirY = ux * sinSeed + uy * cosSeed;

        // Direction-only anisotropic lobes
        const lqx = dirX * 0.9 + seed.y * 0.37 + 0.06 * t;
        const lqy = dirY * 0.9 + seed.x * 0.37 + 0.06 * t;
        const lobes = gnoise(lqx, lqy) * 0.75 + gnoise(lqx * 2.1 + 9.1, lqy * 2.1 + 9.1) * 0.25;

        const approxR = R * (1 + A_LOBE * lobes);
        const px = (ux * approxR) / ref;
        const py = (uy * approxR) / ref;

        // Domain warp evolving over time so the edge boils organically
        const qx = px * 2.4 + seed.x;
        const qy = py * 2.4 + seed.y;
        const wx = fbm3(qx, qy + 0.31 * t);
        const wy = fbm3(qx + 5.2 - 0.27 * t, qy + 1.3);

        const blob = fbm4(qx + 2.3 * wx + 0.12 * t, qy + 2.3 * wy - 0.08 * t);
        const reach = clampVal(1 + A_LOBE * 1.6 * lobes + A_BLOB * 1.5 * blob, 1 - A_SUM, 1 + A_SUM);

        // Curling ink tendrils extending outward along ridged FBM zero-lines
        const gate = smoothstep(-0.35, 0.4, fbm3(dirX * 1.6 + seed.x * 0.61 + 3.7, dirY * 1.6 + seed.y * 0.61 + 3.7));
        const tqx = dirX * 2.2 + (approxR / ref) * 2.6 + 1.2 * wx + seed.x * 1.7;
        const tqy = dirY * 2.2 - (approxR / ref) * 1.9 + 1.2 * wy + seed.y * 1.7 + 0.18 * t;
        const n = fbm3(tqx, tqy);
        const ridge = 1 - smoothstep(0, 0.24, Math.abs(n));
        const lenN = gnoise(dirX * 3.1 + seed.x * 0.43 + 0.1 * t, dirY * 3.1 + seed.y * 0.43 + 0.1 * t) * 0.5 + 0.5;
        const tendrilBoost = TENDRIL_REACH * R * gate * (0.35 + 0.65 * lenN) * ridge;

        // Subtle screen-space paper-fibre edge feather
        const fibre = gnoise2(ux * 6.0 + seed.x * 13.0, uy * 6.0 + seed.y * 13.0) * FIBRE_PX;

        const rTheta = Math.max(0, R * reach + tendrilBoost + fibre + cleanup);
        const vx = center.x + ux * rTheta;
        const vy = center.y + uy * rTheta;
        coords.push(`${vx.toFixed(1)}px ${vy.toFixed(1)}px`);
      }

      keyframes.push({ clipPath: `polygon(${coords.join(',')})` });
    }

    return keyframes;
  }

  let cssFadeTimer = 0;
  let activeTransition = null;

  function crossFadeFallback(to) {
    root.classList.add('theme-fade');
    root.style.setProperty('--theme-fade', '0.45s');
    applyTheme(to);
    clearTimeout(cssFadeTimer);
    cssFadeTimer = window.setTimeout(() => {
      root.classList.remove('theme-fade');
    }, 500);
  }

  function getDefaultOrigin() {
    if (toggleBtn) {
      const r = toggleBtn.getBoundingClientRect();
      if (r.width > 0 && r.bottom > 0 && r.top < window.innerHeight) {
        return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      }
    }
    return { x: window.innerWidth / 2, y: window.innerHeight / 2 };
  }

  function toggleTheme(point) {
    const to = otherTheme(getTheme());

    if (reducedMotion.matches || typeof document.startViewTransition !== 'function') {
      crossFadeFallback(to);
      return;
    }

    if (activeTransition && typeof activeTransition.skipTransition === 'function') {
      try { activeTransition.skipTransition(); } catch (e) {}
    }

    const origin = point || getDefaultOrigin();
    const w = document.documentElement.clientWidth || window.innerWidth;
    const h = document.documentElement.clientHeight || window.innerHeight;
    const maxDist = Math.max(
      Math.hypot(origin.x, origin.y),
      Math.hypot(w - origin.x, origin.y),
      Math.hypot(origin.x, h - origin.y),
      Math.hypot(w - origin.x, h - origin.y)
    ) + 6;

    const seed = {
      x: Math.random() * 64 - 32,
      y: Math.random() * 64 - 32,
      angle: Math.random() * Math.PI * 2
    };

    const keyframes = buildInkKeyframes(origin, maxDist, seed);

    try {
      const vt = document.startViewTransition(() => {
        applyTheme(to);
      });
      activeTransition = vt;

      vt.ready.then(() => {
        root.animate(keyframes, {
          duration: DURATION_MS,
          easing: 'linear',
          pseudoElement: '::view-transition-new(root)',
          fill: 'both'
        });
      }).catch(() => {});

      vt.finished.finally(() => {
        if (activeTransition === vt) activeTransition = null;
      });
    } catch (err) {
      crossFadeFallback(to);
    }
  }

  if (toggleBtn) {
    toggleBtn.addEventListener('click', e => {
      const origin = e.detail === 0 ? undefined : { x: e.clientX, y: e.clientY };
      toggleTheme(origin);
    });
  }

  // Global keyboard shortcut: press 'T' to toggle Ink Bleed theme
  const TEXT_ENTRY = 'input, textarea, select, [contenteditable="true"]';
  window.addEventListener('keydown', e => {
    if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.target instanceof Element && e.target.closest(TEXT_ENTRY)) return;
    if (e.key.toLowerCase() === 't') {
      e.preventDefault();
      toggleTheme();
    }
  });
}

