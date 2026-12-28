import { venueTimezone } from "@/lib/config";

export const captureLogoSrc = "/images/crispy-cones-experiences-logo.webp";

const timestampFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short", day: "numeric", year: "numeric",
  hour: "numeric", minute: "2-digit", second: "2-digit", timeZoneName: "short",
  timeZone: venueTimezone,
});

function captureCode() {
  return Array.from(crypto.getRandomValues(new Uint8Array(4)),
    (byte) => byte.toString(16).padStart(2, "0")).join("").toUpperCase();
}

export function stampCapture(context: CanvasRenderingContext2D, capturedAt: Date, logo: HTMLImageElement | null) {
  const { width, height } = context.canvas;
  const unit = Math.min(width / 420, height / 300);
  const code = captureCode();

  context.save();
  context.scale(unit, unit);
  context.translate(14, height / unit - 96);
  context.fillStyle = "rgba(0, 0, 0, 0.42)";
  context.beginPath();
  context.roundRect(0, 0, 306, 82, 22);
  context.fill();

  context.fillStyle = "#fff";
  context.shadowColor = "rgba(0, 0, 0, 0.65)";
  context.shadowBlur = 3 * unit;

  if (logo?.complete && logo.naturalWidth) {
    const logoWidth = 84;
    const logoHeight = logoWidth * logo.naturalHeight / logo.naturalWidth;
    context.drawImage(logo, 18, (82 - logoHeight) / 2, logoWidth, logoHeight);
  } else {
    context.font = "bold 16px Georgia";
    context.fillText("CRISPY", 18, 38);
    context.fillText("CONES", 18, 56);
  }

  context.font = "bold 11px Arial";
  context.fillText("CRISPY CRAIG HUNT", 114, 22);
  context.font = "12px Arial";
  context.fillText(timestampFormatter.format(capturedAt), 114, 43, 174);
  context.font = "bold 12px monospace";
  context.fillText(`PHOTO ${code.slice(0, 4)}-${code.slice(4)}`, 114, 64);
  context.restore();
}
