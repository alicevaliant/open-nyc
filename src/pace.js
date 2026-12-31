import { clamp } from './geo.js'

// Aim for interruptible submissions. Fence times are sampled at animation frames,
// so a short measurement means only that the work finished before the next poll.
export const slot = 33 // target milliseconds per submission
const quick = 24 // back by the next frame or so

// For pictures that develop: how much of each kind of work goes into one submission.
//   room(kind, most)   how much of it to do next, no more than `most`
//   spend(kind, n)     that much was done; true once this submission is full
//   learn(ms)          how long the last submission took
export function pacer(least = 160 * 160) {
  const kinds = new Map(),
    used = new Map()
  let share = 0
  // A new picture can interrupt a submission before its time was measured.
  // Forget the unfinished batch, not what was learned on earlier ones.
  function reset() {
    used.clear()
    share = 0
  }
  const of = (kind, first = least) => {
    if (!kinds.has(kind)) kinds.set(kind, { load: first, least: first / 8, worst: 0, fresh: true, most: first })
    return kinds.get(kind)
  }
  return {
    reset,
    room(kind, most) {
      const k = of(kind)
      k.most = Math.max(k.most, most)
      return Math.min(most, k.load * Math.max(0.25, 1 - share))
    },
    spend(kind, n) {
      const part = n / of(kind, n).load
      used.set(kind, (used.get(kind) ?? 0) + part)
      share += part
      return share > 0.999
    },
    learn(ms) {
      for (const [kind, part] of used) {
        const k = kinds.get(kind)
        // The first of its kind also waited for its shader.
        if (k.fresh) k.fresh = false
        else if (part >= 0.3 * share) {
          // Sky is cheap and pavement is not. Remember the slowest, or a run of sky ends badly.
          if (ms > quick) k.worst = Math.max(k.worst * 0.97, ms / share / k.load)
          let next = k.load
          if (ms > slot) next *= Math.max(1 / 8, slot / ms)
          else if (ms < quick && share > 0.5) next *= 2
          k.load = clamp(Math.min(next, k.worst ? (3 * slot) / k.worst : Infinity), k.least, 8 * k.most)
        }
      }
      reset()
    },
  }
}

// For ordinary frames: how large one can be drawn in the time there is.
export function sizer() {
  let base = 0, // milliseconds a frame takes however small it is
    each = 0, // and for every million pixels on top of that
    last = 0,
    took = 0,
    motion = 1
  return {
    learn(ms, pixels) {
      const mp = pixels / 1e6
      last = pixels
      took = ms
      if (ms < quick) {
        base = Math.min(base, ms)
        each = Math.min(each, quick / mp)
      } else if (mp < 0.07) base = base ? Math.min(base * 1.1, ms) : ms
      else {
        const now = Math.max(0, ms - base) / mp
        // Quick to back off, slow to trust.
        each += (now - each) * (now > each ? 0.6 : 0.25)
      }
    },
    // As a fraction of the full width and height.
    scale(pixels, ms) {
      const mp = pixels / 1e6
      // If it is the shapes that take the time, a blurred picture would not help. Stop there.
      const fits = each ? Math.sqrt(Math.max(ms - base, base / 2) / (each * mp)) : 1
      // Limit growth to 6× the previous area, subject to our minimum scale.
      const grown = last ? Math.sqrt((6 * last) / pixels) : 1
      const next = clamp(Math.min(fits, grown), 0.4, 1)
      // Minor timing noise should not reallocate the canvas (and a wet street's
      // mirror) on every draw. A smaller growth limit always takes priority.
      if (motion > grown || Math.abs(next - motion) >= 0.04) motion = next
      return motion
    },
    // Allow a longer frame at rest. Use only the last cost so a single stall
    // does not leave the view blurry. Software can opt into gradual growth
    // regardless of cost; the frame loop still enforces its watchdog.
    rest(pixels, patient = false) {
      const next = last ? last * (patient ? 6 : clamp(900 / took, 1, 6)) : pixels,
        s = clamp(Math.sqrt(next / pixels), 0.4, 1)
      return s > 0.97 ? 1 : s
    },
  }
}
