/* ============================================================
   Karan & Navya — Velora invitation
   Intro (tap to open) · Hero (the film) · Music

   THE HERO, IN ONE LINE
   hero.mp4 loops silently behind the couple's names. It is muted, so it
   needs no user activation, and its poster frame holds the scene while it
   buffers.
   ============================================================ */

const CFG = { reducedMotion: false, gsap: false, phone: false };

/* The moment the countdown runs to: Varmala, 7:30 pm on 20 February.
   `mo` is a JS month index, so 1 is February. Built with the plain
   Date constructor rather than an ISO string: it resolves in the
   guest's own clock. */
const WEDDING = { y: 2027, mo: 1, d: 20, h: 19, min: 30 };

/* Only the tap's TRAILING events carry user activation on Android Chrome —
   a pointerdown alone is not enough to start audio. */
const RETRY_EVENTS = ['pointerup', 'touchend', 'click', 'keydown'];

/* html keeps scrollbar-gutter:stable (see style.css) so the intro's scroll
   lock never shunts the page sideways when it releases — but that permanently
   shrinks html's own content box by the gutter's width, and body (100% of
   it) inherited the shrink, so every full-bleed section stopped short of the
   true edge. No CSS unit reports a reserved gutter's size, so it is measured
   here and handed to body as a custom property it adds back. Runs before
   first paint and again on resize/orientation change, since the gutter is
   0 on mobile's overlay scrollbar but real on a desktop window resize. */
function setGutterWidth() {
  /* Reset first: body's own width already reads back the LAST --gutter-w
     this function applied, so measuring against that stale value without
     zeroing it out first would shrink the reading a little more on every
     call and cancel the fix out after a couple of resizes. */
  document.documentElement.style.setProperty('--gutter-w', '0px');
  void document.body.offsetWidth;
  const gap = document.documentElement.clientWidth - document.body.getBoundingClientRect().width;
  document.documentElement.style.setProperty('--gutter-w', Math.max(0, gap) + 'px');
}
setGutterWidth();
/* A second pass once everything (fonts, the intro's video) has actually
   settled — the very first measurement can land before the scrollbar
   gutter the browser reserves has been laid out, which reads as no gap
   at all and leaves the strip showing until the next resize. */
window.addEventListener('load', setGutterWidth, { passive: true });
window.addEventListener('resize', setGutterWidth, { passive: true });

document.addEventListener('DOMContentLoaded', () => {
  CFG.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  CFG.gsap = typeof window.gsap !== 'undefined';
  /* THE SAME 599px THE STYLESHEET CUTS AT. Everything below that line is a
     memory measure — see the "PHONE — the lightweight cut" block in
     style.css for what went wrong and why. Keep the two breakpoints
     identical: the CSS and the markup swap the ground and the card to their
     720 copies here, and they have to swap together. */
  CFG.phone = window.matchMedia('(max-width: 599px)').matches;

  initMusic();
  initIntro();
  initHero();
  initInvite();
  initPetals();
  initEvents();
  initEventFilms();
  initWardrobe();
  initMeetCouple();
  initBlessings();
  initRsvp();
  initMaps();
  initCountdownSection();
});


/* ============================================================
   MUSIC
   The score starts on the intro tap — the one gesture the page is
   guaranteed. The control itself is brought in later, with the hero.
============================================================ */
let bgAudio = null;
let musicBtn = null;
let musicFailed = false;
let musicStarted = false;
let awayPaused = false;

function setMusicState(playing) {
  if (!musicBtn) return;
  musicBtn.classList.toggle('is-muted', !playing);
  musicBtn.setAttribute('aria-label', playing ? 'Mute music' : 'Play music');
}

/* Idempotent. The control belongs to the invitation, not to the opening
   film, so it is brought in with the hero even though the score itself
   started back on the tap. */
function showMusicControl() {
  if (!musicBtn || musicFailed) return;
  musicBtn.hidden = false;
  setMusicState(!!(bgAudio && !bgAudio.paused));
  window.requestAnimationFrame(() => musicBtn.classList.add('is-ready'));
}

function initMusic() {
  bgAudio = document.getElementById('bgMusic');
  musicBtn = document.getElementById('musicBtn');
  if (!bgAudio || !musicBtn) return;

  musicBtn.addEventListener('click', () => {
    if (bgAudio.paused) {
      try { bgAudio.muted = false; bgAudio.volume = 1; } catch (_) {}
      const p = bgAudio.play();
      if (p && p.catch) p.catch(() => {});
      setMusicState(true);
    } else {
      bgAudio.pause();
      setMusicState(false);
    }
  });

  /* No track supplied yet: the file 404s, and rather than leave a dead
     control on the painting we take it off the page entirely.
     The <audio> carries its src in the markup, so it starts loading while
     the document is still parsing and can FAIL BEFORE this listener is
     attached — the event is long gone by DOMContentLoaded and the control
     would sit there dead. So the state is read once up front as well as
     listened for. */
  const failMusic = () => {
    musicFailed = true;
    if (musicBtn) { musicBtn.hidden = true; musicBtn.classList.remove('is-ready'); }
  };
  bgAudio.addEventListener('error', failMusic, { once: true });
  if (bgAudio.error || bgAudio.networkState === HTMLMediaElement.NETWORK_NO_SOURCE) failMusic();

  /* background-tab etiquette — never override a manual pause */
  const pauseAway = () => {
    if (!bgAudio || bgAudio.paused) return;
    awayPaused = true;
    bgAudio.pause();
  };
  const resumeBack = () => {
    if (!awayPaused || !bgAudio) return;
    awayPaused = false;
    const p = bgAudio.play();
    if (p && p.catch) p.catch(() => {});
  };
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pauseAway(); else resumeBack();
  });
  window.addEventListener('pagehide', pauseAway);
  window.addEventListener('pageshow', resumeBack);
}

function cleanupMusicRetry() {
  RETRY_EVENTS.forEach((ev) => document.removeEventListener(ev, retryBgMusic));
}
function retryBgMusic() {
  cleanupMusicRetry();
  musicStarted = false;
  startBgMusic();
}

/* Start the soundtrack from the beginning. Idempotent. On rejection, arm
   one-shot listeners on the trailing gesture events so the SAME tap (or the
   next one) recovers — this is the Android Chrome path. */
function startBgMusic() {
  if (!bgAudio || musicFailed || musicStarted) return;
  if (!bgAudio.paused) { musicStarted = true; return; }
  musicStarted = true;
  try { bgAudio.muted = false; bgAudio.volume = 1; bgAudio.currentTime = 0; } catch (_) {}
  const p = bgAudio.play();
  if (p && p.catch) {
    p.catch(() => {
      musicStarted = false;
      cleanupMusicRetry();   // never double-arm
      RETRY_EVENTS.forEach((ev) => document.addEventListener(ev, retryBgMusic, { passive: true }));
    });
  }
  setMusicState(true);
}


