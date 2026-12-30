import { clamp, geographic } from './geo.js'

// Somebody else at the controls: a test, a script, or someone who lives in another program.
// They walk on the same legs as you, so a wall is a wall. One walker to a page, and all there
// is to them is a pose: sense() gives it out, resume() takes it back.
//
//   pilot.sense()             where you are, or null in the air
//   await pilot.land()        down to the pavement below: the pose, or null if there is none
//   await pilot.walk(10)      metres, backwards if negative: the pose, how far you got, if you were stopped
//   pilot.turn(-90)           degrees, right is positive
//   pilot.tilt(20)            degrees above level
//   await pilot.look()        the pose and a picture (a JPEG data URL), once everything has loaded
//   await pilot.resume(pose)  stand exactly there again, or false if the ground is not where it was
//   await pilot.go('veselka') where there is a finder: the first answer, or null
const rad = Math.PI / 180
const pose = ['x', 'y', 'z', 'yaw', 'pitch']

export function pilot({ p, canvas, walker, walking, ready, wake, land, come, go }) {
  const waiting = []
  let looking = null
  const frame = () =>
    new Promise((done) => {
      waiting.push(done)
      wake()
    })
  function sense() {
    if (!walking()) return null
    const { x, y, z, yaw, pitch } = p
    return {
      x,
      y,
      z,
      yaw,
      pitch,
      ...geographic(x, z),
      street: walker.label() || '',
      heading: (yaw / rad + 360) % 360,
      tilt: -pitch / rad,
    }
  }
  // One small movement, done before this returns: up to 1.45 m, or degrees right, or degrees down.
  function step(kind, n) {
    if (!walking()) throw Error('Not on foot')
    if (!Number.isFinite(n)) throw Error('How far?')
    if (kind === 'walk' && Math.abs(n) <= 1.45) walker.move(Math.sign(n), 0, Math.abs(n) / 1.95, false)
    else if (kind === 'turn' && Math.abs(n) <= 180) p.yaw += n * rad
    else if (kind === 'look' && Math.abs(n) <= 79) p.pitch = n * rad
    else throw Error('No such step')
    walker.look()
    wake()
    return sense()
  }
  // The street is laid out as you come to it, so look where you are going every few metres.
  async function walk(metres) {
    if (!Number.isFinite(metres)) throw Error('How far?')
    if (!walking()) throw Error('Not on foot')
    let went = 0,
      left = Math.abs(metres)
    if (!left) step('walk', metres)
    for (let i = 1; left > 1e-6; i++) {
      const { x, z } = p,
        n = Math.min(1.4, left)
      step('walk', Math.sign(metres) * n)
      const d = Math.hypot(p.x - x, p.z - z)
      went += d
      left -= n
      if (d < 0.05) break
      if (i % 4 === 0) await frame()
    }
    await frame()
    return { ...sense(), went, stopped: went < Math.abs(metres) - 0.05 }
  }
  // Concurrent callers can share a single readback. Wake once at the deadline
  // in case a tile never arrives and the normal loader callbacks stop.
  function look() {
    if (!walking()) return Promise.reject(Error('Not on foot'))
    if (!looking) {
      const request = {}
      request.promise = new Promise((resolve, reject) => {
        request.resolve = resolve
        request.reject = reject
      })
      request.timer = setTimeout(() => {
        request.expired = true
        wake()
      }, 15000)
      looking = request
      wake()
    }
    return looking.promise
  }
  return {
    frame,
    // Call this last thing in a frame, while the picture is still there to read.
    drawn({ pending, missing }) {
      if (looking && (!walking() || looking.expired || (ready() && !pending && !missing))) {
        const request = looking
        looking = null
        clearTimeout(request.timer)
        try {
          if (!walking()) throw Error('Not on foot')
          request.resolve({ ...sense(), image: canvas.toDataURL('image/jpeg', 0.9) })
        } catch (error) {
          request.reject(error)
        }
      }
      for (const done of waiting.splice(0)) done()
    },
    api: {
      ready,
      sense,
      step,
      walk,
      look,
      async land() {
        if (!walking()) await land()
        return sense()
      },
      turn: (degrees) => step('turn', ((((degrees + 180) % 360) + 360) % 360) - 180),
      tilt: (degrees) => step('look', -clamp(degrees, -79, 79)),
      async resume(q) {
        const saved = Object.fromEntries(pose.map((k) => [k, q?.[k]]))
        return pose.every((k) => Number.isFinite(saved[k])) && !!(await come(saved))
      },
      ...(go && {
        async go(text) {
          const place = await go(text)
          return place == null ? null : { place, ...sense() }
        },
      }),
    },
  }
}
