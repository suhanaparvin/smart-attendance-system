import { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate } from "react-router";
import { Camera, UserPlus, Loader2, CheckCircle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Button } from "../components/ui/button";
import { addUser } from "../utils/storage";
import {
  initializeFaceDetection,
  isFaceDetectionReady,
  detectFaceWithRetries,
  getFaceDescriptor,
} from "../utils/faceDetection";
import { toast } from "sonner";
import { useCamera } from "../hooks/useCamera";

const TOTAL_FRAMES = 15; // fast capture: ~1.5s total

// ── Status pill helper ──────────────────────────────────────────────────────
type PillVariant = "idle" | "capturing" | "processing" | "done" | "error";

function StatusPill({ variant }: { variant: PillVariant }) {
  const map: Record<PillVariant, { label: string; bg: string; color: string }> = {
    idle:       { label: "Ready",      bg: "#EEF2FF", color: "#3730A3" },
    capturing:  { label: "Capturing",  bg: "#FEF3C7", color: "#B45309" },
    processing: { label: "Processing", bg: "#DBEAFE", color: "#1D4ED8" },
    done:       { label: "Registered", bg: "#ECFDF5", color: "#047857" },
    error:      { label: "Error",      bg: "#FEE2E2", color: "#B91C1C" },
  };
  const { label, bg, color } = map[variant];
  return (
    <span
      style={{
        background: bg,
        color,
        padding: "4px 12px",
        borderRadius: 12,
        fontWeight: 600,
        fontSize: 12,
        letterSpacing: "0.02em",
      }}
    >
      {label}
    </span>
  );
}

// ── Segmented progress track (like PyQt5 app's step indicator) ─────────────
function SegmentedProgress({ current, total }: { current: number; total: number }) {
  const SEGMENTS = 10;
  const perSegment = total / SEGMENTS;
  const filledSegments = Math.floor(current / perSegment);
  const partialFill = ((current % perSegment) / perSegment) * 100;

  return (
    <div>
      {/* Numeric counter */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "baseline",
          marginBottom: 6,
        }}
      >
        <span style={{ fontSize: 12, color: "#6B7280" }}>Samples collected</span>
        <span style={{ fontSize: 22, fontWeight: 700, color: "#111827", lineHeight: 1 }}>
          {current}
          <span style={{ fontSize: 13, fontWeight: 400, color: "#9CA3AF" }}>
            /{total}
          </span>
        </span>
      </div>

      {/* Segmented track */}
      <div style={{ display: "flex", gap: 3 }}>
        {Array.from({ length: SEGMENTS }).map((_, i) => {
          const isFull = i < filledSegments;
          const isPartial = i === filledSegments;
          return (
            <div
              key={i}
              style={{
                flex: 1,
                height: 8,
                borderRadius: 4,
                background: isFull
                  ? "#7C3AED"
                  : isPartial
                  ? `linear-gradient(to right, #7C3AED ${partialFill}%, #E5E7EB ${partialFill}%)`
                  : "#E5E7EB",
                transition: "background 0.1s",
              }}
            />
          );
        })}
      </div>

      {/* Phase labels */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          marginTop: 4,
          fontSize: 10,
          color: "#9CA3AF",
        }}
      >
        <span>0%</span>
        <span>50%</span>
        <span>100%</span>
      </div>
    </div>
  );
}