/* ============================================================
   SECTION 1 — INTRO  (tap to open)
   Full-screen overlay over intro.mp4. The film is ALWAYS silent — the tap
   starts the website's own score under it — and an ivory dissolve hands
   over to the hero. A muted video needs no user activation, so it starts on
   pointerdown and the tap feels instant; the music is the part that needs
   activation, and startBgMusic carries the retry net for it.
============================================================ */
function lockScroll(on) {
  document.documentElement.style.overflow = on ? 'hidden' : '';
  document.body.style.overflow = on ? 'hidden' : '';
}

function initIntro() {
  const screen = document.getElementById('introScreen');
  if (!screen) return;

  const video     = document.getElementById('introVideo');
  const beginBtn  = document.getElementById('beginButton');
  const beginMain = beginBtn ? beginBtn.querySelector('.begin-main') : null;
  const dissolve  = document.getElementById('ivoryDissolve');
  const logoScreen = document.getElementById('logoScreen');

  /* Decode the crest NOW, while the guest is still on the intro. A bitmap
     inside an opacity:0 layer is often left undecoded until the frame it is
     first shown, and on a phone that frame paints empty — the mark flashes
     in a beat late. */
  const logoImg = logoScreen ? logoScreen.querySelector('img') : null;
  if (logoImg && logoImg.decode) logoImg.decode().catch(() => {});

  let begun = false;
  let begunAt = 0;
  let ready = false;
  let finished = false;
  let touchHandled = false;

  lockScroll(true);

  const finish = () => {
    if (finished) return;
    finished = true;
    /* the score is already running from the tap; this is only a safety net
       for the case where it was refused and never recovered */
    startBgMusic();
    try { video && video.pause(); } catch (_) {}
    screen.classList.add('is-fading');
    if (dissolve) dissolve.classList.add('is-active');

    /* The logo holds on the veil between the intro and the hero. Active
       window is 380ms -> 2450ms (2070ms), sized to fit the zoom-in
       (1500ms) and the shine (0.5s delay + 1.5s, ending at local 2000ms)
       with a little breathing room after both finish before the fade-out
       starts — see logoZoomIn/logoShine in style.css, which are scoped to
       .is-active and would otherwise get cut off mid-motion. The ivory
       dissolve's own keyframes are opaque across the same window (its
       3050ms run is 10%-80% opaque, i.e. ~305ms-2440ms) so the mark never
       reveals or hides against a still-moving veil. */
    /* Exit is .is-out ADDED, never .is-active removed: removing it dropped
       the zoom's end state and the mark snapped small mid-fade (the blink).
       2380 + the 650ms fade lands at 3030, just inside the 3050 removal. */
    window.setTimeout(() => { if (logoScreen) logoScreen.classList.add('is-active'); }, 380);
    window.setTimeout(() => { if (logoScreen) logoScreen.classList.add('is-out'); }, 2380);

    /* The hero starts while the veil is STILL SHUT, not after it lifts, so
       the film is already running and the names already arriving as it
       draws back and the guest never watches a still screen. 500ms is just
       past the point where the dissolve is fully opaque. */
    window.setTimeout(paintHero, 500);

    window.setTimeout(() => screen.remove(), 900);
    window.setTimeout(() => {
      if (dissolve) dissolve.remove();
      if (logoScreen) logoScreen.remove();
      lockScroll(false);
      initAutoScroll();
    }, 3050);
  };

  /* intro film missing/broken — skip the gate entirely */
  const skip = () => {
    if (finished) return;
    finished = true;
    screen.remove();
    if (dissolve) dissolve.remove();
    if (logoScreen) logoScreen.remove();
    lockScroll(false);
    initAutoScroll();
    paintHero();
    /* no tap happened, so arm the music on the first activation-carrying
       gesture instead */
    ['pointerup', 'touchend', 'click'].forEach((ev) => {
      document.addEventListener(ev, startBgMusic, { once: true, passive: true });
    });
  };

  const begin = () => {
    if (begun || !ready) return;
    begun = true;
    begunAt = Date.now();
    if (beginBtn) beginBtn.classList.add('is-hidden');

    /* Called synchronously inside the gesture handler so the activation
       token covers it; if Android still refuses, startBgMusic arms its own
       retry net on the tap's trailing events. */
    startBgMusic();

    if (!video) { finish(); return; }
    try { video.currentTime = 0; } catch (_) {}
    video.muted = true;
    video.playsInline = true;
    const p0 = video.play();
    if (p0 && p0.catch) p0.catch(() => {});

    video.addEventListener('ended', finish, { once: true });
    /* safety: if 'ended' never fires, hand over after a generous cap */
    window.setTimeout(finish, 30000);
  };

  const setReady = () => {
    ready = true;
    if (beginBtn) { beginBtn.disabled = false; beginBtn.classList.remove('is-loading'); }
    /* a page in another language carries its own cue on the button */
    if (beginMain) beginMain.textContent = (beginBtn && beginBtn.dataset.ready) || 'Tap to open the invitation';
  };

  if (video) {
    video.muted = true;
    video.playsInline = true;
    video.src = video.getAttribute('data-src') || 'assets/intro/intro.mp4';
    video.load();
    if (video.readyState >= 1) setReady();
    else video.addEventListener('loadedmetadata', setReady, { once: true });
    video.addEventListener('error', skip, { once: true });
  } else {
    setReady();
  }

  /* The first tap opens the envelope; any tap AFTER that cuts the film
     short and hands straight over to the painting. One gesture, two
     meanings, and the guest is never stuck watching something they have
     already seen. */
  const tap = () => {
    if (!begun) { begin(); return; }
    /* One physical tap fires pointerdown AND touchend AND a synthetic
       click. Without this window the opening tap would run begin() and then
       immediately skip the film it had just started. Nothing can cut the
       film for the first second — by which point the trailing events of the
       opening tap are long gone and any tap is a real one. */
    if (Date.now() - begunAt < 1000) return;
    finish();
  };

  /* pointerdown = earliest possible start; touchend/click/keydown cover the
     activation-carrying paths. touchHandled stops the synthetic click from
     firing a second time on the same tap. */
  const gestureStart = () => { touchHandled = true; tap(); };
  screen.addEventListener('pointerdown', gestureStart, { passive: true });
  screen.addEventListener('touchend', gestureStart, { passive: true });
  screen.addEventListener('click', () => {
    if (touchHandled) { touchHandled = false; return; }
    tap();
  });
  screen.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(); }
  });
}

