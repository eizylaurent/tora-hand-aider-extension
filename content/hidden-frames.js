"use strict";

/*
 * Tora Aider — a hidden page's animation frames kept coming (ADP's and UKG's
 * job sites only; the manifest's content_scripts, the page's own world, at
 * document_start).
 *
 * Their pages are web components that draw themselves on animation frames
 * (ADP's sfc-shell, UKG's ukg-ignite-shell / ukg-button). Chrome gives a
 * hidden page none — its window covered, minimized, the screen locked — so
 * they never drew: the job's text there, its Apply never shown (the test
 * logs, 2026-12-18: Glenmede's ADP page, Affinity Plus' UKG page, each
 * reloaded three times, then skipped as having no form).
 *
 * While the page is hidden, a frame asked for comes from a timer instead (as
 * often as Chrome lets a hidden page's timers run); shown, the browser's own
 * frames as ever. A frame asked for while shown, the page hidden before it
 * came: moved to a timer too.
 */
(() => {
  const w = window;
  if (w.__toraFrames || typeof w.requestAnimationFrame !== "function") return;
  w.__toraFrames = true;
  const realFrame = w.requestAnimationFrame.bind(w);
  const realCancel = w.cancelAnimationFrame.bind(w);
  /** id → { cb, frame, timer } */
  const pending = new Map();
  let last = 0;
  // Each timer's callback run from a message, not the timer itself: no chain
  // of timers for Chrome to slow to one a minute in a page hidden 5 minutes.
  const hop = new MessageChannel();
  const due = [];
  const run = (id, now) => {
    const p = pending.get(id);
    if (!p) return;
    pending.delete(id);
    if (p.frame !== null) realCancel(p.frame);
    if (p.timer !== null) clearTimeout(p.timer);
    try {
      p.cb(now);
    } catch (error) {
      if (typeof w.reportError === "function") w.reportError(error);
      else
        setTimeout(() => {
          throw error;
        });
    }
  };
  hop.port1.onmessage = () => {
    const now = performance.now();
    for (const id of due.splice(0)) run(id, now);
  };
  const later = (id, p) => {
    p.timer = setTimeout(() => {
      p.timer = null;
      due.push(id);
      hop.port2.postMessage(0);
    }, 16);
  };
  w.requestAnimationFrame = function requestAnimationFrame(cb) {
    last += 1;
    const id = last;
    const p = { cb, frame: null, timer: null };
    pending.set(id, p);
    if (document.hidden) later(id, p);
    else
      p.frame = realFrame((now) => {
        p.frame = null;
        run(id, now);
      });
    return id;
  };
  w.cancelAnimationFrame = function cancelAnimationFrame(id) {
    const p = pending.get(id);
    if (!p) return;
    pending.delete(id);
    if (p.frame !== null) realCancel(p.frame);
    if (p.timer !== null) clearTimeout(p.timer);
  };
  document.addEventListener(
    "visibilitychange",
    () => {
      if (!document.hidden) return;
      for (const [id, p] of pending) if (p.frame !== null && p.timer === null) later(id, p);
    },
    true,
  );
})();
