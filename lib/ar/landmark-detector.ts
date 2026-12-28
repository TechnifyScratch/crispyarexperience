import type { Detection } from "./object-tracking";
import type { VisionRequest, VisionResponse } from "./vision-protocol";

export function createLandmarkDetector() {
  const frame = document.createElement("canvas");
  const context = frame.getContext("2d", { willReadFrequently: true });
  if (!context) return null;
  const worker = new Worker(new URL("./object-vision.worker.ts", import.meta.url));
  let ready = false;
  let pending: ((detections: Detection[]) => void) | null = null;
  let timeout = window.setTimeout(stop, 30000);

  function stop() {
    ready = false;
    pending = null;
    window.clearTimeout(timeout);
    worker.terminate();
  }

  worker.onerror = stop;
  worker.onmessage = ({ data }: MessageEvent<VisionResponse>) => {
    if (data.type === "error") stop();
    if (data.type === "ready") {
      window.clearTimeout(timeout);
      ready = true;
    }
    if (data.type === "result") {
      window.clearTimeout(timeout);
      const receive = pending;
      pending = null;
      receive?.(data.detections);
    }
  };
  worker.postMessage({ type: "init", origin: window.location.origin } satisfies VisionRequest);

  return {
    stop,
    get available() { return ready && !pending && !document.hidden; },
    scan(source: HTMLCanvasElement, receive: (detections: Detection[]) => void) {
      if (!ready || pending || document.hidden || !source.width || !source.height) return false;
      try {
        const scale = Math.min(1, 320 / Math.max(source.width, source.height));
        frame.width = Math.max(1, Math.round(source.width * scale));
        frame.height = Math.max(1, Math.round(source.height * scale));
        context.drawImage(source, 0, 0, frame.width, frame.height);
        const pixels = context.getImageData(0, 0, frame.width, frame.height);
        pending = receive;
        timeout = window.setTimeout(stop, 2500);
        worker.postMessage({ type: "frame", pixels: pixels.data, width: frame.width, height: frame.height, timestamp: performance.now() } satisfies VisionRequest, [pixels.data.buffer]);
        return true;
      } catch {
        stop();
        return false;
      }
    },
  };
}
