import { useEffect, useRef, useState } from "react";

interface UseWebcamCaptureOptions {
  onPacketReady: (frames: string[]) => void;
  captureIntervalMs?: number; // default 1000
  windowSeconds?: number; // default 5
}

export function useWebcamCapture({
  onPacketReady,
  captureIntervalMs = 1000,
  windowSeconds = 5
}: UseWebcamCaptureOptions) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const framesRef = useRef<string[]>([]);
  const intervalRef = useRef<number | null>(null);
  const onPacketReadyRef = useRef<UseWebcamCaptureOptions["onPacketReady"]>(onPacketReady);

  useEffect(() => {
    return () => stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    onPacketReadyRef.current = onPacketReady;
  }, [onPacketReady]);

  const start = async () => {
    const mediaStream = await navigator.mediaDevices.getUserMedia({
      video: true,
      audio: false
    });
    setStream(mediaStream);
    if (videoRef.current) videoRef.current.srcObject = mediaStream;

    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");

    intervalRef.current = window.setInterval(() => {
      const video = videoRef.current;
      if (!video || !ctx) return;

      canvas.width = 320;
      canvas.height = 240;
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

      const dataUrl = canvas.toDataURL("image/jpeg", 0.6);
      framesRef.current.push(dataUrl);

      if (framesRef.current.length >= windowSeconds) {
        const packet = [...framesRef.current];
        framesRef.current = [];
        onPacketReadyRef.current(packet);
      }
    }, captureIntervalMs);
  };

  const stop = () => {
    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    if (stream) {
      stream.getTracks().forEach((t) => t.stop());
      setStream(null);
    }
  };

  return { videoRef, start, stop, stream };
}

