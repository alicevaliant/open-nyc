import { finder } from '../finder.js'
import { parkGuide } from '../park-guide.js'
import { directory } from '../neighborhoods.js'
import { places } from '../geo.js'

const $ = (selector) => document.querySelector(selector)

export function placeBrowser(camera, localOnly, destination, beforeOpen, openPlan) {
  const guideButton = $('#park-switch')
  const gardenGuide = $('#park-guide')
  function switchGuide(on) {
    $('#area-guide').hidden = on
    gardenGuide.hidden = !on
    guideButton.textContent = on ? '← All areas' : 'Central Park guide →'
    guideButton.setAttribute('aria-pressed', on)
    $('#areas-heading').textContent = on ? 'Central Park' : 'Five boroughs'
    if (on && !gardenGuide.childElementCount) {
      const stops = places.filter(
        (s) => s.park || s.streetView?.garden || s.walk === 'columbus' || s.slug === 'columbus',
      )
      parkGuide(gardenGuide, stops, (stop) => {
        $('#boroughs').close()
        destination(stop)
      })
    }
  }
  guideButton.onclick = () => switchGuide(gardenGuide.hidden)
  const openCity = directory($('#boroughs'), destination)
  function openAreas(park) {
    beforeOpen()
    switchGuide(park)
    openCity()
  }
  const openFinder = finder($('#finder'), camera, destination, openAreas, localOnly, openPlan)
  $('#browse').onclick = () => {
    beforeOpen()
    openFinder()
  }
}
