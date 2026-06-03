import { useEffect, useRef, useState, useCallback } from "react";

export function useCamera() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const attachStream = useCallback(() => {
    if (videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
      videoRef.current
        .play()
        .catch((e) => console.warn("play() failed:", e));
    }
  }, []);

  useEffect(() => {
    if (videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
      videoRef.current
        .play()
        .catch((e) => console.warn("play() failed while attaching stream:", e));
    }
  }, [stream]);

  const startCamera = async () => {
    setError(null);
    setIsLoading(true);

    if (!navigator.mediaDevices?.getUserMedia) {
      setError("Camera not supported in this browser");
      setIsLoading(false);
      return;
    }

    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 480, facingMode: "user" },
        audio: false,
      });

      streamRef.current = mediaStream;
      setStream(mediaStream); // triggers re-render + effect to attach stream
    } catch (err: any) {
      console.error("Camera access error:", err);

      if (err.name === "NotAllowedError" || err.name === "PermissionDeniedError") {
        setError("Camera permission denied. Please allow camera access.");
      } else if (err.name === "NotFoundError" || err.name === "OverconstrainedError") {
        setError("No suitable camera found. Connect a camera and retry.");
      } else {
        setError("Failed to access camera. Check your device and browser settings.");
      }

      streamRef.current = null;
      setStream(null);
    } finally {
      setIsLoading(false);
    }
  };

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;

    if (videoRef.current) {
      videoRef.current.pause();
      videoRef.current.srcObject = null;
    }

    setStream(null);
    setIsLoading(false);
    setError(null);
  };

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  return {
    videoRef,
    stream,
    isLoading,
    error,
    startCamera,
    stopCamera,
    attachStream,
  };
}
