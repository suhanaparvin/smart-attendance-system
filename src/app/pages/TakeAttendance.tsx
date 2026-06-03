import { useState, useRef, useEffect } from "react";
import { Camera, MapPin, Smile, Meh, Frown, CheckCircle, Loader2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { useCamera } from "../hooks/useCamera";
import { addAttendanceRecord, getUsers } from "../utils/storage";
import { getCurrentLocation, validateLocation, CAMPUS_LOCATION } from "../utils/gps";
import {
  initializeFaceDetection,
  isFaceDetectionReady,
  detectFaceWithRetries,
  getFaceDescriptor,
  detectFaces,
} from "../utils/faceDetection";
import { toast } from "sonner";

export function TakeAttendance() {
  const {
    videoRef,
    stream,
    isLoading: cameraLoading,
    error: cameraError,
    startCamera,
    stopCamera,
  } = useCamera();

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [modelsLoaded, setModelsLoaded] = useState(false);
  const [locationStatus, setLocationStatus] = useState<{
    valid: boolean;
    distance?: number;
    location?: { lat: number; lng: number };
  } | null>(null);
  const [currentLocation, setCurrentLocation] = useState<{
    lat: number;
    lng: number;
  } | null>(null);
  const [detectedUser, setDetectedUser] = useState<string | null>(null);
  const [detectedEmotion, setDetectedEmotion] = useState<
    "happy" | "neutral" | "sad"
  >("neutral");
  const [recognitionConfidence, setRecognitionConfidence] = useState<number | null>(null);

  const cameraActive = Boolean(stream);

  // ── Load face models once on mount ──────────────────────────────────────────
  useEffect(() => {
    let cancelled = false;

    (async () => {
      if (isFaceDetectionReady()) {
        setModelsLoaded(true);
        return;
      }

      toast.loading("Loading face models for attendance...", { id: "att-models" });

      try {
        await initializeFaceDetection();
        if (!cancelled) {
          setModelsLoaded(true);
          toast.success("Face recognition ready!", { id: "att-models" });
        }
      } catch (err) {
        console.error("Face model load failed:", err);
        if (!cancelled) {
          setModelsLoaded(false);
          toast.error(
            "Face models failed to load. Check network or add files to /public/models/",
            { id: "att-models" }
          );
        }
      }
    })();

    return () => {
      cancelled = true;
      stopCamera();
    };
  }, []);

  // ── GPS validation ─────────────────────────────────────────────────────────
  const checkLocation = async () => {
    try {
      toast.info("Checking GPS location...");
      const loc = await getCurrentLocation();
      setCurrentLocation(loc);
      const validation = validateLocation(loc);
      setLocationStatus({ valid: validation.valid, distance: validation.distance, location: loc });

      if (validation.valid) {
        toast.success(`Location valid — ${validation.distance}m from campus`);
      } else {
        toast.error(`Too far from campus — ${validation.distance}m away (max 500m)`);
      }
    } catch (err) {
      console.error("GPS error:", err);
      toast.error("Failed to get GPS location");
      setLocationStatus({ valid: false });
    }
  };

  const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

  // ── Take snapshot from video to canvas, return base64 ─────────────────────
  const takeSnapshot = (): string | null => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return null;
    if (video.readyState < 2 || video.videoWidth === 0) return null;

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(video, 0, 0);
    return canvas.toDataURL("image/jpeg", 0.8);
  };

  // ── Mark attendance ────────────────────────────────────────────────────────
  const captureAttendance = async () => {
    if (!cameraActive) {
      toast.error("Please start the camera first");
      return;
    }

    if (!locationStatus?.valid) {
      toast.error("GPS validation required — must be within campus");
      return;
    }

    if (!modelsLoaded) {
      toast.error("Face models not loaded yet, please wait");
      return;
    }

    const video = videoRef.current;
    if (!video || video.videoWidth === 0) {
      toast.error("Camera not ready, please wait a moment");
      return;
    }

    setIsProcessing(true);
    toast.loading("Recognizing face...", { id: "att-capture" });

    try {
      // Get all registered users that have face descriptors
      const users = getUsers();
      const usersWithFace = users.filter(
        (u) => Array.isArray(u.faceDescriptor) && u.faceDescriptor.length === 128
      );

      if (usersWithFace.length === 0) {
        toast.error("No registered faces in database. Register users first.", {
          id: "att-capture",
        });
        setIsProcessing(false);
        return;
      }

      // Build labeled descriptors for matching
      const labeledDescriptors = usersWithFace.map(
        (u) =>
          new faceapi.LabeledFaceDescriptors(u.id, [
            new Float32Array(u.faceDescriptor!),
          ])
      );

      // Detect face from live video with retries
      let detection = null;
      const maxAttempts = 8;
      for (let i = 1; i <= maxAttempts; i++) {
        detection = await detectFaceWithRetries(video, 1);
        if (detection) break;
        if (i < maxAttempts) {
          toast.loading(`No face yet (${i}/${maxAttempts}) - please center your face`, {
            id: "att-capture",
          });
          await sleep(500);
        }
      }

      if (!detection) {
        toast.error(
          "No face detected after repeated tries. Ensure good lighting and hold still.",
          { id: "att-capture" }
        );
        setIsProcessing(false);
        return;
      }

      // Get descriptor for matching
      const liveDescriptor = await getFaceDescriptor(video);
      if (!liveDescriptor) {
        toast.error("Could not extract face data. Please try again.",{ id: "att-capture" });
        setIsProcessing(false);
        return;
      }

      // Simple descriptor matching: find closest user
      let bestMatchName = null;
      let minDistance = Infinity;
      let confidence = 0;

      for (const user of usersWithFace) {
        const userDesc = new Float32Array(user.faceDescriptor!);
        let distance = 0;
        for (let j = 0; j < Math.min(liveDescriptor.length, userDesc.length); j++) {
          distance += Math.pow(liveDescriptor[j] - userDesc[j], 2);
        }
        distance = Math.sqrt(distance / Math.min(liveDescriptor.length, userDesc.length));

        if (distance < minDistance) {
          minDistance = distance;
          bestMatchName = user.name;
        }
      }

      // Threshold for match: distance < 0.6
      if (minDistance > 0.6) {
        toast.error(`Face not recognized (distance: ${minDistance.toFixed(2)}). Are you registered?`, {
          id: "att-capture",
        });
        setIsProcessing(false);
        return;
      }

      confidence = Math.max(0, Math.min(100, Math.round((1 - minDistance / 0.6) * 100)));
      setRecognitionConfidence(confidence);

      const recognizedUser = users.find((u) => u.name === bestMatchName);
      if (!recognizedUser) {
        toast.error("User not found in database. Please register again.", { id: "att-capture" });
        setIsProcessing(false);
        return;
      }

      setDetectedUser(recognizedUser.name);

      // Default emotion (ml5 doesn't provide expression analysis)
      const emotion: "happy" | "neutral" | "sad" = "neutral";
      setDetectedEmotion(emotion);

      // Determine status based on time
      const now = new Date();
      const minutesSinceMidnight = now.getHours() * 60 + now.getMinutes();
      const status: "Present" | "Late" =
        minutesSinceMidnight <= 9 * 60 ? "Present" : "Late";

      // Take snapshot for the record
      const photoData = takeSnapshot() ?? "";

      addAttendanceRecord({
        userId: recognizedUser.id,
        userName: recognizedUser.name,
        date: now.toISOString().split("T")[0],
        time: now.toTimeString().split(" ")[0],
        status,
        emotion,
        confidence: confidence,
        location: locationStatus.location!,
        photo: photoData,
      });

      // Show detailed success feedback
      const confidenceMsg = confidence ? ` (${confidence}% confidence)` : "";
      const emotionMsg = emotion !== "neutral" ? ` · Emotion: ${emotion}` : "";

      toast.success(
        `✅ Face recognized: ${recognizedUser.name}${confidenceMsg}${emotionMsg}`,
        { id: "att-capture", duration: 2000 }
      );

      toast.success(
        `✅ Attendance marked: ${status}`,
        { id: "att-status", duration: 2000 }
      );

      setTimeout(() => {
        setDetectedUser(null);
        setDetectedEmotion("neutral");
        setRecognitionConfidence(null);
      }, 3000);
    } catch (err) {
      console.error("Attendance capture error:", err);
      toast.error("Something went wrong, please try again.", {
        id: "att-capture",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const emotionIcons = {
    happy: { icon: Smile, color: "text-green-500", bg: "bg-green-100" },
    neutral: { icon: Meh, color: "text-blue-500", bg: "bg-blue-100" },
    sad: { icon: Frown, color: "text-orange-500", bg: "bg-orange-100" },
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold text-gray-900">Take Attendance</h1>
        <p className="text-gray-600 mt-1">
          Mark attendance with face recognition and GPS validation
        </p>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* ── Camera ── */}
        <div className="lg:col-span-2">
          <Card className="border-purple-100">
            <CardHeader>
              <CardTitle>Camera Feed</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="relative aspect-video bg-gray-900 rounded-lg overflow-hidden">
                {cameraActive ? (
                  <>
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      className="w-full h-full object-cover"
                    />
                    <canvas ref={canvasRef} className="hidden" />

                    {detectedUser && (
                      <div className="absolute top-4 left-4 right-4">
                        <div className="bg-green-500 text-white px-4 py-3 rounded-lg flex flex-col gap-2">
                          <div className="flex items-center gap-2">
                            <CheckCircle className="w-5 h-5" />
                            <span className="font-semibold">
                              Recognized: {detectedUser}
                            </span>
                          </div>
                          {recognitionConfidence !== null && (
                            <div className="text-sm opacity-90">
                              ⭕ Recognition confidence: {recognitionConfidence}%
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {isProcessing && (
                      <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                        <div className="bg-white px-6 py-4 rounded-lg flex items-center gap-3">
                          <Loader2 className="w-5 h-5 animate-spin text-purple-600" />
                          <span className="font-semibold">Recognizing...</span>
                        </div>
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

              <div className="mt-4 grid grid-cols-2 gap-3">
                {!cameraActive ? (
                  <Button
                    onClick={startCamera}
                    disabled={cameraLoading}
                    className="col-span-2 bg-purple-600 hover:bg-purple-700"
                  >
                    {cameraLoading ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Starting...
                      </>
                    ) : (
                      <>
                        <Camera className="w-4 h-4 mr-2" />
                        Start Camera
                      </>
                    )}
                  </Button>
                ) : (
                  <>
                    <Button
                      onClick={captureAttendance}
                      disabled={isProcessing || !locationStatus?.valid || !modelsLoaded}
                      className="bg-green-600 hover:bg-green-700"
                    >
                      {isProcessing ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Processing
                        </>
                      ) : (
                        <>
                          <CheckCircle className="w-4 h-4 mr-2" />
                          Mark Attendance
                        </>
                      )}
                    </Button>
                    <Button
                      onClick={stopCamera}
                      variant="outline"
                      className="border-red-200 text-red-600 hover:bg-red-50"
                    >
                      Stop Camera
                    </Button>
                  </>
                )}
              </div>

              {!modelsLoaded && (
                <p className="text-sm text-amber-600 mt-2 text-center">
                  ⏳ Loading face models, please wait...
                </p>
              )}

              {cameraError && (
                <p className="text-sm text-red-500 mt-2 text-center">
                  Camera error: {cameraError}
                </p>
              )}
            </CardContent>
          </Card>
        </div>

        {/* ── Side Panel ── */}
        <div className="space-y-6">
          {/* GPS */}
          <Card className="border-purple-100">
            <CardHeader>
              <CardTitle>GPS Validation</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {locationStatus === null ? (
                <>
                  <div className="text-center py-4 text-gray-500">
                    <MapPin className="w-12 h-12 mx-auto mb-2 text-gray-400" />
                    <p className="text-sm">Click to validate your location</p>
                  </div>
                  <Button
                    onClick={checkLocation}
                    className="w-full bg-purple-600 hover:bg-purple-700"
                  >
                    <MapPin className="w-4 h-4 mr-2" />
                    Check Location
                  </Button>
                </>
              ) : (
                <>
                  <div
                    className={`p-4 rounded-lg ${
                      locationStatus.valid
                        ? "bg-green-50 border border-green-200"
                        : "bg-red-50 border border-red-200"
                    }`}
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <div
                        className={`w-3 h-3 rounded-full ${
                          locationStatus.valid ? "bg-green-500" : "bg-red-500"
                        }`}
                      />
                      <span
                        className={`font-semibold ${
                          locationStatus.valid ? "text-green-700" : "text-red-700"
                        }`}
                      >
                        {locationStatus.valid ? "Within Campus" : "Outside Campus"}
                      </span>
                    </div>
                    {locationStatus.distance !== undefined && (
                      <p
                        className={`text-sm ${
                          locationStatus.valid ? "text-green-600" : "text-red-600"
                        }`}
                      >
                        {locationStatus.distance}m from campus center
                      </p>
                    )}
                  </div>
                  <Button onClick={checkLocation} variant="outline" className="w-full">
                    Refresh Location
                  </Button>
                </>
              )}

              <div className="pt-3 border-t text-sm text-gray-600 space-y-1">
                <p className="font-semibold">Campus Center</p>
                <p>Lat: {CAMPUS_LOCATION.lat.toFixed(4)}</p>
                <p>Lng: {CAMPUS_LOCATION.lng.toFixed(4)}</p>
                <p className="text-xs text-gray-400">Max radius: 500m</p>
              </div>

              {currentLocation && (
                <div className="pt-3 border-t">
                  <p className="text-sm font-semibold mb-2">Your Location</p>
                  <div className="h-44 rounded-lg border overflow-hidden">
                    <iframe
                      title="map"
                      className="w-full h-full"
                      loading="lazy"
                      referrerPolicy="no-referrer-when-downgrade"
                      src={`https://www.google.com/maps?q=${currentLocation.lat},${currentLocation.lng}&z=16&output=embed`}
                    />
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Emotion */}
          <Card className="border-purple-100">
            <CardHeader>
              <CardTitle>Detected Emotion</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col items-center py-4">
                {(() => {
                  const { icon: Icon, color, bg } = emotionIcons[detectedEmotion];
                  return (
                    <>
                      <div
                        className={`w-20 h-20 rounded-full ${bg} flex items-center justify-center mb-3`}
                      >
                        <Icon className={`w-10 h-10 ${color}`} />
                      </div>
                      <p className="font-semibold text-gray-900 capitalize">
                        {detectedEmotion}
                      </p>
                    </>
                  );
                })()}
              </div>
            </CardContent>
          </Card>

          {/* Instructions */}
          <Card className="border-purple-100">
            <CardContent className="p-4">
              <h4 className="font-semibold text-sm mb-2">Steps:</h4>
              <ul className="text-xs text-gray-600 space-y-1">
                <li>1. Wait for face models to load</li>
                <li>2. Validate your GPS location</li>
                <li>3. Start camera and face it directly</li>
                <li>4. Ensure good lighting</li>
                <li>5. Click Mark Attendance</li>
              </ul>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}