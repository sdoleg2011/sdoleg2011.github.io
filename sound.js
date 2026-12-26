// Short soft sounds under the visitor's own presses. Nothing plays by itself, the button in the corner turns them off.
// All of them are CC0. click, pop: Interface Sounds by Kenney (kenney.nl). note: marimba from github.com/sgossner/VCSL. quack: freesound.org/s/791152 by Mari0411.
const VOLUME = { click: .5, pop: .55, note: .5, quack: .55 }, sounds = {}
const decoder = new OfflineAudioContext(1, 1, 48000) // decodes ahead of time, so the very first press already sounds
for (const name in VOLUME) fetch(`assets/sounds/${name}.wav`, { priority: 'low' }).then(r => r.arrayBuffer()).then(b => decoder.decodeAudioData(b)).then(b => { sounds[name] = b }).catch(() => {}) // the site works without them

export let quiet = false
try { quiet = localStorage.quiet === 'yes' } catch {} // a browser may forbid the storage
export function turnSound() {
  quiet = !quiet
  try { localStorage.quiet = quiet ? 'yes' : 'no' } catch {}
}

let speakers = null
export function play(name, { rate = 1, volume = 1, after = 0 } = {}) {
  if (quiet || !sounds[name] || navigator.userActivation?.hasBeenActive === false) return // a finger that only began to move may not make a sound yet
  speakers ??= new AudioContext(); if (speakers.state !== 'running') speakers.resume()
  const source = new AudioBufferSourceNode(speakers, { buffer: sounds[name], playbackRate: rate })
  source.connect(new GainNode(speakers, { gain: VOLUME[name] * volume })).connect(speakers.destination); source.start(speakers.currentTime + after)
}
addEventListener('click', e => { if (e.target.closest?.('a, button, .screen')) play('click') })
