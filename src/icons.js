const paths = {
  compass: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM17 7l-3 7-7 3 3-7 7-3ZM10 10l4 4',
  ahead: 'M12 21V3M5 10l7-7 7 7',
  layers: 'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
  fly: 'M21 3 3 11l8 2 2 8 8-18Zm0 0L11 13',
  train:
    'M5 16V6q0-3 3-3h8q3 0 3 3v10q0 2-2 2H7q-2 0-2-2ZM5 11h14M12 3v8M8 14.5h.7M15 14.5h.7M8 18l-3 3M16 18l3 3',
  walk: 'M14 5a1.6 1.6 0 1 1 0-3.2A1.6 1.6 0 0 1 14 5ZM6 13l1-4 5-2 3 4 4 1M12 7l-2 7 5 3 1 5M10 14l-2 5-4 3',
  atlas: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  pin: 'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
  down: 'm6 9 6 6 6-6',
  search: 'M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0Zm-2 6 6 6',
  day: 'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0ZM12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5m13 13L20 20M20 4l-1.5 1.5m-13 13L4 20',
  sunset: 'M7 17a5 5 0 1 1 10 0M2 17h20M6 21h12M12 2v6m-3-3 3 3 3-3M3 9l2 2m14 0 2-2',
  night: 'M20.8 14A9.2 9.2 0 0 1 10 3.2 9.3 9.3 0 1 0 20.8 14Z',
  rain: 'M12 3c3.6 4.4 5.6 7.6 5.6 10.6a5.6 5.6 0 0 1-11.2 0C6.4 10.6 8.4 7.4 12 3ZM9.4 14a2.8 2.8 0 0 0 2.4 2.7',
  camera:
    'M3 8a2 2 0 0 1 2-2h2.5L9 3.5h6L16.5 6H19a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2ZM15.6 13a3.6 3.6 0 1 1-7.2 0 3.6 3.6 0 0 1 7.2 0Z',
  tags: 'M4 4h16a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-5l-3 4-3-4H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2ZM7 10h10',
  help: 'M9 8a3.2 3.2 0 1 1 5 2.7c-1.5 1-2 1.4-2 3M12 18v.2M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0Z',
  expand: 'M14 4h6v6M20 4l-7 7M10 20H4v-6m0 6 7-7',
  close: 'M6 6l12 12M6 18 18 6',
  plus: 'M12 4v16M4 12h16',
  minus: 'M4 12h16',
  sliders:
    'M3 7h4m5 0h9M3 17h9m5 0h4M7 7a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0M12 17a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0',
  gauge: 'M3 19a10 10 0 1 1 18 0H3Zm9-5 5-6M13 14a1 1 0 1 1-2 0 1 1 0 1 1 2 0Z',
  height: 'M12 2v20m-4-4 4 4 4-4M8 6l4-4 4 4M3 12h3m12 0h3',
  reset: 'M3 11a9 9 0 1 1 2.3 7M3 4v7h7',
}
export function icon(el, name) {
  el.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[name]}"/></svg>`
}
for (const el of document.querySelectorAll('[data-icon]')) icon(el, el.dataset.icon)
