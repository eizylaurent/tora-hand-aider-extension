"use strict";

/*
 * Cloudflare Turnstile, in its own frame (challenges.cloudflare.com), the
 * user, 2026-12-22, after captchaplugin-turnstile-main: its checkbox, once
 * shown, clicked by the Aider's background through Chrome's debugger (a
 * click the page takes as a person's — src/background/turnstile.js).
 *
 * Held like the reCAPTCHA solver: an auto-bid's form still being filled
 * (JazzHR's), or wherever the solver isn't switched on (a manual bid's panel).
 * Up to 3 clicks; each then given 10 s to pass. Nothing leaves the PC.
 */
(() => {
  if (window.top === window) return;
  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const ask = (message) =>
    new Promise((resolve) => {
      try {
        chrome.runtime.sendMessage(message, (reply) => {
          void chrome.runtime.lastError;
          resolve(reply);
        });
      } catch {
        resolve(undefined);
      }
    });

  /** Every element here, inside closed shadow roots too (Turnstile keeps its box in one). */
  function* everything(root = document) {
    for (const el of root.querySelectorAll("*")) {
      yield el;
      let shadow = null;
      try {
        shadow = chrome.dom?.openOrClosedShadowRoot?.(el) ?? el.shadowRoot;
      } catch {
        shadow = el.shadowRoot;
      }
      if (shadow) yield* everything(shadow);
    }
  }

  const laidOut = (el) => {
    const r = el.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) return false;
    const s = getComputedStyle(el);
    return s.display !== "none" && s.visibility !== "hidden";
  };
  const shown = (el) => laidOut(el) && getComputedStyle(el).opacity !== "0";

  const spotOf = (r) => ({
    x: r.left + r.width / 2,
    y: r.top + r.height / 2,
    w: r.width,
    h: r.height,
  });

  /**
   * What the widget shows: "solved", "box" (its checkbox, waiting for a
   * click) or "busy". The checkbox itself aimed at — Turnstile's is
   * see-through (opacity 0) over its drawn square; a click on the label's
   * words isn't one on the box (the user, 2026-12-22: nothing clicked).
   */
  function look() {
    let input = null;
    for (const el of everything()) {
      if (el.id === "success" && shown(el)) return { state: "solved" };
      if (!input && el.matches('input[type="checkbox"]')) input = el;
    }
    if (!input) return { state: "busy" };
    if (input.checked) return { state: "solved" };
    // Its drawn square (Turnstile's .cb-i) aimed at, as a person would: the
    // see-through input is stretched over the whole label — the test logs,
    // 2026-12-22: "its box at (95, 33) 173×24", clicks on the words.
    const label = input.closest("label") ?? input.parentElement;
    const square = label?.querySelector?.(".cb-i");
    if (square && laidOut(square))
      return { state: "box", spot: spotOf(square.getBoundingClientRect()) };
    if (laidOut(input)) {
      const r = input.getBoundingClientRect();
      // Wider than tall: the label's width — its left square taken.
      if (r.width > r.height * 1.5) {
        const side = Math.min(r.height, 24);
        return {
          state: "box",
          spot: { x: r.left + side / 2 + 2, y: r.top + r.height / 2, w: side, h: side },
        };
      }
      return { state: "box", spot: spotOf(r) };
    }
    if (label && shown(label)) {
      const r = label.getBoundingClientRect();
      const side = Math.min(r.height, 24);
      return {
        state: "box",
        spot: { x: r.left + side / 2 + 2, y: r.top + r.height / 2, w: side, h: side },
      };
    }
    return { state: "busy" };
  }

  /** The widget's words, for the log (Cloudflare's own: "Verify you are human", "Verifying…"). */
  function words() {
    const seen = [];
    for (const el of everything()) {
      if (el.children.length || !shown(el)) continue;
      const t = el.textContent.trim().replace(/\s+/g, " ");
      if (t && !seen.includes(t)) seen.push(t);
      if (seen.length >= 6) break;
    }
    return seen.join(" | ").slice(0, 200) || "(nothing)";
  }

  /**
   * Each step in the day's log, and the job's (the user, 2026-12-22: "remain
   * logs regarding it to find issues") — at most 40 lines from one frame.
   */
  let lines = 0;
  const say = (level, message) => {
    if (lines >= 40) return Promise.resolve();
    lines += 1;
    return ask({ type: "TURNSTILE_LOG", level, message });
  };
  const size = () => `${innerWidth}×${innerHeight}`;
  const spotText = (spot) =>
    spot
      ? `(${Math.round(spot.x)}, ${Math.round(spot.y)}) ${Math.round(spot.w)}×${Math.round(spot.h)}`
      : "none";

  /**
   * The Aider's click starting — the frame's place on the tab's page, the
   * page's size — or over (null): passed on to this frame's patch
   * (turnstile-patch.js, the page's own world), which gives the click's
   * mouse events a real mouse's screen place. → whether the patch took it.
   */
  chrome.runtime.onMessage.addListener((message, _sender, reply) => {
    if (message?.type !== "TURNSTILE_AIM") return undefined;
    const event = new CustomEvent("tora-turnstile-aim", {
      detail: JSON.stringify(message.aim ?? null),
      cancelable: true,
    });
    // Cancelled by the patch: it's there and took it.
    reply({ patched: !document.dispatchEvent(event) });
    return undefined;
  });

  const held = async () => {
    const reply = await ask({ type: "KV_GET", label: { key: "captcha_hold", tab_specific: true } });
    // Unanswered: held till the next look, a second later.
    return reply?.value !== false;
  };

  async function run() {
    let clicks = 0;
    let busySince = Date.now();
    let toldHeld = false;
    let toldNoSize = false;
    let lastState = "";
    let lastStatus = Date.now();
    void say(
      "info",
      `frame script running: ${location.pathname.split("/").slice(-4).join("/")} ${size()}, page ${document.visibilityState}, closed shadow roots ${chrome.dom?.openOrClosedShadowRoot ? "readable" : "NOT readable"}.`,
    );
    // The frame lives as long as its widget: watched till it passes or 3 clicks failed.
    while (clicks < 3) {
      await sleep(1_000);
      if (!chrome.runtime?.id) return;
      if (innerWidth <= 0 || innerHeight <= 0) {
        // Drawn nowhere yet.
        if (!toldNoSize) void say("info", `the frame has no size (${size()}) yet.`);
        toldNoSize = true;
        continue;
      }
      let seen = look();
      // What it shows, each time that changes — and every 30 s while it isn't passed.
      if (seen.state !== lastState || Date.now() - lastStatus >= 30_000) {
        void say(
          "info",
          `${seen.state === lastState ? "still" : "now"} ${seen.state}${seen.spot ? `, its box at ${spotText(seen.spot)}` : ""} (frame ${size()}, page ${document.visibilityState}). Shows: ${words()}`,
        );
        lastState = seen.state;
        lastStatus = Date.now();
      }
      if (seen.state === "solved") {
        if (clicks) void say("info", `passed after ${clicks} click(s).`);
        return;
      }
      if (seen.state !== "box") {
        // No checkbox found for 20 s on a widget of some size: its box's usual
        // place tried (16 px in, 30 px wide, the middle of its height). Not
        // while it says it's checking, nor on a widget not drawn yet (the test
        // logs, 2026-12-23: JobDiva's "Verifying..." 1 px high, the guess
        // landing above the frame, on the page — the debugger's bar moving it
        // while Cloudflare was still deciding).
        if (Date.now() - busySince < 20_000) continue;
        busySince = Date.now();
        const shows = words();
        if (innerHeight < 40 || /verifying/i.test(shows)) {
          void say(
            "info",
            `no checkbox in 20 s, still checking (frame ${size()}). Shows: ${shows}`,
          );
          continue;
        }
        void say("info", `no checkbox seen in 20 s; its usual place tried. Shows: ${shows}`);
        seen = { state: "box", spot: { x: 31, y: innerHeight / 2, w: 24, h: 24 }, guess: true };
      } else {
        busySince = Date.now();
      }
      if (await held()) {
        if (!toldHeld) void say("info", "checkbox shown, held till the form is ready.");
        toldHeld = true;
        continue;
      }
      if (toldHeld) void say("info", "no longer held.");
      toldHeld = false;
      // A moment, as a person would take, before the box is clicked.
      await sleep(800 + Math.random() * 1_200);
      const again = seen.guess ? seen : look();
      if (again.state !== "box") continue;
      const reply = await ask({
        type: "TURNSTILE_CLICK",
        spot: again.spot,
        visible: document.visibilityState,
      });
      if (reply?.held === true) continue;
      clicks += 1;
      if (reply?.ok !== true) {
        void say(
          "warn",
          `click ${clicks} at ${spotText(again.spot)}${again.guess ? " (a guess)" : ""} not made: ${reply === undefined ? "no answer from the Aider" : "see the Aider's line before"}.`,
        );
        await sleep(2_000);
        continue;
      }
      let passed = false;
      for (let t = 0; t < 20 && !passed; t += 1) {
        await sleep(500);
        passed = look().state === "solved";
      }
      if (passed) {
        void say("info", `passed after ${clicks} click(s).`);
        return;
      }
      void say("warn", `not passed 10 s after click ${clicks}. Shows: ${words()}`);
    }
    void say("warn", `gave up after ${clicks} click(s). Shows: ${words()}`);
  }

  const start = () =>
    run().catch((error) => void say("warn", `the frame script failed: ${error?.message ?? error}`));
  if (document.readyState === "loading") {
    addEventListener("DOMContentLoaded", start, { once: true });
  } else {
    start();
  }
})();
