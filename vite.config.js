import { housePages } from './scripts/house-pages.js'
import { cityPlugin } from './scripts/city.js'
import { relay } from './scripts/relay.js'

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
    cityPlugin(),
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
