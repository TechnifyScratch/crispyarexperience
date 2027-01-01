"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Camera, ChevronLeft, Download, LoaderCircle, Share2 } from "lucide-react";
import dynamic from "next/dynamic";
import NextImage from "next/image";
import type { LocalizationDiagnostics } from "@/lib/ar/diagnostics";
import type { ImagePlacement } from "@/lib/ar/mindar-provider";
import { vibrate } from "@/lib/haptics";
import { captureLogoSrc, stampCapture } from "@/lib/ar/capture-watermark";
import { takeHuntCameraPermissionResult } from "@/lib/ar/camera-permission";
import { HuntLoading } from "@/components/hunt-loading";
import { createBrowserSupabase } from "@/lib/supabase/browser";

const VisionDebug = dynamic(() => import("@/components/vision-debug"), { ssr: false });

type CameraState = "idle" | "starting" | "ready" | "denied" | "unavailable" | "failed";
type ArHuntProps = {
  tracking?: { imageTargetSrc: string; targetIndex: number; placement: ImagePlacement; provider?: string };
  prizeMessage?: string;
  watermark?: boolean;
  venueId?: string;
  placementId?: string;
  adminDiagnostics?: boolean;
};

function formatElapsed(totalSeconds: number) {
  const hours = Math.floor(totalSeconds / 3600).toString().padStart(2, "0");
  const minutes = Math.floor((totalSeconds % 3600) / 60).toString().padStart(2, "0");
  const seconds = (totalSeconds % 60).toString().padStart(2, "0");
  return `${hours}:${minutes}:${seconds}`;
}

