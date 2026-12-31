import { pixelRatio } from './budget.js'

// Only monitor drawn frames. The scheduler caps healthy cadence near 30 fps;
// allow 40 ms for refresh-rate rounding and reject long gaps as stalls/idle.
const scales = [1, 0.875, 0.75]
const warmupFrames = 5
const windowFrames = 16
const slowFrameMs = 42
const maxGapMs = 750
const settleMs = 125

export function adaptiveResolution(invalidate) {
  let level = 0,
    previous,
    warmup,
    frames,
    slow,
    idleRefresh

  function resetCadence() {
    previous = undefined
    warmup = warmupFrames
    frames = slow = 0
  }

  function measure(now, moving) {
    if (!moving) {
      level = 0
      resetCadence()
      return
    }
    const elapsed = now - previous
    if (!(elapsed > 0 && elapsed <= maxGapMs)) {
      resetCadence()
    } else if (warmup > 0) {
      warmup--
    } else if (level < scales.length - 1) {
      frames++
      if (elapsed > slowFrameMs) slow++
      if (frames === windowFrames) {
        // At least 10 slow frames in a window, not a few isolated hitches.
        // Step down only during motion: probing upward can resize repeatedly
        // when the lower scale is just enough to meet the target cadence.
        if (slow >= 10) {
          level++
          resetCadence()
        } else {
          frames = slow = 0
        }
      }
    }
    previous = now
  }

  function sample(now, moving, poseChanged) {
    measure(now, moving || poseChanged)
    if (idleRefresh !== undefined) {
      clearTimeout(idleRefresh)
      idleRefresh = undefined
    }
    // Drag can end without another draw request. Debounce one idle refresh
    // through the existing frame loop; the timeout itself never renders.
    if (level > 0 && !moving && poseChanged) {
      idleRefresh = setTimeout(() => {
        idleRefresh = undefined
        invalidate()
      }, settleMs)
    }
    return scales[level]
  }
  return { sample, resetCadence }
}

export function renderSize(width, height, dpr, scale, budget) {
  const ratio = pixelRatio(width, height, dpr, budget) * scale
  return {
    width: Math.max(1, Math.floor(width * ratio)),
    height: Math.max(1, Math.floor(height * ratio)),
  }
}
