export default {
  base: './',
  server: { host: '127.0.0.1', port: 5180, strictPort: true },
  build: {
    rollupOptions: {
      input: ['index.html', 'glide.html'],
      output: { manualChunks: { three: ['three'] } },
    },
  },
}
