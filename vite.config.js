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
      input: ['index.html', 'glide.html', 'contribute.html'],
      output: { manualChunks: { three: ['three'] } },
    },
  },
}