export function ArHunt({ tracking, prizeMessage, watermark = true, venueId, placementId, adminDiagnostics = false }: ArHuntProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const overlayRef = useRef<HTMLCanvasElement>(null);
  const trackingDotsRef = useRef<HTMLCanvasElement>(null);
  const captureVideoRef = useRef<HTMLVideoElement | null>(null);
  const captureCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const captureLogoRef = useRef<HTMLImageElement | null>(null);
  const rendererCleanupRef = useRef<(() => void) | null>(null);
  const sessionRecordedRef = useRef(false);
  const targetHapticPlayedRef = useRef(false);
  const combinedCanvasRef = useRef(false);
  const startedRef = useRef(false);
  const diagnosticsRef = useRef<LocalizationDiagnostics | null>(null);
  const [cameraState, setCameraState] = useState<CameraState>("idle");
  const [targetVisible, setTargetVisible] = useState(false);
  const [localizationProgress, setLocalizationProgress] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [capturedUrl, setCapturedUrl] = useState<string | null>(null);
  const [photoOpen, setPhotoOpen] = useState(false);
  const photoDialogRef = useRef<HTMLDialogElement>(null);
  const [sharing, setSharing] = useState(false);
  const customPrizeMessage = prizeMessage &&
    prizeMessage !== "Show this capture when you order for a surprise!" &&
    prizeMessage !== "Show this screen when you order." ? prizeMessage : null;

  useEffect(() => {
    const dialog = photoDialogRef.current;
    if (photoOpen && dialog && !dialog.open) dialog.showModal();
  }, [photoOpen]);
  const getVisionSource = useCallback(() => combinedCanvasRef.current ? captureCanvasRef.current : captureVideoRef.current, []);
  const showTarget = useCallback(() => {
    setTargetVisible(true);
    if (targetHapticPlayedRef.current) return;
    targetHapticPlayedRef.current = true;
    vibrate([28, 45, 70]);
  }, []);

  const startCamera = useCallback(async () => {
    if (cameraState === "starting" || cameraState === "ready") return;
    setCameraState("starting");
    if (!navigator.mediaDevices?.getUserMedia) { setCameraState("unavailable"); return; }
    try {
      if (await takeHuntCameraPermissionResult() === false) {
        setCameraState("denied");
        return;
      }
      if (tracking && hostRef.current) {
        if (tracking.provider === "8thwall") {
          const canvas = overlayRef.current;
          if (!canvas) throw new Error("Spatial canvas is unavailable.");
          combinedCanvasRef.current = true;
          captureCanvasRef.current = canvas;
          const { mountEighthWallHunt } = await import("@/lib/ar/eighthwall-provider");
          const mounted = await mountEighthWallHunt({
            canvas,
            trackingDots: trackingDotsRef.current ?? undefined,
            ...tracking,
            onReady: () => setCameraState("ready"),
            onLocalized: () => { setLocalizationProgress(1); showTarget(); },
            onTrackingLost: () => { setLocalizationProgress(0); setTargetVisible(false); },
            onLocalizationProgress: setLocalizationProgress,
            onDiagnostics: adminDiagnostics ? (snapshot) => { diagnosticsRef.current = snapshot; } : undefined,
          });
          captureVideoRef.current = mounted.video;
          captureCanvasRef.current = mounted.canvas;
          rendererCleanupRef.current = mounted.cleanup;
          return;
        }
        const { mountMindArHunt } = await import("@/lib/ar/mindar-provider");
        const mounted = await mountMindArHunt({ host: hostRef.current, ...tracking, onLocated: showTarget, onLost: () => setTargetVisible(false) });
        captureVideoRef.current = mounted.video;
        captureCanvasRef.current = mounted.canvas;
        rendererCleanupRef.current = mounted.cleanup;
        setCameraState("ready");
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1080 } } });
      const video = videoRef.current;
      const canvas = overlayRef.current;
      if (!video || !canvas) {
        stream.getTracks().forEach((track) => track.stop());
        throw new Error("Camera view is unavailable.");
      }
      video.srcObject = stream;
      try {
        await video.play();
      } catch (error) {
        stream.getTracks().forEach((track) => track.stop());
        video.srcObject = null;
        throw error;
      }
      captureVideoRef.current = video;
      captureCanvasRef.current = canvas;
      setCameraState("ready");
    } catch (error) {
      setCameraState(error instanceof DOMException && error.name === "NotAllowedError" ? "denied" : "failed");
    }
  }, [adminDiagnostics, cameraState, showTarget, tracking]);

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;
    void startCamera();
  }, [startCamera]);

  useEffect(() => {
    if (!venueId || sessionRecordedRef.current) return;
    let cancelled = false;
    const record = async () => {
      const supabase = createBrowserSupabase();
      if (!supabase) return;
      const { data } = await supabase.auth.getUser();
      if (!data.user) return;
      for (let attempt = 0; attempt < 3 && !cancelled; attempt += 1) {
        const { error } = await supabase.from("hunt_sessions").insert({
          venue_id: venueId,
          user_id: data.user.id,
          placement_id: placementId ?? null,
          client_metadata: { arProvider: tracking?.provider ?? "camera" },
        });
        if (!error) { sessionRecordedRef.current = true; return; }
        await new Promise((resolve) => window.setTimeout(resolve, 500 * (attempt + 1)));
      }
    };
    void record();
    return () => { cancelled = true; };
  }, [placementId, tracking?.provider, venueId]);

  useEffect(() => {
    if (cameraState !== "ready") return;
    const timer = window.setInterval(() => setElapsed((value) => value + 1), 1000);
    return () => window.clearInterval(timer);
  }, [cameraState]);

  useEffect(() => {
    const video = videoRef.current;
    return () => {
      rendererCleanupRef.current?.();
      const stream = video?.srcObject as MediaStream | null;
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  useEffect(() => {
    if (!watermark) return;
    const logo = new Image();
    logo.src = captureLogoSrc;
    captureLogoRef.current = logo;
    return () => { captureLogoRef.current = null; };
  }, [watermark]);

  const takeCapture = useCallback(() => {
    const video = captureVideoRef.current;
    const overlay = captureCanvasRef.current;
    const frame = hostRef.current;
    if (!overlay || !frame) return;
    const capturedAt = new Date();
    if (combinedCanvasRef.current) {
      if (!overlay.width || !overlay.height) return;
      const output = document.createElement("canvas");
      output.width = overlay.width;
      output.height = overlay.height;
      const context = output.getContext("2d");
      if (!context) return;
      context.drawImage(overlay, 0, 0);
      if (watermark) stampCapture(context, capturedAt, captureLogoRef.current);
      setCapturedUrl(output.toDataURL("image/jpeg", 0.9));
      setPhotoOpen(true);
      vibrate([16, 32, 24]);
      return;
    }
    if (!video || video.videoWidth === 0) return;
    const width = video.videoWidth;
    const height = video.videoHeight;
    const output = document.createElement("canvas");
    output.width = width;
    output.height = height;
    const context = output.getContext("2d");
    if (!context) return;
    const sourceRatio = width / height;
    const viewRatio = frame.clientWidth / frame.clientHeight;
    let sx = 0, sy = 0, sw = width, sh = height;
    if (sourceRatio > viewRatio) { sw = height * viewRatio; sx = (width - sw) / 2; }
    else { sh = width / viewRatio; sy = (height - sh) / 2; }
    context.drawImage(video, sx, sy, sw, sh, 0, 0, width, height);
    context.drawImage(overlay, 0, 0, overlay.width, overlay.height, 0, 0, width, height);
    if (watermark) stampCapture(context, capturedAt, captureLogoRef.current);
    setCapturedUrl(output.toDataURL("image/jpeg", 0.9));
    setPhotoOpen(true);
    vibrate([16, 32, 24]);
  }, [watermark]);

  async function shareCapture() {
    if (!capturedUrl) return;
    setSharing(true);
    try {
      const blob = await (await fetch(capturedUrl)).blob();
      const file = new File([blob], "crispy-craig-capture.jpg", { type: "image/jpeg" });
      if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], title: "My Crispy Craig capture" });
      else { const link = document.createElement("a"); link.download = file.name; link.href = capturedUrl; link.click(); }
    } finally { setSharing(false); }
  }

  return (
    <main className="ar-page">
      <div className="search-timer" aria-label={`Search time ${formatElapsed(elapsed)}`}><small>SEARCH TIME</small>{formatElapsed(elapsed)}</div>
      <div className="ar-camera-frame" ref={hostRef}>
        <video ref={videoRef} className={`camera-feed ${tracking && tracking.provider !== "8thwall" ? "provider-placeholder" : ""}`} muted playsInline />
        <canvas ref={overlayRef} className={`ar-overlay ${tracking && tracking.provider !== "8thwall" ? "provider-placeholder" : ""}`} />
        {tracking?.provider === "8thwall" && <canvas ref={trackingDotsRef} className="pointer-events-none z-[2]" aria-hidden="true" />}
        {tracking && cameraState === "ready" && !targetVisible && <div className="scan-prompt">{localizationProgress > 0 ? `Recognizing the area… ${Math.round(localizationProgress * 100)}%` : "Look around slowly…"}</div>}
        {tracking?.provider === "8thwall" && (
          <div className="eighthwall-credit flex items-center gap-2">
            <span className="relative block h-[11px] w-[31px] overflow-hidden">
              <NextImage src="/images/restar-logo.png" alt="Restar" width={64} height={64} className="absolute left-[-17px] top-[-27px] max-w-none" />
            </span>
            <a href="https://www.8thwall.org/" target="_blank" rel="noreferrer">Powered by 8th Wall</a>
          </div>
        )}
        {cameraState === "starting" && tracking?.provider !== "8thwall" && <div className="camera-message"><HuntLoading /></div>}
        {(cameraState === "denied" || cameraState === "unavailable" || cameraState === "failed") && <div className="camera-message error-card"><Camera size={30} /><strong>{cameraState === "failed" ? "The hunt couldn't start" : cameraState === "unavailable" ? "Camera is unavailable" : "Camera access is needed"}</strong><span>{cameraState === "failed" ? "Check your connection and try again. If the issue continues, reopen the hunt in your phone's browser." : cameraState === "unavailable" ? "Open the hunt in your phone's browser using the secure website link." : "Allow camera access in your browser settings, then try again."}</span><button onClick={startCamera}>Try again</button></div>}
        {adminDiagnostics && <VisionDebug getSource={getVisionSource} diagnostics={diagnosticsRef} cameraState={cameraState} provider={tracking?.provider} />}
      </div>
      <div className="hunt-photo-actions">
        <button className="capture-button" disabled={cameraState !== "ready"} onClick={takeCapture}><Camera size={28} /> Capture</button>
        {capturedUrl && <button className="last-photo-button" onClick={() => setPhotoOpen(true)}>Last photo</button>}
      </div>
      {tracking?.provider === "8thwall" && (cameraState === "idle" || cameraState === "starting") && !adminDiagnostics && <div className="spatial-preflight"><HuntLoading /></div>}
      {photoOpen && capturedUrl && (
        <dialog className="capture-modal" ref={photoDialogRef} onClose={() => setPhotoOpen(false)} aria-labelledby="capture-title">
          <button className="capture-back" onClick={() => photoDialogRef.current?.close()}><ChevronLeft aria-hidden="true" size={22} /> Back to hunt</button>
          <div className="capture-caption">
            <h2 id="capture-title">Show this at the counter</h2>
            <p>{customPrizeMessage ?? "Found Craig? Show your picture when you order."}</p>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={capturedUrl} alt="Your Crispy Craig hunt capture" />
          <button className="share-button" onClick={shareCapture} disabled={sharing}>{sharing ? <LoaderCircle className="spin" /> : <Share2 size={20} />} Save or share</button>
          <a className="download-fallback" download="crispy-craig-capture.jpg" href={capturedUrl}><Download size={16} /> Download capture</a>
        </dialog>
      )}
    </main>
  );
}
