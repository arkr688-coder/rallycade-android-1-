const MotionTracker = (() => {
  const videoEl = document.getElementById('webcam-video');
  const overlayCanvas = document.getElementById('motion-overlay');
  const overlayCtx = overlayCanvas.getContext('2d');
  const motionBar = document.getElementById('motion-bar');

  const procCanvas = document.createElement('canvas');
  procCanvas.width = 64;
  procCanvas.height = 48;
  const procCtx = procCanvas.getContext('2d', { willReadFrequently: true });

  let prevFrame = null;
  let active = false;
  let lastSwingTime = 0;
  let onPoseCallback = null;
  let onSwingCallback = null;

  async function start(isGameRunningFn, poseCb, swingCb) {
    onPoseCallback = poseCb;
    onSwingCallback = swingCb;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 320, height: 240, facingMode: 'user' },
        audio: false
      });
      videoEl.srcObject = stream;
      active = true;
      requestAnimationFrame(() => loop(isGameRunningFn));
      return true;
    } catch (err) {
      active = false;
      return false;
    }
  }

  function recalibrate() {
    prevFrame = null;
    overlayCtx.clearRect(0, 0, overlayCanvas.width, overlayCanvas.height);
  }

  function loop(isGameRunningFn) {
    if (!active) return;

    if (isGameRunningFn() && videoEl.readyState === videoEl.HAVE_ENOUGH_DATA) {
      procCtx.drawImage(videoEl, 0, 0, 64, 48);
      const curr = procCtx.getImageData(0, 0, 64, 48).data;

      if (prevFrame) {
        let diffSum = 0;
        let weightedX = 0;
        let weightedY = 0;
        let activePixels = 0;

        for (let y = 0; y < 48; y++) {
          for (let x = 0; x < 64; x++) {
            const i = (y * 64 + x) * 4;
            const delta =
              Math.abs(curr[i] - prevFrame[i]) +
              Math.abs(curr[i + 1] - prevFrame[i + 1]) +
              Math.abs(curr[i + 2] - prevFrame[i + 2]);

            if (delta > 75) {
              diffSum += delta;
              weightedX += x * delta;
              weightedY += y * delta;
              activePixels++;
            }
          }
        }

        const energy = Math.min(100, Math.round((diffSum / (64 * 48 * 140)) * 100));
        motionBar.style.width = `${energy}%`;
        overlayCtx.clearRect(0, 0, overlayCanvas.width, overlayCanvas.height);

        if (activePixels > 12 && diffSum > 0) {
          const cx = (weightedX / diffSum) / 64;
          const cy = (weightedY / diffSum) / 48;
          const dir = (0.5 - cx) * 2.2;
          const elevation = cy;

          const drawX = cx * overlayCanvas.width;
          const drawY = cy * overlayCanvas.height;
          overlayCtx.strokeStyle = energy > 26 ? '#f5b942' : '#2ecc71';
          overlayCtx.lineWidth = 3;
          overlayCtx.beginPath();
          overlayCtx.arc(drawX, drawY, 15 + energy * 0.2, 0, Math.PI * 2);
          overlayCtx.stroke();

          if (onPoseCallback) {
            onPoseCallback(dir, elevation, energy);
          }

          const now = performance.now();
          if (energy > 26 && now - lastSwingTime > 650) {
            lastSwingTime = now;
            if (onSwingCallback) {
              onSwingCallback(dir, elevation, energy);
            }
          }
        }
      }

      prevFrame = new Uint8ClampedArray(curr);
    }

    requestAnimationFrame(() => loop(isGameRunningFn));
  }

  return { start, recalibrate };
})();