// ── Main component ─────────────────────────────────────────────────────────
export function RegisterUser() {
  const navigate = useNavigate();
  const {
    videoRef,
    stream,
    isLoading: cameraLoading,
    error: cameraError,
    startCamera,
    stopCamera,
  } = useCamera();

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const frameCountRef = useRef(0);
  const lastFrameRef = useRef<string>("");

  const [modelsLoaded, setModelsLoaded] = useState(false);
  const [isCapturing, setIsCapturing] = useState(false);
  const [frameCount, setFrameCount] = useState(0);
  const [pillVariant, setPillVariant] = useState<PillVariant>("idle");
  const [faceDetectedLive, setFaceDetectedLive] = useState(false);

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    department: "",
  });

  // ── Load models ───────────────────────────────────────────────────────────
  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (isFaceDetectionReady()) {
        setModelsLoaded(true);
        return;
      }
      toast.loading(
        "Initializing face detection (this may take a moment on first load)...",
        { id: "reg-models" }
      );
      try {
        await initializeFaceDetection();
        if (!cancelled) {
          setModelsLoaded(true);
          toast.success("✅ Face detection ready!", { id: "reg-models" });
        }
      } catch (err: any) {
        if (!cancelled) {
          const msg = err?.message || "Failed to initialize face detection";
          toast.error(`❌ ${msg}`, { id: "reg-models", duration: 8000 });
          setModelsLoaded(false);
          console.error("Face detection init failed:", err);
        }
      }
    })();
    return () => {
      cancelled = true;
      stopCamera();
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, []);

  // ── Capture frame ─────────────────────────────────────────────────────────
  const captureFrame = useCallback((): string | null => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return null;
    if (video.readyState < 2 || video.videoWidth === 0) return null;

    const w = video.videoWidth;
    const h = video.videoHeight;
    canvas.width = w;
    canvas.height = h;

    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(video, 0, 0, w, h);

    // Green guide box (matches PyQt5 rectangle drawn on frame)
    ctx.strokeStyle = "#22C55E";
    ctx.lineWidth = 3;
    ctx.strokeRect(w * 0.25, h * 0.1, w * 0.5, h * 0.8);

    return canvas.toDataURL("image/jpeg", 0.8);
  }, [videoRef]);

  // Stores the first successfully captured descriptor during frame collection
  const descriptorRef = useRef<Float32Array | null>(null);

  // ── Try to grab descriptor from current video frame ────────────────────────
  const tryGrabDescriptor = useCallback(async () => {
    const video = videoRef.current;
    if (!video || video.readyState < 2 || video.videoWidth === 0) return;

    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0);

    try {
      const result = await getFaceDescriptor(canvas);
      if (result) {
        setFaceDetectedLive(true);
        if (!descriptorRef.current) {
          descriptorRef.current = result;
          console.log("✅ Descriptor captured mid-capture");
        }
      } else {
        setFaceDetectedLive(false);
      }
    } catch {
      // silent
    }
  }, [videoRef]);

  // ── Save after frames collected ───────────────────────────────────────────
  const completeRegistration = useCallback(async () => {
    setPillVariant("processing");
    toast.loading("Saving registration...", { id: "reg-save" });

    try {
      let descriptor = descriptorRef.current;
      console.log("Step 1: Check mid-capture descriptor:", descriptor ? "✅ Found" : "❌ Not found");

      // Fallback: try once more from live video if mid-capture grab failed
      if (!descriptor) {
        console.warn("No descriptor from capture phase, trying fallback with 8 retries...");
        const video = videoRef.current;
        if (video) {
          try {
            // Use detectFaceWithRetries to get face, then extract descriptor
            const faceDetection = await detectFaceWithRetries(video, 8);
            if (faceDetection) {
              descriptor = await getFaceDescriptor(video);
            }
          } catch (err) {
            console.warn("Video fallback error:", err);
          }
          console.log("Step 2: After video fallback:", descriptor ? "✅ Found" : "❌ Not found");
        }
      }

      // Last resort: try from last captured frame canvas
      if (!descriptor) {
        console.warn("Fallback from video failed, trying last frame canvas...");
        const canvas = canvasRef.current;
        if (canvas) {
          try {
            descriptor = await getFaceDescriptor(canvas);
          } catch (err) {
            console.warn("Canvas fallback error:", err);
          }
          console.log("Step 3: After canvas fallback:", descriptor ? "✅ Found" : "❌ Not found");
        }
      }

      if (!descriptor) {
        console.error("❌ FAILED: No face descriptor after all attempts");
        toast.error(
          "Face not detected. Ensure your face is well-lit, centred in the green box, and try again.",
          { id: "reg-save", duration: 6000 }
        );
        setIsCapturing(false);
        setPillVariant("error");
        return;
      }

      console.log("Step 4: Creating user with descriptor...");
      const descriptorArray = Array.from(descriptor);
      console.log("Descriptor array length:", descriptorArray.length);

      addUser({
        name: formData.name,
        email: formData.email,
        department: formData.department,
        faceData: lastFrameRef.current,
        faceDescriptor: descriptorArray,
        frameCount: TOTAL_FRAMES,
      });

      console.log("✅ User saved successfully");
      
      // Show explicit face registration success
      toast.success("✅ Face registered successfully!", { id: "face-reg", duration: 3000 });
      
      setPillVariant("done");
      toast.success(`${formData.name} registered and ready for attendance!`, { id: "reg-save", duration: 2000 });

      setFormData({ name: "", email: "", department: "" });
      setFrameCount(0);
      frameCountRef.current = 0;
      descriptorRef.current = null;
      stopCamera();

      setTimeout(() => navigate("/registered-users"), 2000);
    } catch (err) {
      console.error("Registration error:", err);
      toast.error("Registration failed. Please try again.", { id: "reg-save" });
      setIsCapturing(false);
      setPillVariant("error");
    }
  }, [formData, videoRef, canvasRef, stopCamera, navigate]);

  // ── Start capture ─────────────────────────────────────────────────────────
  const startCapture = async () => {
    if (!formData.name.trim() || !formData.email.trim() || !formData.department.trim()) {
      toast.error("Please fill in all fields before registering");
      return;
    }
    if (!stream) { toast.error("Please start the camera first"); return; }
    const video = videoRef.current;
    if (!video || video.videoWidth === 0) {
      toast.error("Camera not ready yet, please wait a moment and try again");
      return;
    }
    if (!modelsLoaded) { toast.error("Face models not loaded yet, please wait"); return; }

    setIsCapturing(true);
    setPillVariant("capturing");
    setFrameCount(0);
    frameCountRef.current = 0;
    descriptorRef.current = null; // reset from any previous attempt

    // Try grabbing a descriptor early (every 10 frames) so we have it ready
    let descriptorAttempts = 0;

    const interval = setInterval(async () => {
      const frame = captureFrame();
      if (!frame) return;

      lastFrameRef.current = frame;
      frameCountRef.current += 1;
      setFrameCount(frameCountRef.current);

      // Attempt descriptor grab every 10 frames (non-blocking, max 8 attempts)
      if (!descriptorRef.current && descriptorAttempts < 8 && frameCountRef.current % 10 === 0) {
        descriptorAttempts++;
        tryGrabDescriptor();
      }

      if (frameCountRef.current >= TOTAL_FRAMES) {
        clearInterval(interval);
        intervalRef.current = null;
        setIsCapturing(false);
        completeRegistration();
      }
    }, 100);

    intervalRef.current = interval;
  };

  // ── Poll face detection while camera is open but not capturing ──────────
  useEffect(() => {
    if (!stream || isCapturing || !modelsLoaded) return;
    const poll = setInterval(() => { tryGrabDescriptor(); }, 1500);
    return () => clearInterval(poll);
  }, [stream, isCapturing, modelsLoaded, tryGrabDescriptor]);

  useEffect(() => {
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, []);

  const progress = Math.round((frameCount / TOTAL_FRAMES) * 100);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold text-gray-900">Register User</h1>
        <p className="text-gray-600 mt-1">
          Register new user with face recognition ({TOTAL_FRAMES} frames)
        </p>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">

        {/* ── Form ── */}
        <Card className="border-purple-100">
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span>User Information</span>
              <StatusPill variant={pillVariant} />
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="name">Full Name</Label>
              <Input
                id="name"
                placeholder="Enter full name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                disabled={isCapturing}
              />
            </div>

            <div>
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="Enter email address"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                disabled={isCapturing}
              />
            </div>

            <div>
              <Label htmlFor="department">Department</Label>
              <Input
                id="department"
                placeholder="Enter department"
                value={formData.department}
                onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                disabled={isCapturing}
              />
            </div>

            {/* ── Progress section (visible only after capture starts) ── */}
            {(isCapturing || frameCount > 0) && (
              <div
                style={{
                  background: "#F5F3FF",
                  borderRadius: 12,
                  padding: "14px 16px",
                  marginTop: 8,
                }}
              >
                <SegmentedProgress current={frameCount} total={TOTAL_FRAMES} />

                {/* Elapsed time estimate */}
                <p style={{ fontSize: 12, color: "#7C3AED", marginTop: 8 }}>
                  {isCapturing
                    ? `~${Math.ceil(((TOTAL_FRAMES - frameCount) * 100) / 1000)}s remaining`
                    : frameCount >= TOTAL_FRAMES
                    ? "Capture complete — processing…"
                    : ""}
                </p>
              </div>
            )}

            <div className="pt-2 space-y-2">
              {!stream ? (
                <Button
                  onClick={startCamera}
                  className="w-full bg-purple-600 hover:bg-purple-700"
                  disabled={cameraLoading}
                >
                  {cameraLoading ? (
                    <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Starting Camera...</>
                  ) : (
                    <><Camera className="w-4 h-4 mr-2" />Start Camera</>
                  )}
                </Button>
              ) : (
                <Button
                  onClick={startCapture}
                  disabled={isCapturing || !modelsLoaded || pillVariant === "done" || pillVariant === "processing"}
                  className="w-full bg-green-600 hover:bg-green-700"
                >
                  {isCapturing ? (
                    <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Capturing… {frameCount}/{TOTAL_FRAMES}</>
                  ) : pillVariant === "processing" ? (
                    <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Processing…</>
                  ) : pillVariant === "done" ? (
                    <><CheckCircle className="w-4 h-4 mr-2" />Registered!</>
                  ) : (
                    <><UserPlus className="w-4 h-4 mr-2" />Start Registration</>
                  )}
                </Button>
              )}

              {stream && !isCapturing && pillVariant !== "done" && (
                <Button
                  onClick={stopCamera}
                  variant="outline"
                  className="w-full border-red-200 text-red-600 hover:bg-red-50"
                >
                  Stop Camera
                </Button>
              )}

              {cameraError && (
                <p className="text-sm text-red-500 mt-1">{cameraError}</p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* ── Camera Feed ── */}
        <Card className="border-purple-100">
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span>Camera Feed</span>
              {isCapturing && (
                <span
                  style={{
                    background: "#FEF3C7",
                    color: "#B45309",
                    padding: "4px 12px",
                    borderRadius: 12,
                    fontWeight: 700,
                    fontSize: 14,
                    fontVariantNumeric: "tabular-nums",
                  }}
                >
                  {frameCount}/{TOTAL_FRAMES}
                </span>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="relative aspect-video bg-gray-900 rounded-lg overflow-hidden">
              {stream ? (
                <>
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="w-full h-full object-cover"
                  />
                  <canvas ref={canvasRef} className="hidden" />

                  {/* ── Live face detected indicator ── */}
                  {stream && !isCapturing && pillVariant === "idle" && (
                    <div
                      style={{
                        position: "absolute",
                        top: 10,
                        left: 10,
                        display: "flex",
                        alignItems: "center",
                        gap: 6,
                        background: faceDetectedLive
                          ? "rgba(4,120,87,0.85)"
                          : "rgba(180,83,9,0.85)",
                        color: "#fff",
                        padding: "5px 12px",
                        borderRadius: 8,
                        fontSize: 12,
                        fontWeight: 600,
                      }}
                    >
                      <span
                        style={{
                          width: 8,
                          height: 8,
                          borderRadius: "50%",
                          background: "#fff",
                          display: "inline-block",
                        }}
                      />
                      {faceDetectedLive ? "Face detected" : "No face detected"}
                    </div>
                  )}

                  {/* ── Capturing banner (mirrors PyQt2 putText overlay) ── */}
                  {isCapturing && (
                    <div className="absolute top-3 left-3 right-3">
                      <div
                        style={{
                          background: "rgba(239,68,68,0.9)",
                          color: "#fff",
                          padding: "8px 16px",
                          borderRadius: 10,
                          textAlign: "center",
                          fontWeight: 600,
                          fontSize: 14,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          gap: 8,
                        }}
                        className="animate-pulse"
                      >
                        {/* Blinking dot */}
                        <span
                          style={{
                            width: 8,
                            height: 8,
                            borderRadius: "50%",
                            background: "#fff",
                            display: "inline-block",
                          }}
                        />
                        Hold Still — Frame {frameCount}/{TOTAL_FRAMES}
                      </div>
                    </div>
                  )}

                  {/* Processing overlay */}
                  {pillVariant === "processing" && (
                    <div
                      className="absolute inset-0 flex flex-col items-center justify-center"
                      style={{ background: "rgba(0,0,0,0.55)" }}
                    >
                      <Loader2 className="w-10 h-10 text-white animate-spin mb-3" />
                      <p style={{ color: "#fff", fontWeight: 600, fontSize: 15 }}>
                        Extracting face data…
                      </p>
                    </div>
                  )}

                  {/* Done overlay */}
                  {pillVariant === "done" && (
                    <div
                      className="absolute inset-0 flex flex-col items-center justify-center"
                      style={{ background: "rgba(4,120,87,0.75)" }}
                    >
                      <CheckCircle className="w-12 h-12 text-white mb-2" />
                      <p style={{ color: "#fff", fontWeight: 700, fontSize: 16 }}>
                        Registered!
                      </p>
                    </div>
                  )}

                  {/* ── Full-width progress bar at bottom of video ── */}
                  {isCapturing && (
                    <div className="absolute bottom-0 left-0 right-0 h-2 bg-gray-800">
                      <div
                        className="h-full transition-all duration-100"
                        style={{
                          width: `${progress}%`,
                          background:
                            progress < 40
                              ? "#7C3AED"
                              : progress < 80
                              ? "#6D28D9"
                              : "#4C1D95",
                        }}
                      />
                    </div>
                  )}
                </>
              ) : (
                <div className="absolute inset-0 flex flex-col items-center justify-center text-gray-400">
                  <Camera className="w-16 h-16 mb-4" />
                  <p className="text-center">Click "Start Camera" to begin</p>
                </div>
              )}
            </div>

            {/* Instructions */}
            <div className="mt-4 p-4 bg-purple-50 rounded-lg">
              <h4 className="font-semibold text-purple-900 mb-2">Instructions:</h4>
              <ul className="text-sm text-purple-700 space-y-1">
                <li>• Fill in all user information first</li>
                <li>• Start camera and wait for video to appear</li>
                <li>• Click Start Registration and hold still</li>
                <li>• Registration takes ~10 seconds (100 frames)</li>
              </ul>
            </div>
          </CardContent>
        </Card>

      </div>
    </div>
  );
}