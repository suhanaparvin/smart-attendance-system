import * as faceapi from "face-api.js";

const MODEL_PATH = "/models";
// Corrected CDN path that actually works for face-api.js v0.22.2
const MODEL_CDN_PRIMARY = "https://cdn.jsdelivr.net/npm/@vladmandic/face-api/dist/models/";
const MODEL_CDN_FALLBACK = "https://unpkg.com/face-api.js@0.22.2/weights/";

let modelsAreLoaded = false;
let loadingPromise: Promise<void> | null = null;

const loadModelsFrom = async (basePath: string) => {
  await Promise.all([
    faceapi.nets.tinyFaceDetector.loadFromUri(basePath),
    faceapi.nets.faceLandmark68Net.loadFromUri(basePath),
    faceapi.nets.faceRecognitionNet.loadFromUri(basePath),
    faceapi.nets.faceExpressionNet.loadFromUri(basePath),
  ]);
};

export async function loadFaceModels(): Promise<void> {
  if (modelsAreLoaded) {
    console.log("✅ Models already loaded");
    return;
  }

  if (loadingPromise) {
    console.log("⏳ Models already loading, waiting...");
    return loadingPromise;
  }

  const timeout = (ms: number) =>
    new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error(`Timeout after ${ms}ms`)), ms)
    );

  loadingPromise = (async () => {
    // Try local models first (must place files in /public/models/)
    try {
      console.log("📦 Attempting local /models...");
      await Promise.race([loadModelsFrom(MODEL_PATH), timeout(10000)]);
      modelsAreLoaded = true;
      console.log("✅ Local models loaded successfully");
      return;
    } catch (localErr) {
      console.warn("⚠️  Local models failed, trying primary CDN...", localErr);
    }

    // Try primary CDN (working vladmandic mirror)
    try {
      console.log("🌐 Trying primary CDN (@vladmandic)...");
      await Promise.race([loadModelsFrom(MODEL_CDN_PRIMARY), timeout(30000)]);
      modelsAreLoaded = true;
      console.log("✅ Primary CDN models loaded successfully");
      return;
    } catch (cdnPrimaryErr) {
      console.warn("⚠️  Primary CDN failed, trying fallback CDN...", cdnPrimaryErr);
    }

    // Try fallback CDN
    try {
      console.log("🌐 Trying fallback CDN (unpkg)...");
      await Promise.race([loadModelsFrom(MODEL_CDN_FALLBACK), timeout(30000)]);
      modelsAreLoaded = true;
      console.log("✅ Fallback CDN models loaded successfully");
      return;
    } catch (cdnFallbackErr) {
      modelsAreLoaded = false;
      loadingPromise = null;
      console.error("❌ All CDN attempts failed", cdnFallbackErr);
      throw new Error(
        "Failed to load face recognition models from all sources. Please ensure internet connection or place model files in /public/models/ directory."
      );
    }
  })();

  return loadingPromise;
}

export function areFaceModelsLoaded(): boolean {
  return modelsAreLoaded;
}

// FIX 1: Very low scoreThreshold (0.15) allows dim/side faces to register.
// FIX 2: Larger inputSize (512) captures more facial detail per frame.
export function getFaceDetectorOptions() {
  return new faceapi.TinyFaceDetectorOptions({
    inputSize: 512,
    scoreThreshold: 0.15,
  });
}

function delay(ms: number) {
  return new Promise((res) => setTimeout(res, ms));
}

// FIX 3: Draw video onto a canvas before detecting.
// Calling detectSingleFace() directly on a <video> element often fails because
// face-api reads a blank/mid-decode frame. A canvas snapshot gives a stable image.
function videoToCanvas(video: HTMLVideoElement): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(video, 0, 0);
  return canvas;
}

/**
 * Detect a single face descriptor from a video element.
 *
 * Key fixes vs original:
 *  - Snapshots video to canvas before each detection attempt (most common fix)
 *  - 15 retries × 600ms = up to 9 seconds of attempts (was 6 × 400ms = 2.4s)
 *  - scoreThreshold lowered to 0.3 via getFaceDetectorOptions()
 *  - Logs detection score so you can tune threshold in console
 */
export async function detectFaceDescriptor(
  source: HTMLVideoElement | HTMLCanvasElement,
  retries = 6           // fast: 6 retries × 300ms = 1.8s max
): Promise<Float32Array | null> {
  for (let i = 0; i < retries; i++) {
    // Wait for video to be ready
    if (source instanceof HTMLVideoElement) {
      if (source.readyState < 2 || source.videoWidth === 0) {
        console.log(`Attempt ${i + 1}: video not ready yet, waiting...`);
        await delay(300);
        continue;
      }
    }

    // FIX 3: snapshot to canvas for a stable frame
    const input =
      source instanceof HTMLVideoElement ? videoToCanvas(source) : source;

    const result = await faceapi
      .detectSingleFace(input, getFaceDetectorOptions())
      .withFaceLandmarks()
      .withFaceDescriptor();

    if (result) {
      // Log the confidence score so you can tune scoreThreshold if needed
      console.log(
        `✅ Face detected on attempt ${i + 1} — score: ${result.detection.score.toFixed(3)}`
      );
      return result.descriptor;
    }

    console.log(`Attempt ${i + 1}/${retries}: no face detected, retrying...`);
    await delay(300);
  }

  console.warn("❌ No face detected after all retries");
  return null;
}

/**
 * Detect face + expressions for attendance marking.
 * Also uses canvas snapshot for the same stability reason.
 */
export async function detectFaceWithExpressions(videoEl: HTMLVideoElement) {
  if (!modelsAreLoaded) {
    throw new Error("Face detection models not loaded. Please wait for models to finish loading.");
  }
  if (videoEl.readyState < 2 || videoEl.videoWidth === 0) return null;

  // FIX 3 applied here too
  const canvas = videoToCanvas(videoEl);

  return faceapi
    .detectSingleFace(canvas, getFaceDetectorOptions())
    .withFaceLandmarks()
    .withFaceDescriptor()
    .withFaceExpressions();
}

export default faceapi;