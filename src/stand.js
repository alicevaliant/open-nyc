import { places } from './geo.js'

// One entry per camera. Keep the original walk as the destination so shared
// links, the initial sightline and reset all use the same street-level pose.
const views = [
  ['snug', 'Look for the lanterns reflected in the pond at night.'],
  ['msg', 'Switch to Night for the blue and orange lights. Fly up to see the roof.'],
  ['duffy', 'Zoom in on the sunburst above the red steps after dark.'],
  ['prospect', 'Across the water, count the arches of the boathouse.'],
  ['unisphere', 'Follow the orbit rings past the edges of the globe.'],
  ['highwalk', 'At night, follow the lamps to the far bank.'],
  ['arcade', 'Tilt up to see the blue and gold ceiling between the arches.'],
  ['coney', 'Trace the red lattice from the boardwalk to the crown.'],
  ['nybg', 'Find the little glass lantern on top of the dome.'],
  ['sylvan', 'Compare the matching stoops on either side of the lane.'],
  ['gantry', 'Frame the skyline between the steel legs at night.'],
  ['richmond', 'Look between the trees for the cupola over the columns.'],
  ['belvedere', 'Look up past the lamps to the flag on the tower.'],
]

export const stands = views.map(([walk, cue]) => ({
  place: places.find((p) => p.walk === walk),
  cue,
}))
