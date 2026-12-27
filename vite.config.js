import { cityPlugin } from './scripts/city.js'
import { relay } from './scripts/relay.js'

function subway(server) {
  server.middlewares.use(relay())
}

export default {
  plugins: [cityPlugin(), { name: 'subway', configureServer: subway, configurePreviewServer: subway }],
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
          grove: ['./src/plaza.json'],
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
