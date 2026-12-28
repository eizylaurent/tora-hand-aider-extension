"use strict";

/*
 * Cloudflare's frames (challenges.cloudflare.com), in the page's own world,
 * before any of its scripts: the mouse events of the Aider's own click (Chrome's
 * debugger's, Input.dispatchMouseEvent) made to read as a real mouse's.
 *
 * Such an event's screen place is its place on the tab's page, the window's
 * place on the screen and Chrome's bars above the page left out, and its
 * movement (movementX / movementY) 0 however far it went: no real mouse's
 * reads so. 0.43.12 gave every event one made-up screen place instead (as
 * puppeteer-real-browser's "turnstilePatch" does): the test logs, 2026-12-23,
 * JobDiva's 5 jobs, every click still refused ("We couldn't verify your
 * browser") — and its fixed place, the same for every move, and a property
 * that no longer reads like Chrome's own, tell as much as they hide.
 *
 * Now Chrome's own getters stay (wrapped, still reading as native code) and
 * answer as Chrome does, except while the Aider clicks: its frame script
 * (turnstile.js) then says where the frame sits on the tab's page and how big
 * the page is (`AIM_EVENT`), and the click's events get the screen place a
 * real mouse at that spot would have — the window's place, Chrome's bars,
 * the frame's place, the spot in it — and the movement from the last one.
 * A person's own click (the user solving it by hand) is never changed.
 */
(() => {
  const AIM_EVENT = "tora-turnstile-aim";
  const proto = MouseEvent.prototype;
  const own = (key) => Object.getOwnPropertyDescriptor(proto, key);
  const keys = ["screenX", "screenY", "movementX", "movementY", "clientX", "clientY"];
  const native = {};
  for (const key of keys) {
    const desc = own(key);
    if (typeof desc?.get !== "function") return; // changed already, or not Chrome's
    native[key] = desc.get;
  }
  const addListener = EventTarget.prototype.addEventListener;
  const isTrusted = (ev) => {
    try {
      return ev.isTrusted === true;
    } catch {
      return false;
    }
  };

  /** While the Aider clicks: { fx, fy, w, h } — the frame's place on the tab's page, the page's size. */
  let aim = null;
  /** event → { x, y, mx, my } of the click's events, worked out once each. */
  const seen = new WeakMap();
  /** The last place of each kind of move ("mousemove", "pointermove", …). */
  let last = {};

  /** Where on the screen a real mouse at this event's spot would be. */
  const screenOf = (ev) => {
    const cx = Reflect.apply(native.clientX, ev, []);
    const cy = Reflect.apply(native.clientY, ev, []);
    // Chrome's frame round the page: its side borders, its bars above.
    const side = Math.max(0, (window.outerWidth - aim.w) / 2);
    const top = Math.max(0, window.outerHeight - aim.h - side);
    return {
      x: Math.round(window.screenX + side + aim.fx + cx),
      y: Math.round(window.screenY + top + aim.fy + cy),
    };
  };
  const placeOf = (ev) => {
    let place = seen.get(ev);
    if (!place) {
      place = { ...screenOf(ev), mx: 0, my: 0 };
      seen.set(ev, place);
    }
    return place;
  };

  // Each move of the click seen first here (the window's capture, set before
  // any of Cloudflare's): its movement from the last of its kind.
  for (const type of ["mousemove", "pointermove", "pointerrawupdate"]) {
    Reflect.apply(addListener, window, [
      type,
      (ev) => {
        if (!aim || !isTrusted(ev)) return;
        const place = placeOf(ev);
        const before = last[type];
        if (before) {
          place.mx = place.x - before.x;
          place.my = place.y - before.y;
        }
        last[type] = place;
      },
      { capture: true, passive: true },
    ]);
  }

  // The frame script's word: the click starts (its aim) or is over (null).
  Reflect.apply(addListener, document, [
    AIM_EVENT,
    (ev) => {
      ev.stopImmediatePropagation();
      ev.preventDefault(); // tells the frame script this patch is here
      try {
        const next = JSON.parse(String(ev.detail ?? "null"));
        aim =
          next && [next.fx, next.fy, next.w, next.h].every(Number.isFinite) && next.w > 0
            ? next
            : null;
      } catch {
        aim = null;
      }
      if (!aim) last = {};
    },
    { capture: true },
  ]);

  /** Chrome's getter, unchanged unless the Aider's click is on: `change` then gives the value. */
  const wrap = (key, change) => {
    const desc = own(key);
    const getter = new Proxy(native[key], {
      apply(target, self, args) {
        const value = Reflect.apply(target, self, args);
        if (!aim || !isTrusted(self)) return value;
        try {
          return change(self, value);
        } catch {
          return value;
        }
      },
    });
    Object.defineProperty(proto, key, { ...desc, get: getter });
  };
  try {
    wrap("screenX", (ev) => placeOf(ev).x);
    wrap("screenY", (ev) => placeOf(ev).y);
    // Chrome's own movement kept when it gave one.
    wrap("movementX", (ev, value) => value || placeOf(ev).mx);
    wrap("movementY", (ev, value) => value || placeOf(ev).my);
  } catch {
    /* left as Chrome has them */
  }
})();
