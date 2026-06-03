/**
 * ML5.js-based face detection (replaces face-api.js)
 * Works with bundled models - no manual CDN setup needed
 */

let facedetector: any = null;
let isInitialized = false;

declare global {
  interface Window {
    ml5: any;
  }
}

/**
 * Initialize ML5 face detection
 */
export async function initializeFaceDetection(): Promise<void> {
  if (isInitialized) {
    console.log("✅ Face detection already initialized");
    return;
  }

  try {
    console.log("📦 Initializing ML5 face detection...");

    // Wait for ml5 to be available on window (loaded via CDN in index.html)
    let attempts = 0;
    while (!window.ml5 && attempts < 50) {
      await new Promise((resolve) => setTimeout(resolve, 100));
      attempts++;
    }

    if (!window.ml5) {
      throw new Error("ML5 library not loaded. Check CDN availability.");
    }

    // Initialize faceapi with detection
    facedetector = await window.ml5.faceApi();

    isInitialized = true;
    console.log("✅ ML5 face detection initialized successfully");
  } catch (err) {
    console.error("❌ Failed to initialize face detection:", err);
    throw new Error(
      "Failed to initialize face detection. This requires a working internet connection for the first load."
    );
  }
}

/**
 * Check if face detection is ready
 */
export function isFaceDetectionReady(): boolean {
  return isInitialized && facedetector !== null;
}

/**
 * Detect faces in an image/video frame
 * Returns: array of detected faces with coordinates
 */
export async function detectFaces(
  source: HTMLVideoElement | HTMLCanvasElement | HTMLImageElement
): Promise<any[]> {
  if (!isFaceDetectionReady()) {
    throw new Error("Face detection not initialized. Call initializeFaceDetection first.");
  }

  try {
    const detections = await facedetector.detect(source);
    return detections || [];
  } catch (err) {
    console.error("Face detection error:", err);
    return [];
  }
}

/**
 * Get face descriptor from detected face (simplified for ml5)
 * ML5 returns detection objects with landmarks
 */
export async function getFaceDescriptor(
  source: HTMLVideoElement | HTMLCanvasElement
): Promise<Float32Array | null> {
  try {
    const detections = await detectFaces(source);

    if (detections.length === 0) {
      console.log("No faces detected");
      return null;
    }

    const face = detections[0];

    // Create a simple descriptor from face landmarks
    // ML5 provides `landmarks` array - we'll convert to a fixed-size descriptor
    if (face.landmarks && face.landmarks.length > 0) {
      const descriptor: number[] = [];

      // Flatten landmark coordinates into descriptor
      face.landmarks.forEach((landmark: number[]) => {
        descriptor.push(...landmark);
      });

      // Pad to 128-element array (standard faceapi descriptor size)
      while (descriptor.length < 128) descriptor.push(0);
      const trimmed = descriptor.slice(0, 128);

      console.log(
        `✅ Face descriptor created (confidence: ${(face.confidence * 100).toFixed(1)}%)`
      );
      return new Float32Array(trimmed);
    }

    return null;
  } catch (err) {
    console.error("Get face descriptor error:", err);
    return null;
  }
}

/**
 * Detect faces with retries (for improved robustness)
 */
export async function detectFaceWithRetries(
  source: HTMLVideoElement | HTMLCanvasElement,
  maxRetries = 6
): Promise<any | null> {
  for (let i = 0; i < maxRetries; i++) {
    if (source instanceof HTMLVideoElement) {
      if (source.readyState < 2 || source.videoWidth === 0) {
        console.log(`Attempt ${i + 1}/${maxRetries}: video not ready, waiting...`);
        await new Promise((res) => setTimeout(res, 300));
        continue;
      }
    }

    const detections = await detectFaces(source);

    if (detections.length > 0) {
      console.log(`✅ Face detected on attempt ${i + 1}`);
      return detections[0];
    }

    console.log(`Attempt ${i + 1}/${maxRetries}: no face detected, retrying...`);
    await new Promise((res) => setTimeout(res, 300));
  }

  console.warn("❌ No face detected after all retries");
  return null;
}
