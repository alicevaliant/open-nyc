// One repeating stretch of track. Bake the wheel and joint noise once so
// the pairs of impacts stay evenly spaced even on a slow render frame.
export function wheelNoise(rate, random = Math.random) {
  const data = new Float32Array(rate * 4)
  let slow = 0,
    medium = 0
  for (let i = 0; i < data.length; i++) {
    const t = i / rate
    const noise = 2 * random() - 1
    slow += (noise - slow) * (1 - Math.exp(-500 / rate))
    medium += (noise - medium) * (1 - Math.exp(-2600 / rate))
    const joint = t % 1
    const impact = Math.exp(-joint * 34) + 0.74 * Math.exp(-((joint + 0.835) % 1) * 38)
    const rumble = (slow * 1.7 + medium * 0.27) * (1 + 0.13 * Math.sin(t * Math.PI * 12))
    const rattle = 0.12 * Math.sin(t * 2 * Math.PI * 231) + 0.18 * Math.sin(t * 2 * Math.PI * 99)
    const thud = impact * (medium * 0.91 + rattle)
    // A low axle vibration and a higher resonant edge under the clatter.
    const body = 0.033 * Math.sin(t * 2 * Math.PI * 73) + 0.014 * Math.sin(t * 2 * Math.PI * 148)
    data[i] = Math.tanh(rumble + thud + body)
  }
  return data
}

export function rideSound() {
  let ctx, loop, air, level, brake, wheels, hiss
  function start() {
    if (!globalThis.AudioContext) return false
    try {
      if (!ctx) {
        ctx = new AudioContext()
        wheels = ctx.createBuffer(1, 4 * ctx.sampleRate, ctx.sampleRate)
        wheels.copyToChannel(wheelNoise(ctx.sampleRate), 0)
        hiss = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
        const data = hiss.getChannelData(0)
        for (let i = 0; i < data.length; i++) data[i] = Math.random() - 0.5
      }
      ctx.resume().catch(() => {})
      if (loop) return true
      function channel(buffer) {
        const source = ctx.createBufferSource(),
          gain = ctx.createGain()
        gain.gain.value = 0
        source.buffer = buffer
        source.loop = true
        source.connect(gain).connect(ctx.destination)
        source.start()
        return [source, gain.gain]
      }
      ;[loop, level] = channel(wheels)
      ;[air, brake] = channel(hiss)
      return true
    } catch {
      close()
      return false
    }
  }
  function update(speed, remaining) {
    if (!loop) return
    const now = ctx.currentTime,
      run = Math.min(speed / 14, 1)
    loop.playbackRate.setTargetAtTime(0.39 + run * 0.89, now, 0.09)
    level.setTargetAtTime(0.055 + 0.57 * run, now, 0.07)
    const braking = Math.max(0, 1 - Math.abs(remaining - 2.5) / 2.5)
    brake.setTargetAtTime(0.009 * run + 0.1 * braking, now, 0.07)
  }
  function stop() {
    if (!loop) return
    const now = ctx.currentTime
    for (const gain of [level, brake]) gain.setTargetAtTime(0, now, 0.008)
    loop.stop(now + 0.06)
    air.stop(now + 0.06)
    loop = air = null
  }
  function close() {
    stop()
    ctx?.close().catch(() => {})
    ctx = wheels = hiss = level = brake = null
  }
  return { start, update, stop, close }
}
