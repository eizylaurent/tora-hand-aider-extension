"use strict";

class Time {
  static time() {
    return Date.now();
  }

  static sleep(ms = 1000) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}

class KVStorage {
  static async get({ key, tab_specific }) {
    return new Promise((resolve, reject) => {
      chrome.runtime.sendMessage({ type: "KV_GET", label: { key, tab_specific } }, (response) =>
        response ? resolve(response) : reject(),
      );
    });
  }

  static async set({ key, value, tab_specific }) {
    return new Promise((resolve, reject) => {
      chrome.runtime.sendMessage(
        { type: "KV_SET", label: { key, value, tab_specific } },
        (response) => (response ? resolve(response) : reject()),
      );
    });
  }
}

function SimulateMouseClick(element, clientX = null, clientY = null) {
  if (!element) return;
  if (clientX === null || clientY === null) {
    const box = element.getBoundingClientRect();
    clientX = box.left + box.width / 2;
    clientY = box.top + box.height / 2;
  }
  if (isNaN(clientX) || isNaN(clientY)) return;

  for (const eventName of [
    "mouseover",
    "mouseenter",
    "mousedown",
    "mouseup",
    "click",
    "mouseout",
  ]) {
    const detail = eventName === "mouseover" ? 0 : 1;
    element.dispatchEvent(
      new MouseEvent(eventName, {
        detail,
        view: window,
        bubbles: true,
        cancelable: true,
        clientX,
        clientY,
      }),
    );
  }
}
