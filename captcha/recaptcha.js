"use strict";

// reCAPTCHA solver — adapted from rektCaptcha (MIT, based on NopeCHA).
// Uses onnxruntime-web (ort.min.js, loaded before this script) for ML inference
// and Canvas API for image processing (replacing jimp from the original).

ort.env.wasm.numThreads = 1;
ort.env.wasm.proxy = false;
ort.env.wasm.wasmPaths = {
  "ort-wasm.wasm": chrome.runtime.getURL("captcha/dist/ort-wasm.wasm"),
  "ort-wasm-threaded.wasm": chrome.runtime.getURL("captcha/dist/ort-wasm-threaded.wasm"),
  "ort-wasm-simd.wasm": chrome.runtime.getURL("captcha/dist/ort-wasm-simd.wasm"),
  "ort-wasm-simd-threaded.wasm": chrome.runtime.getURL("captcha/dist/ort-wasm-simd-threaded.wasm"),
};

// --- image helpers (Canvas API, replacing jimp) ---

async function loadImage(url) {
  const res = await fetch(url);
  const blob = await res.blob();
  const bitmap = await createImageBitmap(blob);
  const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
  const ctx = canvas.getContext("2d");
  ctx.drawImage(bitmap, 0, 0);
  return { canvas, ctx, width: bitmap.width, height: bitmap.height };
}

function getPixelData(img) {
  return img.ctx.getImageData(0, 0, img.width, img.height).data;
}

function resizeImage(img, w, h) {
  const canvas = new OffscreenCanvas(w, h);
  const ctx = canvas.getContext("2d");
  ctx.drawImage(img.canvas, 0, 0, w, h);
  return { canvas, ctx, width: w, height: h };
}

function cropImage(img, x, y, w, h) {
  const canvas = new OffscreenCanvas(w, h);
  const ctx = canvas.getContext("2d");
  ctx.drawImage(img.canvas, x, y, w, h, 0, 0, w, h);
  return { canvas, ctx, width: w, height: h };
}

// --- tensor helpers ---

function imageDataToTensor(img, dims, normalize = true) {
  const data = getPixelData(img);
  const [redArray, greenArray, blueArray] = [[], [], []];
  for (let i = 0; i < data.length; i += 4) {
    redArray.push(data[i]);
    greenArray.push(data[i + 1]);
    blueArray.push(data[i + 2]);
  }
  const transposed = redArray.concat(greenArray, blueArray);
  const float32 = new Float32Array(transposed.map((x) => x / 255.0));
  if (normalize) {
    const mean = [0.485, 0.456, 0.406];
    const std = [0.229, 0.224, 0.225];
    for (let i = 0; i < float32.length; i++) {
      float32[i] = (float32[i] - mean[i % 3]) / std[i % 3];
    }
  }
  return new ort.Tensor("float32", float32, dims);
}

function softmax(x) {
  const ex = x.map((v) => Math.exp(v));
  const sum = ex.reduce((a, b) => a + b, 0);
  return ex.map((v) => v / sum);
}

const overflowBoxes = (box, maxSize) => {
  box[0] = box[0] >= 0 ? box[0] : 0;
  box[1] = box[1] >= 0 ? box[1] : 0;
  box[2] = box[0] + box[2] <= maxSize ? box[2] : maxSize - box[0];
  box[3] = box[1] + box[3] <= maxSize ? box[3] : maxSize - box[1];
  return box;
};

// --- reCAPTCHA DOM helpers ---

