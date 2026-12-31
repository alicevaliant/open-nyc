import { loadBytes } from '../data.js'
import { load, seek } from './names.js'

let db
self.onmessage = async ({ data }) => {
  try {
    if (data.url) {
      const bytes = await loadBytes(data.url)
      db = load(JSON.parse(new TextDecoder().decode(bytes)), data.areas)
      self.postMessage({ ready: true })
    } else {
      self.postMessage({ rows: seek(db, data.text, data.eye) })
    }
  } catch {
    self.postMessage({ failed: true })
  }
}
