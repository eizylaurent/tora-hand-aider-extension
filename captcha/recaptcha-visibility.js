"use strict";

(async () => {
  async function checkImageFrameVisibility() {
    const frames = document.querySelectorAll(
      'iframe[src*="/recaptcha/api2/bframe"], iframe[src*="/recaptcha/enterprise/bframe"]',
    );
    for (const frame of frames) {
      if (window.getComputedStyle(frame).visibility === "visible") {
        return KVStorage.set({ key: "recaptcha_image_visible", value: true, tab_specific: true });
      }
    }
    if (frames.length > 0) {
      return KVStorage.set({ key: "recaptcha_image_visible", value: false, tab_specific: true });
    }
  }

  async function checkWidgetFrameVisibility() {
    const frames = document.querySelectorAll(
      'iframe[src*="/recaptcha/api2/anchor"], iframe[src*="/recaptcha/enterprise/anchor"]',
    );
    for (const frame of frames) {
      if (window.getComputedStyle(frame).visibility === "visible") {
        return KVStorage.set({ key: "recaptcha_widget_visible", value: true, tab_specific: true });
      }
    }
    if (frames.length > 0) {
      return KVStorage.set({ key: "recaptcha_widget_visible", value: false, tab_specific: true });
    }
  }

  while (true) {
    await Time.sleep(1000);
    if (!chrome.runtime?.id) continue;
    await checkImageFrameVisibility();
    await checkWidgetFrameVisibility();
  }
})();
