import { recordAssets } from './scripts/record-tiles.js'
import { housePages } from './scripts/house-pages.js'
import { cityPlugin } from './scripts/city.js'
import { relay } from './scripts/relay.js'

// Pack the area directory's eager outlines as x/y offsets in tenths of a
// metre. Leave the original data intact for Node tools and finer surveys.
function neighborhoodDeltas() {
  return {
    name: 'neighborhood-deltas',
    apply: 'build',
    enforce: 'pre',
    transform(source, id) {
      if (!id.endsWith('/src/boroughs.json')) return
      const rows = JSON.parse(source)
      for (const row of rows) {
        for (const ring of row[7].flat()) {
          for (let i = ring.length - 1; i >= 0; i--) {
            const value = ring[i] * 10
            const delta = value - (i < 2 ? 0 : ring[i - 2] * 10)
            if (!Number.isSafeInteger(value) || !Number.isSafeInteger(delta)) return
            if (Object.is(value, -0) || value / 10 !== ring[i]) return
            ring[i] = delta
          }
        }
      }
      return JSON.stringify({ deltas: rows })
    },
  }
}

function subway(server) {
  server.middlewares.use(relay())
}

export default {
  worker: {
    format: 'es',
    plugins: () => [housePages()],
    rollupOptions: {
      output: {
        // Pages must not import their worker entry: changing one study would
        // invalidate every page. Share the drawing primitives as a unit.
        manualChunks(id) {
          if (
            /\/src\/(kit\/|row-frame\.js$|geo\.js$|lettering\.js$|facades\.js$)/.test(id) ||
            id.includes('/node_modules/earcut/') ||
            id.endsWith('/surveys/5079725.json')
          )
            return 'drawing'
        },
      },
    },
  },
  plugins: [
    neighborhoodDeltas(),
    cityPlugin(),
    recordAssets(),
    housePages(),
    { name: 'subway', configureServer: subway, configurePreviewServer: subway },
  ],
  base: './',
  server: { host: '127.0.0.1', port: 5180, strictPort: true },
  build: {
    rollupOptions: {
      input: ['index.html', 'roof.html'],
      output: {
        manualChunks: {
          three: ['three'],
          // Keep the large survey arrays out of the viewer logic chunk.
          campus: ['./src/wtc-north.js', './src/plaza.js', './src/liberty-park.js'],
          neighborhoods: ['./src/boroughs.json'],
          centralPark: [
            './src/park-landmarks.js',
            './src/park-edge.js',
            './src/belvedere.js',
            './src/bethesda.js',
            './src/mallart.js',
            './src/balto.js',
            './src/needle.js',
            './src/northgarden.js',
          ],
          cityParks: [
            './src/columbus.js',
            './src/little.js',
            './src/highwalk.js',
            './src/armyp.js',
            './src/coney.js',
            './src/nybg.js',
            './src/gantry.js',
            './src/richmond.js',
          ],
          boroughParks: [
            './src/prospect.js',
            './src/unisphere.js',
            './src/poe.js',
            './src/snug.js',
            './src/schurz.js',
            './src/fortgreene.js',
          ],
          gardens: [
            './src/farm.js',
            './src/grange.js',
            './src/heisser.js',
            './src/maria.js',
            './src/grover.js',
            './src/jackie.js',
            './src/morningside.js',
            './src/marcus.js',
          ],
          // branches → crown → paint uses the trail shader. Keep it on this side
          // of the garden model imports rather than creating a chunk cycle.
          grove: ['./src/plaza.json', './src/branches.js', './src/park-finish.js'],
          streetscapes: [
            './src/amnh.js',
            './src/metsteps.js',
            './src/yorkville.js',
            './src/apollo.js',
            './src/starr.js',
            './src/kolache.js',
            './src/strand.js',
            './src/times.js',
            './src/reggio-front.js',
            './src/macdougal.js',
            './src/generation-front.js',
            './src/carnegie.js',
            './src/tower-finish.js',
          ],
          bridges: [
            './src/brooklyn-bridge.js',
            './src/manhattan-bridge.js',
            './src/williamsburg-bridge.js',
            './src/queensboro-bridge.js',
          ],
          square: ['./src/square-grounds.json', './src/square-seats.json', './src/dog-runs.json'],
        },
      },
    },
  },
}
