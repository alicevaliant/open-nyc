export const motionKeys = [
  'w',
  'a',
  's',
  'd',
  'q',
  'e',
  'arrowleft',
  'arrowright',
  'arrowup',
  'arrowdown',
]

// Keep each physical key in the held set: releasing D must not cancel a
// held right arrow. Aliases turn at the same rate, never twice as fast.
export function motion(keys, dt) {
  const left = keys.has('a') || keys.has('arrowleft')
  const right = keys.has('d') || keys.has('arrowright')
  return {
    forward:
      Number(keys.has('w') || keys.has('forward')) - Number(keys.has('s') || keys.has('backward')),
    climb: Number(keys.has('e')) - Number(keys.has('q')),
    turn: (Number(right) - Number(left)) * dt * 1.15,
    tilt: (Number(keys.has('arrowdown')) - Number(keys.has('arrowup'))) * dt * 0.78,
  }
}