/* ============================================================
   AUTO-SCROLL
   A slow, steady drift down the page from the moment the invitation
   opens — every reveal animation and event film is already gated on
   scroll position, so this simply walks the guest past them at a
   readable pace instead of leaving the page static at the hero.

   The FIRST real sign the guest wants to drive — a wheel tick, an
   actual touch-drag (not just a tap on a button), or an
   arrow/page/space/home/end key — stops it for good. It never
   resumes on its own and never fights a gesture already in progress.
============================================================ */
const AUTOSCROLL_PX_PER_SEC = 38;
const AUTOSCROLL_STOP_KEYS = ['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' '];

function initAutoScroll() {
  /* a page that keeps moving on its own is exactly what this
     preference asks the site not to do */
  if (CFG.reducedMotion) return;

  let active = true;
  let rafId = null;
  let lastT = 0;
  let touchStartY = null;
  let touchStartX = null;

  const onWheel = () => stop();
  const onTouchStart = (e) => {
    const t = e.touches && e.touches[0];
    touchStartY = t ? t.clientY : null;
    touchStartX = t ? t.clientX : null;
  };
  const onTouchMove = (e) => {
    if (touchStartY == null) return;
    const t = e.touches && e.touches[0];
    if (!t) return;
    /* a tap on a button/link fires touchstart with little or no
       movement before touchend — only a real drag should count */
    if (Math.abs(t.clientY - touchStartY) > 10 || Math.abs(t.clientX - touchStartX) > 10) stop();
  };
  const onKeydown = (e) => {
    if (AUTOSCROLL_STOP_KEYS.indexOf(e.key) !== -1) stop();
  };

  function stop() {
    if (!active) return;
    active = false;
    if (rafId) cancelAnimationFrame(rafId);
    window.removeEventListener('wheel', onWheel);
    window.removeEventListener('touchstart', onTouchStart);
    window.removeEventListener('touchmove', onTouchMove);
    window.removeEventListener('keydown', onKeydown);
  }

  function tick(t) {
    if (!active) return;
    if (document.hidden) { lastT = 0; rafId = requestAnimationFrame(tick); return; }
    if (!lastT) lastT = t;
    const dt = (t - lastT) / 1000;
    lastT = t;

    const max = document.documentElement.scrollHeight - window.innerHeight;
    if (window.scrollY >= max - 1) { stop(); return; }

    window.scrollBy(0, AUTOSCROLL_PX_PER_SEC * dt);
    rafId = requestAnimationFrame(tick);
  }

  window.addEventListener('wheel', onWheel, { passive: true });
  window.addEventListener('touchstart', onTouchStart, { passive: true });
  window.addEventListener('touchmove', onTouchMove, { passive: true });
  window.addEventListener('keydown', onKeydown);
  rafId = requestAnimationFrame(tick);
}


/* ============================================================
   SECTION 2 — HERO
   One film, looping silently behind the words. It is muted, so it needs no
   user activation and can be started the moment the intro hands over; the
   poster (hero-poster.webp, a capture of the film itself) holds its first
   frame until it has buffered.
============================================================ */

let heroPainted = false;

function initHero() {
  const hero = document.getElementById('hero');
  if (!hero) return;

  /* The intro is what calls paintHero. With no intro on the page there is
     nothing to wait for and nobody to call it — start on our own. */
  if (!document.getElementById('introScreen')) {
    if (document.readyState === 'complete') window.setTimeout(paintHero, 120);
    else window.addEventListener('load', () => window.setTimeout(paintHero, 120), { once: true });
  }
}

/* Start the hero. Called by the intro at the moment the ivory veil is fully
   shut, or immediately if there was no intro to wait for.
   Idempotent — the intro's own safety nets can call it twice. */
function paintHero() {
  if (heroPainted) return;
  heroPainted = true;

  if (!document.getElementById('hero')) return;

  playHeroVideo();
  revealWords();
  showMusicControl();

  /* the crop changes with the window, and on a phone it changes every time
     the address bar slides away */
  const video = document.getElementById('heroVideo');
  if (video) video.addEventListener('loadedmetadata', placeLamp);
  window.addEventListener('resize', placeLamp, { passive: true });
  window.addEventListener('orientationchange', placeLamp, { passive: true });
}

/* The film. Muted + playsinline is the only combination every mobile browser
   will autoplay; if a browser still refuses, the poster stays up and the
   invitation reads as the still artwork, which is a fine resting state. */
function playHeroVideo() {
  const video = document.getElementById('heroVideo');
  if (!video) return;

  video.muted = true;
  video.playsInline = true;

  /* Reduced motion: hold the opening frame rather than loop the film. */
  if (CFG.reducedMotion) {
    try { video.pause(); video.currentTime = 0; } catch (_) {}
    return;
  }

  const p = video.play();
  if (p && p.catch) p.catch(() => {});

  /* never run the film against a tab nobody is looking at */
  let offScreen = false;
  const syncPlayback = () => {
    if (document.hidden || offScreen) {
      try { video.pause(); } catch (_) {}
    } else {
      if (heroFreed) return;   /* nothing to play — the film has been let go */
      const r = video.play();
      if (r && r.catch) r.catch(() => {});
    }
  };
  document.addEventListener('visibilitychange', syncPlayback);

  /* And never against a section nobody is LOOKING at either. The guest
     spends most of their visit on the invitation, two screens below this,
     and until now the film went on decoding the whole time — a video
     decoder and its frame buffers held open behind a page that also has a
     bird and thirty petals running in it. On a phone that is real memory,
     and it is memory spent on something nobody can see. */
  if ('IntersectionObserver' in window) {
    const hero = document.getElementById('hero');
    if (hero) {
      new IntersectionObserver((entries) => {
        offScreen = !entries[0].isIntersecting;
        syncPlayback();
      }, { threshold: 0 }).observe(hero);

      /* ── and once they have settled on the invitation, let it GO ──
         Pausing stops the frames; it does not give anything back. A paused
         <video> still holds its decoder, its frame buffers and its decoded
         poster, and on a phone that is the largest single thing on this page
         — held the whole time the guest is a screen below, reading the
         invitation, which is the exact moment that section needs the room.
         (It is why the section went white THERE and not here.)
         Detaching the src and calling load() is what actually releases it.

         WATCH THE INVITATION, NOT THE HERO — this page is only two screens
         tall. The obvious version of this observes the hero with a rootMargin
         and frees it once it is a screen behind; on this page it can never
         BE a screen behind, because at the very bottom of the scroll the
         hero's own bottom edge has only just cleared the top of the window.
         Written that way it simply never fired, which is how it was caught.

         So the trigger is the thing that is actually true: the invitation is
         filling the screen, and has been for a moment. The delay is the
         hysteresis — it means a guest scrolling through, or thumbing about
         near the boundary, never sets off a drop-and-reload. And the restore
         has no delay and a whole screen of runway: the observer lets go at
         90%, which is 80-odd pixels of hero still showing, and from there
         they have the better part of a screen to scroll before the film is
         actually looked at. */
      const invite = document.getElementById('invite');
      if (invite) {
        let settleTimer = null;
        new IntersectionObserver((entries) => {
          if (entries[0].isIntersecting) {
            if (!settleTimer) settleTimer = window.setTimeout(freeHeroVideo, 1200);
          } else {
            if (settleTimer) { window.clearTimeout(settleTimer); settleTimer = null; }
            restoreHeroVideo();
          }
        }, { threshold: 0.9 }).observe(invite);
      }
    }
  }
}

/* ── letting the film go, and getting it back ──
   The poster goes with it. hero-poster.webp is 720x1264, which is 3.47 MB of
   decoded pixels for a still that is only ever seen in the second before the
   film paints — there is no reason for a phone to hold it while the guest is
   somewhere else entirely.

   removeAttribute, not src = '': an empty src runs the resource selection
   algorithm to failure and fires an error, and initMusic's sibling of this
   pattern shows what an error costs. With the attribute gone the element
   simply has no source and sits quiet. */
let heroFreed = false;
let heroSrc = 'assets/hero/hero.mp4';

function freeHeroVideo() {
  const video = document.getElementById('heroVideo');
  if (!video || heroFreed) return;
  heroFreed = true;
  heroSrc = video.getAttribute('src') || heroSrc;
  try { video.pause(); } catch (_) {}
  video.removeAttribute('poster');
  video.removeAttribute('src');
  try { video.load(); } catch (_) {}
}

function restoreHeroVideo() {
  const video = document.getElementById('heroVideo');
  if (!video || !heroFreed) return;
  heroFreed = false;
  /* the poster first, so the scene is the artwork from the instant it is
     back rather than a blank sheet while the film re-buffers */
  video.setAttribute('poster', 'assets/hero/hero-poster.webp');
  video.setAttribute('src', heroSrc);
  video.muted = true;
  video.playsInline = true;
  try { video.load(); } catch (_) {}
  if (!CFG.reducedMotion) {
    const p = video.play();
    if (p && p.catch) p.catch(() => {});
  }
  /* the film reports its size again on reload, and placeLamp is still bound
     to loadedmetadata — this is for the case where it comes back cached and
     that event has already gone by */
  placeLamp();
}

/* ── the lamp ──
   The pendant hanging under the awning. Where it sits INSIDE the artwork,
   as a fraction of the frame, and how wide its halo is — read off the art,
   not off the screen. The centre is set a little BELOW the shade because a
   pendant throws its light downward, not in a ring around itself. */
const LAMP = { x: 0.512, y: 0.222, size: 0.42 };

/* Pinned through the film's cover-crop — see coverRect(). Falls back to the
   CSS percentages until the film reports its size; those are right at the
   film's own ratio. */
function placeLamp() {
  const stage = document.getElementById('heroStage');
  const video = document.getElementById('heroVideo');
  const glow  = document.getElementById('heroGlow');
  if (!stage || !video || !glow) return;

  const r = coverRect(stage, video.videoWidth, video.videoHeight);
  if (!r) return;   /* the film has not reported its size yet */

  glow.style.left  = (r.x + r.w * LAMP.x) + 'px';
  glow.style.top   = (r.y + r.h * LAMP.y) + 'px';
  glow.style.width = (r.w * LAMP.size) + 'px';
}

/* Lit with the words, not before them: the light coming up as the names
   arrive is what ties the two halves of the hero together. */
function lightLamp() {
  const glow = document.getElementById('heroGlow');
  if (!glow) return;
  placeLamp();
  glow.classList.add('is-lit');
}

/* ── the words ──
   ONE AT A TIME. Nothing overlaps: each line finishes arriving before the
   next one starts, so the hero is read the way it would be said aloud —
   her name, and, his name, then when, then where. Each comes up out of a
   soft blur, which is what makes a single line landing on its own read as
   an event rather than as a fade. The whole sequence is about four and a
   half seconds; the guest has already tapped to open, so they are watching
   on purpose by the time it starts.                                       */
/* THE VEIL HAS TO BE OFF THE SCREEN BEFORE THE FIRST NAME MOVES.

   This is the bug that made it look as though the bride's name had no
   animation at all. paintHero runs 480ms after the ivory dissolve starts,
   and the dissolve is 1400ms — fully opaque from 364ms to 644ms and not
   clear until the very end. So her tween ran from 480ms to 1530ms, and by
   the time the veil lifted at 1400ms it was 88% through its time, which
   with an eased-out curve is over 99% of its distance. Her name was
   finished arriving before anyone could see it. The ampersand was the
   first thing a guest ever actually watched move.

   0.75s holds the whole sequence back until the veil is nearly gone, so
   she comes up THROUGH the last of the light instead of behind it. If the
   dissolve's duration ever changes, this has to change with it. */
const HERO_LEAD = 0.75;

/* `el` is resolved at run time — note that the names CANNOT be reached with
   :nth-of-type, because all three children of the h1 are spans and the
   ampersand is the second of them.

   Slower than it was, and deliberately: each line now takes nearly two
   seconds to settle out of its blur, and nothing overlaps. A name landing
   on its own, with silence either side of it, is what reads as a title
   rather than as a page loading. */
function heroWordScore() {
  const lines = document.querySelectorAll('.hn-line');
  return [
    { el: lines[0],                              at: 0.00, dur: 1.80, ease: 'expo.out' },
    { el: document.querySelector('.hn-amp'),     at: 1.25, dur: 0.90, ease: 'power3.out' },
    { el: lines[1],                              at: 1.90, dur: 1.80, ease: 'expo.out' },
    { el: document.querySelector('.hero-date'),  at: 3.45, dur: 1.15, ease: 'power3.out' },
    { el: document.querySelector('.hero-venue'), at: 4.40, dur: 1.15, ease: 'power3.out' },
    /* the hashtag closes the block, after the venue's rule */
    { el: document.querySelector('.hero-hashtag'), at: 5.45, dur: 1.05, ease: 'power3.out' }
  ];
}

function revealWords() {
  const hero  = document.getElementById('hero');
  const venue = document.querySelector('.hero-venue');

  const showCue  = () => { if (hero) hero.classList.add('is-cue'); };
  const drawRule = () => { if (venue) venue.classList.add('is-drawn'); };

  if (CFG.reducedMotion || !CFG.gsap) {
    document.querySelectorAll('.hn-line, .hn-amp, .hero-date, .hero-venue, .hero-hashtag')
      .forEach((el) => { el.style.opacity = '1'; el.style.transform = 'none'; el.style.filter = 'none'; });
    lightLamp();
    drawRule();
    showCue();
    return;
  }

  const tl = gsap.timeline({
    delay: HERO_LEAD,
    onComplete: () => { showCue(); }
  });

  heroWordScore().forEach((step) => {
    const el = step.el;
    if (!el) return;
    /* Scale is part of it now, not just opacity and a lift. The names start
       a touch oversized and out of focus and come DOWN onto their size as
       they sharpen — which is a lens finding them, and reads as filmed
       rather than faded in. The starting scale and blur live in the CSS.

       filter is cleared to 'none' rather than left at blur(0px): a live
       filter on a big script face keeps it on its own compositor layer and
       softens the stroke for good on some Android builds. */
    tl.to(el, {
      opacity: 1,
      y: 0,
      scale: 1,
      filter: 'blur(0px)',
      duration: step.dur,
      ease: step.ease || 'power3.out',
      onComplete: () => { el.style.filter = 'none'; }
    }, step.at);
  });

  /* the lamp comes up under the second name, so the light is already in the
     picture by the time the date and the venue are read */
  tl.add(lightLamp, 1.90);
  /* the rule is struck as the venue settles — it belongs to the venue, so
     it must not wait for the crest and the hashtag that now follow it */
  tl.add(drawRule, 5.20);
}


/* ============================================================
   SECTION 3 — THE INVITATION  (the card on its chains)

   The card and the ground are two paintings on the same 941×1672 frame,
   both mapped with `cover`. The words are laid on the card's painted paper
   by placeInviteFrame(), NOT by percentages of the section — see the note
   on coverRect().
============================================================ */

/* ── the one piece of maths this site keeps needing ──
   `object-fit: cover` scales art to the LARGER of the two ratios and
   centres the overflow, so on a window taller than the art it is cropped
   left and right, and on a shorter one top and bottom. Anything that has
   to sit on a particular spot of the painting — the lamp's glow, the
   card's paper — must be placed against the rendered art box this returns,
   never against the container. Percentages of the container slide off the
   moment the window is not the artwork's shape. */
function coverRect(box, natW, natH) {
  if (!box || !natW || !natH) return null;
  const w = box.clientWidth;
  const h = box.clientHeight;
  if (!w || !h) return null;
  const scale = Math.max(w / natW, h / natH);
  const rw = natW * scale;
  const rh = natH * scale;
  return { x: (w - rw) / 2, y: (h - rh) / 2, w: rw, h: rh };
}

/* Wrap every word of a line in its own span, carrying its index as --wi so
   the CSS can step the words off their line's start. The words are laid
   out in the flow from the start and only lifted into place, so the line's
   measure — and its centring — never move. */
function splitWords(el) {
  if (!el || el.dataset.split === 'done') return;

  const text = (el.textContent || '').replace(/\s+/g, ' ').trim();
  if (!text) return;

  el.setAttribute('aria-label', text);   /* the line stays readable aloud */
  el.textContent = '';

  const words = text.split(' ');
  const frag  = document.createDocumentFragment();

  for (let i = 0; i < words.length; i++) {
    const w = document.createElement('span');
    w.className = 'inv-word';
    w.setAttribute('aria-hidden', 'true');
    w.style.setProperty('--wi', String(i));
    w.textContent = words[i];
    frag.appendChild(w);
    if (i < words.length - 1) frag.appendChild(document.createTextNode(' '));
  }

  el.appendChild(frag);
  el.dataset.split = 'done';
}

function initInvite() {
  const section = document.getElementById('invite');
  if (!section) return;

  /* split up front, while the section is still far below the fold — doing
     it at the moment the line is due would rebuild its layout on the first
     frame of its own animation */
  section.querySelectorAll('[data-split="words"]').forEach(splitWords);

  /* no observer, or motion is not wanted: the invitation is simply there,
     which is the resting state every rule in the CSS ends on */
  if (!('IntersectionObserver' in window) || CFG.reducedMotion) {
    section.classList.add('is-revealed');
    return;
  }

  new IntersectionObserver((entries, obs) => {
    if (!entries[0].isIntersecting) return;
    section.classList.add('is-revealed');
    obs.disconnect();
  }, { threshold: 0.3 }).observe(section);
}


/* ============================================================
   THE PETAL SHOWER

   The parakeet drops petals as he crosses, and they settle on the lotus
   line — the height the blooms in the two urns sit at, 90.5–94% of the
   artwork, measured off invitebg.webp.

   This is the one thing on the page that cannot be done in CSS. The bird's
   position is the product of four nested animations and a stylesheet has
   no way to ask where he currently is, so the spawn point is read off his
   live rect here. Everything after that — the fall, the flutter, the
   settle, the fade — is CSS; all this sets is the numbers.
============================================================ */

/* The band the petals come to rest in, as a fraction of the artwork's
   height — THE GROUND, level with the two diyas, not the blooms.

   The first pass put them on the lotus line, and that was measured off the
   flowers in the urns — but those urns are raised on stems, so the petals
   settled in mid-air at bowl height. The diyas are the things actually
   standing on the floor: their bodies centre at 95.1% and 95.5%, and the
   loose petals already painted around them run to 98.6%. This band drops
   the shower onto that floor, among the petals the artist put there.

   These are the TOP of the petal, and it hangs its own height below —
   1.6-2.5% of the artwork — so the bottom edge stays inside the frame. */
const PETAL_LINE = { top: 0.948, bottom: 0.968 };

/* one petal every ~300ms while he is over the painting — about seventeen
   to a crossing. Enough to read as a shower; few enough that the names are
   never behind a curtain of them.

   Thinner on a phone. Every petal in flight is an animating element, which
   is to say its own compositor layer, and it is the COUNT of them rather
   than any one of them that turned the shower into a cost in the section
   that was going white. At 420ms it is about twelve to a crossing, which
   still reads as a shower. */
const PETAL_EVERY = 300;
const PETAL_EVERY_PHONE = 420;

/* A hard ceiling on how many can exist at once. In the ordinary run of
   things about fifteen are in the air and this is never reached — it is
   here for the phone that cannot keep up, where animationend arrives late
   or not at all and the emitter would otherwise go on adding to a pile it
   is not clearing. Whatever else goes wrong, the page cannot be buried. */
const PETAL_MAX = 26;
const PETAL_MAX_PHONE = 12;

const rand = (lo, hi) => lo + Math.random() * (hi - lo);

function initPetals() {
  const layer = document.getElementById('invPetals');
  const art   = document.querySelector('.invite-art');
  const bird  = document.querySelector('.ib-window');
  if (!layer || !art || !bird || CFG.reducedMotion) return;

  let timer = null;

  const every = CFG.phone ? PETAL_EVERY_PHONE : PETAL_EVERY;
  const max   = CFG.phone ? PETAL_MAX_PHONE   : PETAL_MAX;

  const dropPetal = () => {
    if (layer.childElementCount >= max) return;

    const a = art.getBoundingClientRect();
    const b = bird.getBoundingClientRect();
    if (!a.width || !b.width) return;

    /* out from under him, not off his beak */
    const x = (b.left - a.left) + b.width  * rand(0.30, 0.56);
    const y = (b.top  - a.top)  + b.height * rand(0.50, 0.66);

    /* he spends most of the loop parked off the right-hand edge; nothing
       is shed out there */
    if (x < -0.04 * a.width || x > 1.04 * a.width) return;

    const fall = a.height * rand(PETAL_LINE.top, PETAL_LINE.bottom) - y;
    if (fall < a.height * 0.2) return;

    const size = a.width * rand(0.028, 0.044);
    const dur  = rand(3.6, 5.2);
    /* ODD, so the flutter ends on the far side of its swing rather than
       back at centre — see ptSway */
    const sways = Math.random() < 0.5 ? 3 : 5;

    const p = document.createElement('div');
    p.className = 'pt';
    p.style.cssText =
      'left:' + x + 'px; top:' + y + 'px; width:' + size + 'px;' +
      '--fall:' + fall + 'px;' +
      '--dx:' + rand(-0.11, 0.11) * a.width + 'px;' +
      '--dur:' + dur + 's;' +
      /* it lands, it is looked at, and only then does it go */
      '--fade-at:' + (dur + 2.4) + 's;';

    const img = document.createElement('img');
    img.className = 'pt-i';
    img.src = 'assets/invite/petal.webp';
    img.alt = '';
    img.draggable = false;
    img.style.cssText =
      '--sw:' + size * rand(0.45, 0.95) + 'px;' +
      '--r0:' + rand(-40, 40) + 'deg;' +
      '--r1:' + (rand(-40, 40) + (Math.random() < 0.5 ? 0 : 180)) + 'deg;' +
      '--sd:' + (dur / sways) + 's;' +
      '--si:' + sways + ';';

    p.appendChild(img);
    /* the LAST animation to finish is the one that takes it off the page —
       without this every petal ever shed stays in the DOM */
    p.addEventListener('animationend', (e) => {
      if (e.animationName === 'ptFade') p.remove();
    });
    layer.appendChild(p);
  };

  const start = () => { if (!timer) timer = window.setInterval(dropPetal, every); };
  const stop  = () => {
    if (timer) { window.clearInterval(timer); timer = null; }
    /* nothing left mid-fall to resume into a frozen bird */
    while (layer.firstChild) layer.removeChild(layer.firstChild);
  };

  /* Never shedding against a section nobody is looking at, or a tab nobody
     is looking at — this is a timer and a stream of DOM nodes, and both are
     pure waste off-screen. */
  let onScreen = false;
  const sync = () => { (onScreen && !document.hidden) ? start() : stop(); };

  if ('IntersectionObserver' in window) {
    new IntersectionObserver((entries) => {
      onScreen = entries[0].isIntersecting;
      sync();
    }, { threshold: 0 }).observe(art);
  } else {
    onScreen = true;
    sync();
  }
  document.addEventListener('visibilitychange', sync);
}


/* ============================================================
   EVENTS
   Each card watches itself, so a card that is scrolled past quickly
   still plays its own arrival when it is reached. The films carry no
   autoplay: they load and play as the card comes near, pause when it
   leaves, and pause again whenever the tab is away — with the poster
   holding the frame throughout.
============================================================ */
function revealOnce(el, className, options) {
  if (!el) return;
  if (CFG.reducedMotion || !('IntersectionObserver' in window)) {
    el.classList.add(className);
    return;
  }
  const observer = new IntersectionObserver((entries, obs) => {
    if (!entries[0].isIntersecting) return;
    el.classList.add(className);
    obs.disconnect();
  }, options || { threshold: 0.2 });
  observer.observe(el);
}

function stagger(nodes, prop, step, start) {
  Array.prototype.forEach.call(nodes, (el, i) => {
    el.style.setProperty(prop, `${(start || 0) + i * step}ms`);
  });
}

function initEvents() {
  document.querySelectorAll('.ev-card').forEach((card) => {
    const day = card.querySelector('.ev-day');
    const month = card.querySelector('.ev-month');
    if (day) day.style.setProperty('--ev-delay', '80ms');
    if (month) month.style.setProperty('--ev-delay', '240ms');

    stagger(
      card.querySelectorAll('.ev-sub, .ev-time, .ev-at, .ev-venue, .ev-note, .ev-verse, .ev-sch-row, .ev-dress'),
      '--ev-delay', 120, 420
    );

    revealOnce(card, 'is-visible', { threshold: 0.25 });
  });
}

/* ============================================================
   WARDROBE PLANNER
   Ported from the house hanging-tag planner. The plaques (one toggle)
   pick the event; the old outfit and footwear slide out the way the
   choice is travelling, the new ones come in from the other side, and
   the dress code (top, in the sky) and the colour palette (painted dabs
   on the almirah's back wall, under the hanging clothes) swap with them.
   Art per event: {id}_outfit.webp / {id}_footwear.webp in
   assets/wardrobe/. Each plaque carries ONE short word (two-line labels
   ran out of the painted board); the event's full name heads the dress
   code. Both differ per page, so they come from #wardrobe's
   data-tags / data-names ("a|b|c|d").
============================================================ */
const WARDROBE_EVENTS = [
  { id: 'mayra',   tag: 'Bhaat',   name: 'Bhaat / Mayra',   sub: 'Traditional Ethnic',  desc: 'Rich, rooted colours for the family’s blessing',
    palette: [['#6e1a22', 'Maroon'], ['#d99a1e', 'Mustard'], ['#2f6a3a', 'Green'], ['#e9d8b8', 'Ivory']] },
  { id: 'sangeet', tag: 'Tilak',   name: 'Tilak & Sangeet', sub: 'Glitz & Glamour',     desc: 'Shimmer, sequins & the dance floor',
    palette: [['#1b2c5e', 'Navy'], ['#a9a9b0', 'Silver'], ['#6a2b55', 'Plum'], ['#1f1d22', 'Black']] },
  { id: 'haldi',   tag: 'Haldi',   name: 'Haldi Carnival',  sub: 'Yellow & Floral',     desc: 'Sunshine yellows & blooming prints',
    palette: [['#efb81c', 'Yellow'], ['#eedca0', 'Cream'], ['#93a873', 'Sage'], ['#e2808f', 'Rose']] },
  { id: 'wedding', tag: 'Wedding', name: 'Wedding',         sub: 'Royal & Traditional', desc: 'Regal reds, rich gold & timeless grace',
    palette: [['#b3181f', 'Red'], ['#ecdcb6', 'Ivory'], ['#d6982c', 'Gold'], ['#6b1a2a', 'Maroon']] }
];

function initWardrobe() {
  const section  = document.getElementById('wardrobe');
  const btnsWrap = document.getElementById('wardrobeBtns');
  const scene    = document.getElementById('wardrobeScene');
  const outfitVP = document.getElementById('wardrobeOutfits');
  const shoeVP   = document.getElementById('wardrobeFootwear');
  if (!section || !btnsWrap || !scene || !outfitVP || !shoeVP) return;
  ['tag', 'name', 'sub', 'desc'].forEach((field) => {
    (section.dataset[field + 's'] || '').split('|').forEach((v, i) => {
      if (v && WARDROBE_EVENTS[i]) WARDROBE_EVENTS[i][field] = v;
    });
  });
  /* the Hindi page names the colours in Hindi: data-colours="a,b,c,d|..." */
  (section.dataset.colours || '').split('|').forEach((row, i) => {
    const ev = WARDROBE_EVENTS[i];
    if (!row || !ev) return;
    row.split(',').forEach((n, k) => { if (n && ev.palette[k]) ev.palette[k] = [ev.palette[k][0], n.trim()]; });
  });
  const L_KICKER  = section.dataset.kicker || 'Dress Code';
  const L_PALETTE = section.dataset.paletteHead || 'Colour Palette';

  const BASE = 'assets/wardrobe/';
  const STATES = ['is-active', 'is-exiting-fwd', 'is-exiting-bwd', 'is-entering-fwd', 'is-entering-bwd'];

  /* the dress code, under the plaques: kicker, the look, a gold
     flourish, the line that describes it */
  const theme = document.createElement('div');
  theme.className = 'wardrobe-theme';
  theme.setAttribute('aria-live', 'polite');
  const themeKicker = document.createElement('p');
  themeKicker.className = 'wardrobe-theme-kicker';
  const themeText = document.createElement('p');
  themeText.className = 'wardrobe-theme-text';
  const themeRule = document.createElement('div');
  themeRule.className = 'wardrobe-theme-rule';
  themeRule.setAttribute('aria-hidden', 'true');
  themeRule.innerHTML = '<span></span><i></i><span></span>';
  const themeDesc = document.createElement('p');
  themeDesc.className = 'wardrobe-theme-desc';
  /* the palette: four watercolour dabs with their names, painted on the
     almirah's back wall between the hems and the cabinet */
  const palette = document.createElement('div');
  palette.className = 'wardrobe-palette';
  palette.setAttribute('role', 'img');
  const paint = (ev) => {
    themeKicker.textContent = ev.name + ' · ' + L_KICKER;
    themeText.textContent = ev.sub;
    themeDesc.textContent = ev.desc;
    palette.innerHTML = '<p class="wardrobe-palette-head">' + L_PALETTE + '</p><div class="wardrobe-palette-row">' +
      ev.palette.map((c) => '<span class="wardrobe-dab" style="--c:' + c[0] + '"><i></i><b>' + c[1] + '</b></span>').join('') +
      '</div>';
    palette.setAttribute('aria-label', ev.name + ' colour palette: ' + ev.palette.map((c) => c[1]).join(', '));
  };
  paint(WARDROBE_EVENTS[0]);
  theme.append(themeKicker, themeText, themeRule, themeDesc);
  scene.insertBefore(theme, scene.firstChild);
  scene.appendChild(palette);

  /* a few petals drifting down through the sky, out of step */
  if (!CFG.reducedMotion) {
    const petals = document.createElement('div');
    petals.className = 'wardrobe-petals';
    petals.setAttribute('aria-hidden', 'true');
    [
      { x: '8%',  s: '4.2cqw', d: '15s', delay: '-2s' },
      { x: '27%', s: '3.2cqw', d: '19s', delay: '-11s' },
      { x: '52%', s: '3.8cqw', d: '17s', delay: '-6s' },
      { x: '71%', s: '2.8cqw', d: '21s', delay: '-15s' },
      { x: '88%', s: '3.6cqw', d: '16s', delay: '-9s' },
      { x: '40%', s: '2.6cqw', d: '23s', delay: '-19s' }
    ].forEach((v) => {
      const el = document.createElement('i');
      el.className = 'wardrobe-petal';
      el.style.cssText = '--x:' + v.x + ';--s:' + v.s + ';--d:' + v.d + ';--delay:' + v.delay;
      petals.appendChild(el);
    });
    scene.insertBefore(petals, theme);
  }

  /* the hanging tags: a gold rod, and the four events hung off it on
     painted plaques. They act as one toggle — exactly one is chosen. */
  const rail = document.createElement('div');
  rail.className = 'wardrobe-rail';
  rail.setAttribute('aria-hidden', 'true');
  const toggle = document.createElement('div');
  toggle.className = 'wardrobe-tags';
  btnsWrap.append(rail, toggle);

  const btns = WARDROBE_EVENTS.map((ev, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'wardrobe-btn' + (i === 0 ? ' is-active' : '');
    b.setAttribute('role', 'tab');
    b.setAttribute('aria-selected', i === 0 ? 'true' : 'false');
    b.tabIndex = i === 0 ? 0 : -1;
    b.dataset.event = ev.id;
    b.innerHTML = '<span class="wardrobe-tag"><span class="wardrobe-tag-text">' + ev.tag + '</span></span>';
    b.addEventListener('click', () => { picked(); switchTo(i); });
    toggle.appendChild(b);
    return b;
  });

  /* the nudge: until a guest picks an event, the unpicked plaques swing
     one after another every few seconds while the page is on screen, so
     they read as things to tap (the subtitle says so too). The first
     pick ends it. */
  let hasPicked = false, nudgeLoop = null, nudgeTimers = [];
  const stopNudge = () => {
    clearInterval(nudgeLoop); nudgeLoop = null;
    nudgeTimers.forEach(clearTimeout); nudgeTimers = [];
  };
  const nudge = () => {
    let k = 0;
    btns.forEach((b, i) => {
      if (i === current) return;
      nudgeTimers.push(setTimeout(() => {
        if (hasPicked) return;
        b.classList.remove('is-nudge');
        void b.offsetWidth;
        b.classList.add('is-nudge');
      }, 280 * k++));
    });
  };
  btns.forEach((b) => b.addEventListener('animationend', (e) => {
    if (e.animationName === 'tagNudge') b.classList.remove('is-nudge');
  }));
  function picked() {
    if (hasPicked) return;
    hasPicked = true;
    stopNudge();
    btns.forEach((b) => b.classList.remove('is-nudge'));
  }
  if (!CFG.reducedMotion && 'IntersectionObserver' in window) {
    new IntersectionObserver((entries) => {
      if (hasPicked) return;
      if (entries[0].isIntersecting && !nudgeLoop) {
        nudgeTimers.push(setTimeout(nudge, 2400));
        nudgeLoop = setInterval(nudge, 6500);
      } else if (!entries[0].isIntersecting) {
        stopNudge();
      }
    }, { threshold: 0.35 }).observe(btnsWrap);
  }

  /* arrow keys move along the toggle, as a tab list should */
  toggle.addEventListener('keydown', (e) => {
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const next = (current + step + btns.length) % btns.length;
    picked();
    switchTo(next);
    btns[next].focus();
  });

  const makeImgs = (vp, kind) => WARDROBE_EVENTS.map((ev, i) => {
    const img = document.createElement('img');
    img.dataset.src = BASE + ev.id + '_' + kind + '.webp?v=1';
    img.alt = '';
    img.className = 'wardrobe-' + kind + '-img' + (i === 0 ? ' is-active' : '');
    img.decoding = 'async';
    img.draggable = false;
    vp.appendChild(img);
    return img;
  });
  const outfits = makeImgs(outfitVP, 'outfit');
  const shoes   = makeImgs(shoeVP, 'footwear');

  /* All eight are fetched together once the page is a screen away — not
     lazy: the ones parked off to the side are clipped by their window and
     would never count as visible, so each would load only when picked.
     Not at first load either, where they would compete with the hero. */
  const loadArt = () => {
    section.classList.add('has-art');   /* the plaques (style.css) */
    outfits.concat(shoes).forEach((img) => {
      if (img.dataset.src) { img.src = img.dataset.src; delete img.dataset.src; }
    });
  };
  if ('IntersectionObserver' in window) {
    const near = new IntersectionObserver((entries) => {
      if (!entries[0].isIntersecting) return;
      loadArt();
      near.disconnect();
    }, { rootMargin: '100% 0px' });
    near.observe(section);
  } else {
    loadArt();
  }

  let current = 0;
  let themeTimer = null, enterTimer = null, cleanTimer = null;

  function switchTo(next) {
    if (next === current) return;
    clearTimeout(themeTimer); clearTimeout(enterTimer); clearTimeout(cleanTimer);

    const prev = current;
    current = next;
    const fwd = next > prev;

    btns.forEach((b, i) => {
      b.classList.toggle('is-active', i === next);
      b.setAttribute('aria-selected', i === next ? 'true' : 'false');
      b.tabIndex = i === next ? 0 : -1;
    });

    const setTheme = () => {
      paint(WARDROBE_EVENTS[next]);
      theme.classList.remove('is-swapping');
      palette.classList.remove('is-swapping');
    };

    /* reduced motion: the outfit, the shoes and the dress code simply change */
    if (CFG.reducedMotion) {
      [outfits, shoes].forEach((set) => set.forEach((img, i) => {
        img.classList.remove(...STATES);
        if (i === next) img.classList.add('is-active');
      }));
      setTheme();
      return;
    }

    theme.classList.add('is-swapping');
    palette.classList.add('is-swapping');
    themeTimer = setTimeout(setTheme, 900);

    [outfits, shoes].forEach((set) => {
      /* clear anything a tap mid-transition left behind */
      set.forEach((img, i) => { if (i !== prev && i !== next) img.classList.remove(...STATES); });
      const oldImg = set[prev];
      const newImg = set[next];
      /* park the new one off to the side it will come in from, with no
         transition, and commit that before anything moves */
      newImg.classList.remove(...STATES);
      newImg.classList.add(fwd ? 'is-entering-fwd' : 'is-entering-bwd');
      void newImg.offsetHeight;
      oldImg.classList.remove('is-active');
      oldImg.classList.add(fwd ? 'is-exiting-fwd' : 'is-exiting-bwd');
    });

    enterTimer = setTimeout(() => {
      [outfits[next], shoes[next]].forEach((img) => {
        img.classList.remove('is-entering-fwd', 'is-entering-bwd');
        img.classList.add('is-active');
      });
    }, 900);

    cleanTimer = setTimeout(() => {
      [outfits, shoes].forEach((set) => set.forEach((img, i) => {
        if (i !== current) img.classList.remove(...STATES);
      }));
    }, 4200);
  }

  /* the reveal: header, rail and almirah rise in turn as the page arrives */
  if (CFG.reducedMotion || !('IntersectionObserver' in window)) return;
  section.classList.add('js-anim');
  const seen = new IntersectionObserver((entries) => {
    if (!entries[0].isIntersecting) return;
    section.classList.add('is-in');
    seen.disconnect();
  }, { threshold: 0.08, rootMargin: '0px 0px -8% 0px' });
  seen.observe(section);
}


function initMeetCouple() {
  const section = document.getElementById('meetCouple');
  if (!section) return;
  stagger(section.querySelectorAll('.mtc-reveal'), '--mtc-delay', 260, 60);
  /* the verse starts once the card itself has essentially landed
     (card is 2nd in .mtc-reveal order, so it lands around 320ms +
     950ms transform ~= 1270ms) and each line follows the last */
  stagger(section.querySelectorAll('.mtc-line-reveal'), '--mtc-line-delay', 220, 1150);
  revealOnce(section, 'is-visible', { threshold: 0.2 });
}

function initBlessings() {
  document.querySelectorAll('.bl-page').forEach((page) => {
    stagger(page.querySelectorAll('.bl-heading, .bl-entry, .bl-close'), '--bl-delay', 90, 80);
    revealOnce(page, 'is-visible', { threshold: 0.22 });
  });
}

function initRsvp() {
  const section = document.getElementById('rsvp');
  if (!section) return;
  stagger(section.querySelectorAll('.rsvp-reveal'), '--rsvp-delay', 90, 60);
  revealOnce(section, 'is-visible', { threshold: 0.2 });
}

function initMaps() {
  const section = document.getElementById('venue');
  if (!section) return;
  stagger(section.querySelectorAll('.mp-reveal'), '--mp-delay', 80, 60);
  revealOnce(section, 'is-visible', { threshold: 0.18 });
}

/* ============================================================
   COUNTDOWN — live timer + reveal.
   The four numbers live in the hanging plaques; the labels under
   them are set here because the painting's frames are empty.
============================================================ */
function initCountdownSection() {
  const section = document.getElementById('countdown');
  if (!section) return;

  section.querySelectorAll('[data-countdown-letters]').forEach((el) => {
    const text = (el.textContent || '').trim();
    el.setAttribute('aria-label', text);
    el.textContent = '';
    /* letter by letter in English; Devanagari goes word by word, because a
       vowel sign or a half letter cut off its consonant renders broken */
    const parts = /[ऀ-ॿ]/.test(text) ? text.split(/( )/) : Array.from(text);
    parts.forEach((char, index) => {
      const span = document.createElement('span');
      if (char === ' ') { span.className = 'cd-space'; span.innerHTML = '&nbsp;'; }
      else { span.textContent = char; }
      span.style.setProperty('--letter-delay', `${index * 34}ms`);
      el.appendChild(span);
    });
  });

  const target = new Date(WEDDING.y, WEDDING.mo, WEDDING.d, WEDDING.h, WEDDING.min, 0).getTime();
  const units = {
    days: section.querySelector('[data-unit="days"]'),
    hours: section.querySelector('[data-unit="hours"]'),
    minutes: section.querySelector('[data-unit="minutes"]'),
    seconds: section.querySelector('[data-unit="seconds"]'),
  };

  const formatNumber = (value) => String(Math.max(0, value)).padStart(2, '0');

  const setUnit = (key, value) => {
    const el = units[key];
    if (!el) return;
    const next = key === 'days' ? String(Math.max(0, value)) : formatNumber(value);
    if (el.textContent === next) return;
    el.textContent = next;
    if (CFG.reducedMotion) return;
    el.classList.remove('is-changing');
    void el.offsetWidth;
    el.classList.add('is-changing');
    window.setTimeout(() => el.classList.remove('is-changing'), 420);
  };

  const updateCountdown = () => {
    const distance = Math.max(0, target - Date.now());
    const totalSeconds = Math.floor(distance / 1000);
    setUnit('days', Math.floor(totalSeconds / 86400));
    setUnit('hours', Math.floor((totalSeconds % 86400) / 3600));
    setUnit('minutes', Math.floor((totalSeconds % 3600) / 60));
    setUnit('seconds', totalSeconds % 60);
  };

  updateCountdown();
  window.setInterval(updateCountdown, 1000);

  if (CFG.reducedMotion) { section.classList.add('is-visible'); return; }

  revealOnce(section, 'is-visible', { threshold: 0.28 });
}

function initEventFilms() {
  document.querySelectorAll('video.ev-bg').forEach((film) => {
    if (typeof film.play !== 'function') return;

    let dead = false;
    film.addEventListener('error', () => { dead = true; }, { once: true });

    if (CFG.reducedMotion) return;

    let inView = false;

    const play = () => {
      if (dead || !film.paused) return;
      film.muted = true;
      const p = film.play();
      if (p && p.catch) p.catch(() => {});
    };
    const stop = () => { try { film.pause(); } catch (_) {} };

    if ('IntersectionObserver' in window) {
      new IntersectionObserver((entries) => {
        inView = entries[0].isIntersecting;
        if (inView) play(); else stop();
      }, { threshold: 0.01, rootMargin: '30% 0px' }).observe(film);
    } else {
      inView = true;
      play();
    }

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stop();
      else if (inView) play();
    });
  });
}



