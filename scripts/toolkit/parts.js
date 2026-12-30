// These small studies double as copyable recipes. Keep each draw body self-contained:
// just a row frame f, ordinary JS and named kit exports. BIN points to a real use.
import { archHead } from '../../src/kit/arches.js'
import { bars } from '../../src/kit/bars.js'
import { cornice, corniceBands } from '../../src/kit/cornice.js'
import { curtainGrid } from '../../src/kit/curtain.js'
import { cappedSteps } from '../../src/kit/entrances.js'
import { lancetHalf } from '../../src/kit/lancet.js'
import { panel } from '../../src/kit/panel.js'
import { frontPlan, depthPlan } from '../../src/kit/plan.js'
import { sweptRail, turned } from '../../src/kit/profiles.js'
import { rakeBands, traceryBar } from '../../src/kit/rake.js'
import { roofCap } from '../../src/kit/roofs.js'
import { roundel } from '../../src/kit/roundels.js'
import { rectReveal, sashFrame } from '../../src/kit/sash.js'
import { trimBands } from '../../src/kit/trim.js'
import { dividedLight } from '../../src/kit/windows.js'

export const parts = {
  archHead: {
    family: 'Openings', title: 'Round or elliptical head', bin: 1001871,
    terms: ['arch', 'arched', 'elliptical', 'segmental', 'semicircle', 'fanlight', 'transom', 'spandrel'],
    use: 'Set half the span as radius. Give a shorter rise for a shallow head. Stack bands from the glass out.',
    limit: 'The sweep starts at the spring line. Add jambs and radial bars separately.',
    draw(f) {
      archHead(f, { x: 1, spring: 2, radius: 0.8, rise: 0.65, segments: 24 }, s => {
        s.fan(-0.14, 0x456573, 9.375)
        s.band(0, -0.14, 0, 0.1, 0x874d39)
        s.band(0, 0.1, 0.14, 0.1, 0xc6754f)
        s.band(0.14, 0.1, 0.18, 0.16, 0xe2b67f)
      })
    },
  },
  lancetHalf: {
    family: 'Openings', title: 'Pointed lancet', bin: 3020373,
    terms: ['gothic', 'pointed arch', 'lancet', 'quadratic', 'cusp', 'bow'],
    use: 'Draw each half from the jamb to the cusp. Increase bow to lift the shoulders.',
    limit: 'A quadratic curve, not two circular arcs. Measure the shoulder before using it.',
    draw(f) {
      for (const side of [-1, 1]) {
        lancetHalf(f, { x: 1, spring: 2, radius: 0.6, rise: 1.35, side, segments: 16 }, s => {
          s.fan(-0.12, 0x406475, 9.375)
          s.band(0, -0.12, 0, 0.08, 0x775644)
          s.band(0, 0.08, 0.14, 0.08, 0xcc9564)
        })
      }
    },
  },
  roundel: {
    family: 'Openings', title: 'Rose window rim', bin: 3026500,
    terms: ['rose', 'oculus', 'oculi', 'round window', 'circular', 'roundel', 'medallion', 'disc', 'oval'],
    use: 'Use absolute radii. Repeat a radius at a different depth for the stone lining.',
    limit: 'The rim does not supply spokes or petals. Fit each pattern inside the circle.',
    draw(f) {
      roundel(f, { x: 1, y: 2, segments: 32 }, (s, i) => {
        s.disc(0.65, -0.15, 0x406475, 9.375)
        s.band(0.65, -0.15, 0.65, 0.1, 0x795444)
        s.band(0.65, 0.1, 0.74, 0.16, 0xdba16f)
        s.band(0.74, 0.16, 0.9, 0.13, i % 2 ? 0xa65638 : 0xbf7050)
      })
    },
  },
  traceryBar: {
    family: 'Openings', title: 'Raised tracery', bin: 2084600,
    terms: ['tracery', 'lattice', 'diamond', 'diagonal', 'chord', 'grille', 'spoke'],
    use: 'Specify full width perpendicular to the chord. Give a back plane to show both long edges.',
    limit: 'Ends are square. A curve needs several chords and a decision about the joints.',
    draw(f) {
      const path = [[1, 0], [1.6, 1], [1, 2], [0.4, 1], [1, 0]]
      for (let i = 1; i < path.length; i++) {
        traceryBar(f, path[i - 1], path[i], 0.09, 0.12, 0xcf915c,
          { back: 0, shade: 0x755141 })
      }
    },
  },
  rectReveal: {
    family: 'Windows', title: 'Recessed opening', bin: 1008082,
    terms: ['reveal', 'recess', 'recessed', 'jamb', 'lining', 'rectangular'],
    use: 'Line four sides between wall and glass. Light values follow sill, right jamb, head, left jamb.',
    limit: 'Cut the opening in the wall first. The lining does not remove an existing face.',
    draw(f) {
      rectReveal(f, 0, 1, 1.2, 2.6, {
        to: -0.24, color: 0xbc7650, light: [1, 0.8, 0.5, 0.75],
      })
      panel(f, 0, 1, 1.2, 2.6, -0.24, 0x466775, 9.375)
    },
  },
  sashFrame: {
    family: 'Windows', title: 'Sash with meeting rail', bin: 1008082,
    terms: ['sash', 'stile', 'rail', 'frame', 'double hung', 'window'],
    use: 'Fit paired stiles inside the opening. Set rail bottoms with at and shorten both ends with inset.',
    limit: 'For a different draw order, pass stiles and rails in separate calls around the glass.',
    draw(f) {
      rectReveal(f, 0, 1, 1.2, 3, { to: -0.15, color: 0x996044 })
      panel(f, 0, 1, 1.2, 3, -0.15, 0x405e6a, 9.375)
      sashFrame(f, 0, 1, 1.2, 3, {
        stiles: [0.08, -0.15, -0.05, 0xe0bb88],
        rails: [0.08, -0.15, -0.05, 0xe0bb88], at: [1, 1.96, 2.92], inset: 0.08,
      })
    },
  },
  dividedLight: {
    family: 'Windows', title: 'Divided light', bin: 1018895,
    terms: ['divided', 'muntin', 'pane', 'light', 'grid', 'glazing', 'sash'],
    use: 'Count panes, not bars. Layers set the depth and half-width of each run of flat bars.',
    limit: 'Use sashFrame for solid members. Set edges to false if a frame already surrounds the pane.',
    draw(f) {
      dividedLight(f, 0, 1, 1.2, 2.8, -0.14, 0x426573, {
        trim: 0xe1be8a, bars: [
          { columns: 3, z: -0.1, half: 0.025 },
          { rows: 4, z: -0.08, half: i => i === 2 ? 0.05 : 0.025 },
        ],
      })
    },
  },
  curtainGrid: {
    family: 'Windows', title: 'Curtain wall', bin: 3395389,
    terms: ['curtain', 'curtain wall', 'mullion', 'ribbon', 'glass', 'bay', 'grid'],
    use: 'List the seams, including both ends, then the pane tops. Vary glass by bay and floor.',
    limit: 'Mullions run the full height. Split the grid where the bay spacing changes.',
    draw(f) {
      curtainGrid(f, {
        bays: [0, 1, 3, 4], levels: [1.4, 2.8, 4.2], bottom: 0, z: -0.15,
        glass: (i, row) => (i + row) % 2 ? 0x3f6970 : 0x688696,
        rail: y => f.box(0, y - 0.1, -0.15, 4, y, -0.05, 0xb98152),
        mullion: { half: 0.06, back: 0, front: 0.22, color: 0xd7a575 },
      })
    },
  },
  panel: {
    family: 'Masonry', title: 'Flat panel', bin: 2012219,
    terms: ['panel', 'flat', 'rectangle', 'glass', 'glazing', 'brick', 'spandrel'],
    use: 'Supply left, bottom, right, top and projection. Kind 9.375 marks the glass.',
    limit: 'A single face has no returns. Use a box for thickness and keep the glass clear of the wall.',
    draw(f) {
      panel(f, 0, 0, 1.6, 0.4, 0, 0xb66344)
      panel(f, 0, 0.4, 1.6, 1.4, -0.08, 0x486d7b, 9.375)
    },
  },
  trimBands: {
    family: 'Masonry', title: 'Lintels and sills', bin: 1007810,
    terms: ['trim', 'lintel', 'sill', 'hood', 'overhang', 'stepped', 'course'],
    use: 'Give bottom, top, overhang, back, front and color for each strip. Negative overhang shortens it.',
    limit: 'Both ends move equally. Set unequal end positions in separate calls.',
    draw(f) {
      trimBands(f, 0, 1.4, [
        [1, 1.2, -0.08, 0, 0.1, 0x945537],
        [1.2, 1.31, 0, 0, 0.18, 0xbe724c],
        [1.31, 1.4, 0.09, 0, 0.25, 0xe0b17b],
      ])
    },
  },
  bars: {
    family: 'Masonry', title: 'Pickets and dentils', bin: 1015386,
    terms: ['bar', 'picket', 'dentil', 'bracket', 'grille', 'guard', 'baluster', 'ironwork'],
    use: 'Repeat a solid profile at a pitch or divide a span. Each row starts with half-width.',
    limit: 'These are straight uprights. Keep bends, curls and changing sections in the drawing.',
    draw(f) {
      bars(f, { x: 0, count: 7, span: 2.1, first: 0.5 }, [
        [0.05, 0, 0.85, 0, 0.1, 0x324c4c],
        [0.09, 0.85, 0.99, -0.04, 0.14, 0x986444],
      ])
    },
  },
  corniceBands: {
    family: 'Masonry', title: 'Stacked courses', bin: 3001084,
    terms: ['cornice', 'band', 'course', 'belt', 'coping', 'ledge'],
    use: 'Give one bottom, then top, back, front and color for each course. Every top starts the next course.',
    limit: 'One width throughout. Switch to trimBands for independent widths or gaps.',
    draw(f) {
      corniceBands(f, 0, 1.8, 3, [
        [3.22, 0, 0.18, 0xa55a3f], [3.3, 0, 0.34, 0xeab67f],
        [3.45, 0, 0.28, 0xc87852], [3.54, 0, 0.45, 0x834930],
      ])
    },
  },
  cornice: {
    family: 'Masonry', title: 'Bracketed cornice', bin: 3001980,
    terms: ['cornice', 'bracket', 'dentil', 'corbel', 'modillion', 'console'],
    use: 'Fit a count between end insets or hold a fixed pitch. Each bracket can have several steps.',
    limit: 'Spans the whole frame. Use corniceBands and bars for a shorter run or changing spacing.',
    draw(f) {
      cornice(f, {
        bottom: 4, courses: [[4.2, 0, 0.54, 0xbf7452], [4.32, 0, 0.65, 0xdfac78]],
        brackets: { left: 0.12, right: 0.12, width: 0.24, count: 5, steps: [
          [3.5, 3.8, 0, 0.22, 0x924a33], [3.8, 4, 0, 0.44, 0xab603c],
        ] },
      })
    },
  },
  rakeBands: {
    family: 'Masonry', title: 'Gable trim', bin: 3001917,
    terms: ['gable', 'rake', 'slope', 'sloping', 'coping', 'pediment', 'fascia'],
    use: 'Follow a sloping edge. Give vertical offsets, front depth and color. A back plane adds the high return.',
    limit: 'Offsets are vertical, not perpendicular to the slope. Use traceryBar for constant normal width.',
    draw(f) {
      const courses = [[0, 0.16, 0.2, 0xa05838], [0.16, 0.25, 0.3, 0xe2af7c]]
      rakeBands(f, [0, 2], [1.2, 3], courses, { back: 0 })
      rakeBands(f, [1.2, 3], [2.4, 2], courses, { back: 0 })
    },
  },
  cappedSteps: {
    family: 'Entrances', title: 'Straight stoop', bin: 1019943,
    terms: ['stoop', 'step', 'stair', 'staircase', 'flight', 'tread', 'riser', 'landing'],
    use: 'Descend from a landing toward +z. The landing supplies the first riser; the return value locates the last.',
    limit: 'Model the landing separately. Check the foot against grade and the space left on the sidewalk.',
    draw(f) {
      f.box(0, 0, 0, 1.6, 1, 0.65, 0xad6346)
      cappedSteps(f, {
        start: 0.65, height: 1, risers: 6, run: 0.28, bottom: 0, thickness: 0.05,
        nosing: 0.035, body: [0, 1.6, 0x915137], tread: [-0.04, 1.64, 0xd39c70],
      })
    },
  },
  turned: {
    family: 'Entrances', title: 'Turned profile', bin: 3001980,
    terms: ['turned', 'column', 'baluster', 'finial', 'post', 'shaft', 'spindle', 'capital'],
    use: 'Turn a list of height and radius pairs around a vertical axis. Repeat a height for a shelf.',
    limit: 'Circular sections only. Add caps if the ends are exposed and check the cost of repeated profiles.',
    draw(f) {
      turned(f, 0.5, 0.3, {
        segments: 16, color: 0xc88658, profile: [
          [0, 0.28], [0.1, 0.28], [0.1, 0.22], [0.18, 0.16],
          [1.3, 0.13], [1.35, 0.18], [1.48, 0.24], [1.55, 0.24],
        ],
      })
    },
  },
  sweptRail: {
    family: 'Entrances', title: 'Moulded handrail', bin: 3001980,
    terms: ['rail', 'railing', 'handrail', 'stoop', 'iron', 'stair', 'banister', 'landing'],
    use: 'Trace projection and height from the wall out. Use the returned function to land posts exactly under the rail.',
    limit: 'Projection must increase. The section stays upright. Add curls and decorative infill separately.',
    draw(f) {
      const at = sweptRail(f, 0.2, {
        path: [[0, 1.6], [0.5, 1.6], [1.8, 0.9]],
        section: [[-0.08, 0, 0x334746], [0.08, 0, 0x956047],
          [0.08, 0.12, 0xbd8050], [-0.08, 0.12, 0x835034]],
      })
      for (const z of [0.1, 0.5, 1.1, 1.7]) {
        f.box(0.16, at(z) - 0.85, z - 0.04, 0.24, at(z), z + 0.04, 0x344d50)
      }
    },
  },
  frontPlan: {
    family: 'Footprints', title: 'Face the street', bin: 4210048,
    terms: ['footprint', 'plan', 'ring', 'frontage', 'skew', 'projection', 'party line'],
    use: 'Put the first survey edge along x. Feed the returned x and z coordinates directly into the frame.',
    limit: 'Positive z faces the viewer. Check which edge faces the street and keep the registered ring intact.',
    draw(f) {
      const ring = [[0, 0], [10, 0], [12, -8], [3, -10]]
      const plan = frontPlan(ring)
      roofCap(f, plan, 2, 0x587472)
      for (let i = 0; i < plan.length; i++) {
        const [x, z] = plan[i], [u, v] = plan[(i + 1) % plan.length]
        f.face([[x, 0, z], [u, 0, v], [u, 2, v], [x, 2, z]], i ? 0x995b40 : 0xde9866)
      }
    },
  },
  depthPlan: {
    family: 'Footprints', title: 'Measure inward', bin: 4437132,
    terms: ['footprint', 'plan', 'depth', 'inward', 'party wall', 'setback', 'skew'],
    use: 'Use positive depth into the lot for sections and slopes. Negate depth when drawing in the row frame.',
    limit: 'A mapped seam can overlap the next lot. Check the entire mass against both party lines, including the rear.',
    draw(f) {
      const ring = [[0, 0], [10, 0], [12, -9], [2, -9]]
      const plan = depthPlan(ring)
      roofCap(f, plan.map(([x, d]) => [x, -d]), (x, z) => 2 + z / 4, 0x597776)
      for (const [i, [x, d]] of plan.entries()) {
        const [u, e] = plan[(i + 1) % plan.length]
        f.face([[x, 0, -d], [u, 0, -e], [u, 2 - e / 4, -e], [x, 2 - d / 4, -d]],
          i ? 0x9d593c : 0xd99a69)
      }
    },
  },
  roofCap: {
    family: 'Footprints', title: 'Roof around a court', bin: 4448767,
    terms: ['roof', 'flat roof', 'court', 'courtyard', 'slope', 'rim', 'light well'],
    use: 'Give an open outline in x and z. Supply a height or a function. Reuse the returned rim vertices for the walls.',
    limit: 'One optional court. Make separate caps for steps or ridges that break the plane.',
    draw(f) {
      const outline = [[0, 0], [5, 0], [5, -4], [0, -4]]
      const court = [[1, -1], [1, -3], [3, -3], [3, -1]]
      roofCap(f, outline, (x, z) => 3 + z * 0.08, 0x577975, court)
    },
  },
}