(async () => {
  const modelLabel = [
    "bicycle",
    "bridge",
    "bus",
    "car",
    "chimney",
    "crosswalk",
    "fire_hydrant",
    "motorcycle",
    "mountain_or_hill",
    "palm_tree",
    "parking_meter",
    "stair",
    "taxi",
    "tractor",
    "traffic_light",
  ];

  const normalizedLabel = {
    bicycles: "bicycle",
    bridges: "bridge",
    buses: "bus",
    cars: "car",
    chimneys: "chimney",
    crosswalks: "crosswalk",
    fire_hydrants: "fire_hydrant",
    motorcycles: "motorcycle",
    mountains: "mountain_or_hill",
    palm_trees: "palm_tree",
    taxis: "taxi",
    stairs: "stair",
    traffic_lights: "traffic_light",
    tractors: "tractor",
    vehicles: "car",
  };

  function isWidgetFrame() {
    return document.querySelector(".recaptcha-checkbox") !== null;
  }

  function isImageFrame() {
    return document.querySelector("#rc-imageselect") !== null;
  }

  function openImageFrame() {
    SimulateMouseClick(document.querySelector("#recaptcha-anchor"));
  }

  function isInvalidConfig() {
    return document.querySelector(".rc-anchor-error-message") !== null;
  }

  function isRateLimited() {
    return document.querySelector(".rc-doscaptcha-header") !== null;
  }

  function isSolved() {
    const widgetSolved =
      document.querySelector(".recaptcha-checkbox")?.getAttribute("aria-checked") === "true";
    const imageSolved = document.querySelector("#recaptcha-verify-button")?.disabled;
    return widgetSolved || imageSolved;
  }

  function onImagesReady(timeout = 15000) {
    return new Promise(async (resolve) => {
      const start = Date.now();
      while (true) {
        const tiles = document.querySelectorAll(".rc-imageselect-tile");
        const loading = document.querySelectorAll(".rc-imageselect-dynamic-selected");
        if (tiles.length > 0 && loading.length === 0) return resolve(true);
        if (Date.now() - start > timeout) return resolve(false);
        await Time.sleep(100);
      }
    });
  }

  let lastUrlsHash = null;

  function onTaskReady(interval = 500) {
    return new Promise((resolve) => {
      let checking = false;
      const check = setInterval(async () => {
        if (checking) return;
        checking = true;

        const lines = document
          .querySelector(".rc-imageselect-instructions")
          ?.innerText?.split("\n");
        let task =
          lines?.length > 1 ? lines.slice(0, 2).join(" ").replace(/\s+/g, " ").trim() : null;
        if (!task) {
          checking = false;
          return;
        }

        const isHard = lines.length === 3;
        const cells = [...document.querySelectorAll("table tr td")];
        if (cells.length !== 9 && cells.length !== 16) {
          checking = false;
          return;
        }

        const urls = Array(cells.length).fill(null);
        let backgroundUrl = null;
        let hasSecondaryImages = false;

        for (let i = 0; i < cells.length; i++) {
          const img = cells[i]?.querySelector("img");
          if (!img) {
            checking = false;
            return;
          }
          const url = img.src?.trim();
          if (!url) {
            checking = false;
            return;
          }
          if (img.naturalWidth >= 300) {
            backgroundUrl = url;
          } else if (img.naturalWidth === 100) {
            urls[i] = url;
            hasSecondaryImages = true;
          }
        }
        if (hasSecondaryImages) backgroundUrl = null;

        const urlsHash = JSON.stringify([backgroundUrl, urls]);
        if (lastUrlsHash === urlsHash) {
          checking = false;
          return;
        }
        lastUrlsHash = urlsHash;

        clearInterval(check);
        checking = false;
        return resolve({ task, isHard, cells, backgroundUrl, urls });
      }, interval);
    });
  }

  function submit() {
    SimulateMouseClick(document.querySelector("#recaptcha-verify-button"));
  }

  function reload() {
    SimulateMouseClick(document.querySelector("#recaptcha-reload-button"));
  }

  function gotSolveIncorrect() {
    return document.querySelector(".rc-imageselect-incorrect-response")?.style.display === "";
  }

  function gotSolveError() {
    const selectors = [
      ".rc-imageselect-error-select-more",
      ".rc-imageselect-error-dynamic-more",
      ".rc-imageselect-error-select-something",
    ];
    for (const sel of selectors) {
      const el = document.querySelector(sel);
      if (el?.style.display === "" || el?.tabIndex === 0) return true;
    }
    return false;
  }

  function isCellSelected(cell) {
    try {
      return cell.classList.contains("rc-imageselect-tileselected");
    } catch {
      return false;
    }
  }

  /**
   * The captcha solver switched off in this tab (a manual bid's panel; the
   * user, 2026-12-28). Unanswered: off till the next look, a second later.
   */
  async function isOff() {
    const off = await KVStorage.get({ key: "captcha_off", tab_specific: true }).catch(() => null);
    return off?.value !== false;
  }

  // --- widget frame: click the checkbox to open the image challenge ---

  async function onWidgetFrame() {
    const isVisible = await KVStorage.get({ key: "recaptcha_widget_visible", tab_specific: true });
    if (isVisible.value !== true) return;
    if (isSolved()) {
      wasSolved = true;
      return;
    }
    wasSolved = false;
    await Time.sleep(500);
    // Tora Aider holding it: a form still being filled (a JazzHR job's, whose
    // Human Check is up from the start) — its box left alone till the fields
    // are in — or switched off. Unanswered: held till the next look.
    const held = await KVStorage.get({ key: "recaptcha_hold", tab_specific: true }).catch(
      () => null,
    );
    if (held?.value !== false) return;
    openImageFrame();
  }

  // --- image frame: solve the challenge ---

  async function onImageFrame(settings) {
    const isVisible = await KVStorage.get({ key: "recaptcha_image_visible", tab_specific: true });
    if (isVisible.value !== true) return;
    if (isSolved() || isRateLimited() || isInvalidConfig()) return;
    if (await isOff()) return;

    if (!wasIncorrect && gotSolveIncorrect()) {
      solvedUrls = [];
      wasIncorrect = true;
    } else {
      wasIncorrect = false;
    }

    if (gotSolveError()) {
      solvedUrls = [];
      return reload();
    }

    const isReady = await onImagesReady();
    if (!isReady) return;

    const { task, isHard, cells, backgroundUrl, urls } = await onTaskReady();
    // Switched off meanwhile: these pictures left, and read afresh once it's on.
    const stopped = async () => {
      if (!(await isOff())) return false;
      lastUrlsHash = null;
      return true;
    };
    if (await stopped()) return;

    const imageUrls = [];
    const n = cells.length === 9 ? 3 : 4;
    let clickableCells = [];

    if (backgroundUrl === null) {
      urls.forEach((url, i) => {
        if (url && !solvedUrls.includes(url)) {
          imageUrls.push(url);
          clickableCells.push(cells[i]);
        }
      });
    } else {
      imageUrls.push(backgroundUrl);
      clickableCells = cells;
    }

    const data = Array(16).fill(false);
    let label = task
      .replace("Select all squares with", "")
      .replace("Select all images with", "")
      .trim()
      .replace(/^(a|an)\s+/i, "")
      .toLowerCase()
      .replace(" ", "_");
    label = normalizedLabel[label] || label;

    // Load images via Canvas API.
    const subImages = [];
    if (backgroundUrl === null) {
      for (const url of imageUrls) {
        subImages.push(await loadImage(url));
      }
    } else {
      const image = await loadImage(backgroundUrl);
      if (n === 4) {
        subImages.push(image);
      } else {
        const cropSize = image.width / n;
        for (let i = 0; i < n; i++) {
          for (let j = 0; j < n; j++) {
            subImages.push(cropImage(image, j * cropSize, i * cropSize, cropSize, cropSize));
          }
        }
      }
    }
    if (subImages.length === 0) return;

    // --- 3x3 grid: per-tile classification ---
    if (n === 3) {
      const modelURL = chrome.runtime.getURL(`captcha/models/${label}.ort`);
      const fetchModel = await fetch(modelURL).catch((err) => {
        console.log("rektCaptcha: error getting model", err);
        return reload();
      });
      if (!fetchModel?.arrayBuffer) return;

      const modelBuffer = await fetchModel.arrayBuffer();
      const session = await ort.InferenceSession.create(modelBuffer);

      const outputs = {};
      for (let i = 0; i < subImages.length; i++) {
        const resized = resizeImage(subImages[i], 224, 224);
        const input = imageDataToTensor(resized, [1, 3, 224, 224]);
        const result = await session.run({ input });
        const output = result[session.outputNames[0]].data;
        outputs[i] = softmax(Array.from(output))[1];
      }

      const sorted = Object.keys(outputs).sort((a, b) => outputs[b] - outputs[a]);
      let possibleTrue = sorted.filter((idx) => outputs[idx] > 0.7);

      if (![3, 4].includes(possibleTrue.length) && subImages.length === 9) {
        possibleTrue = sorted.slice(0, 3);
        if (sorted.length > 3 && outputs[sorted[2]] - outputs[sorted[3]] < 0.025) {
          possibleTrue = sorted.slice(0, 4);
        }
      } else if ([3, 4].includes(subImages.length) && possibleTrue.length === 0) {
        possibleTrue = sorted.filter((idx) => outputs[idx] > 0.6);
      }
      possibleTrue.forEach((idx) => (data[idx] = true));
    }

    // --- 4x4 grid: YOLOv5 segmentation ---
    if (n === 4) {
      const imageSize = 320;
      const modelURL = chrome.runtime.getURL("captcha/models/yolov5-seg.ort");
      const fetchModel = await fetch(modelURL);
      if (fetchModel.status !== 200) {
        console.log("rektCaptcha: error getting model", fetchModel, label);
        return reload();
      }

      const modelBuffer = await fetchModel.arrayBuffer();
      const nmsConfig = new ort.Tensor("float32", new Float32Array([10, 0.25, 0.1]));
      const [segmentation, mask, nms] = await Promise.all([
        ort.InferenceSession.create(modelBuffer),
        ort.InferenceSession.create(chrome.runtime.getURL("captcha/models/mask-yolov5-seg.ort")),
        ort.InferenceSession.create(chrome.runtime.getURL("captcha/models/nms-yolov5-det.ort")),
      ]);

      const inputImage = resizeImage(subImages[0], imageSize, imageSize);
      const inputTensor = imageDataToTensor(inputImage, [1, 3, imageSize, imageSize], false);
      const { output0, output1 } = await segmentation.run({ images: inputTensor });
      const nmsOutput = await nms.run({ detection: output0, config: nmsConfig });
      const selectedIdx = nmsOutput[nms.outputNames[0]];

      const gridWidth = imageSize / 4;
      const gridPixel = gridWidth ** 2;

      for (let i = 0; i < selectedIdx.data.length; i++) {
        const idx = selectedIdx.data[i];
        const numClass = modelLabel.length;
        const selectedData = output0.data.slice(idx * output0.dims[2], (idx + 1) * output0.dims[2]);
        const scores = selectedData.slice(5, 5 + numClass);
        const labelName = modelLabel[Array.from(scores).indexOf(Math.max(...scores))];
        if (labelName !== label) continue;

        let box = Array.from(selectedData.slice(0, 4));
        box = overflowBoxes(
          [box[0] - 0.5 * box[2], box[1] - 0.5 * box[3], box[2], box[3]],
          imageSize,
        );

        const detectionTensor = new ort.Tensor(
          "float32",
          new Float32Array([...box, ...selectedData.slice(5 + numClass)]),
        );
        const maskConfig = new ort.Tensor(
          "float32",
          new Float32Array([imageSize, box[0], box[1], box[2], box[3], 255, 55, 199, 120]),
        );
        const maskOutput = await mask.run({
          detection: detectionTensor,
          mask: output1,
          config: maskConfig,
        });
        const maskFilter = maskOutput[mask.outputNames[0]];

        const gridMask = Array.from({ length: 4 }, () => Array.from({ length: 4 }, () => 0));
        for (let px = 0; px < imageSize * imageSize; px++) {
          if (maskFilter.data[px * 4 + 3] > 0) {
            const gx = Math.floor((px % imageSize) / gridWidth);
            const gy = Math.floor(Math.floor(px / imageSize) / gridWidth);
            gridMask[gy][gx] += 1;
          }
        }
        for (let j = 0; j < 16; j++) {
          if (gridMask[Math.floor(j / 4)][j % 4] / gridPixel > 0.1) {
            data[j] = true;
          }
        }
      }
    }

    // --- click the matching tiles ---

    let clicks = 0;
    for (let i = 0; i < data.length; i++) {
      if (!data[i]) continue;
      clicks++;
      if (!isCellSelected(clickableCells[i])) {
        if (await stopped()) return;
        SimulateMouseClick(clickableCells[i]);
        await Time.sleep(settings.recaptcha_click_delay_time);
      }
    }

    if (await stopped()) return;
    for (const url of urls) {
      solvedUrls.push(url);
      if (solvedUrls.length > 9) solvedUrls.shift();
    }

    await Time.sleep(settings.recaptcha_solve_delay_time);
    if (await stopped()) return;

    if (
      (n === 3 && isHard && clicks === 0 && (await onImagesReady())) ||
      (n === 3 && !isHard) ||
      (n === 4 && clicks !== 0)
    ) {
      await Time.sleep(200);
      return submit();
    } else if (n === 4 && clicks === 0) {
      return reload();
    }
  }

  // --- config (fixed, not user-changeable) ---

  const SETTINGS = {
    recaptcha_click_delay_time: 300,
    recaptcha_solve_delay_time: 1000,
  };

  // --- main loop ---

  let wasSolved = false;
  let wasIncorrect = false;
  let solvedUrls = [];

  while (true) {
    await Time.sleep(1000);
    if (!chrome.runtime?.id) continue;

    if (isWidgetFrame()) {
      await onWidgetFrame();
    } else if (isImageFrame()) {
      await onImageFrame(SETTINGS);
    }
  }
})();
