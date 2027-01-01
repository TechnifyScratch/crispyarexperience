let permissionRequest: Promise<boolean | undefined> | undefined;

export function requestHuntCameraPermission() {
  if (permissionRequest || !navigator.mediaDevices?.getUserMedia) return;
  permissionRequest = navigator.mediaDevices.getUserMedia({
    audio: false,
    video: { facingMode: { ideal: "environment" } },
  }).then((stream) => {
    stream.getTracks().forEach((track) => track.stop());
    return true;
  }, (error: unknown) => {
    if (error instanceof DOMException && error.name === "NotAllowedError") return false;
    return undefined;
  });
  const request = permissionRequest;
  void request.then(() => {
    window.setTimeout(() => {
      if (permissionRequest === request) permissionRequest = undefined;
    }, 60000);
  });
}

export async function takeHuntCameraPermissionResult() {
  const request = permissionRequest;
  const allowed = await request;
  if (permissionRequest === request) permissionRequest = undefined;
  return allowed;
}
