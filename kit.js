// Small builders and numbers shared by the ride, the rooms and the toys. One unit is about half a metre.
import * as THREE from 'three'
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js'

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
export const lerp = (a, b, t) => a + (b - a) * t
export const smooth = (x, a = 0, b = 1) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }
export const ease = (rate, dt) => 1 - Math.exp(-rate * dt) // the share of the way to go in this frame
export const random = seed => () => { seed = seed * 16807 % 2147483647; return (seed & 0xfffffff) / 0x10000000 }
export const pop = f => f <= 0 ? 0 : f >= 1 ? 1 : 1 - Math.cos(f * Math.PI * 2.2) * (1 - f) ** 2 // jumps out of the ground

const paints = new Map()
export const paint = (color, roughness = .72, metalness = 0) => {
  const key = `${color} ${roughness} ${metalness}`
  if (!paints.has(key)) paints.set(key, new THREE.MeshStandardMaterial({ color, roughness, metalness }))
  return paints.get(key)
}
export const mesh = (geometry, material, x = 0, y = 0, z = 0) => {
  const o = new THREE.Mesh(geometry, typeof material === 'string' ? paint(material) : material)
  o.position.set(x, y, z); o.castShadow = o.receiveShadow = true
  return o
}
export const box = (w, h, d, c, x, y, z) => mesh(new THREE.BoxGeometry(w, h, d), c, x, y, z)
export const round = (w, h, d, r, c, x, y, z) => mesh(new RoundedBoxGeometry(w, h, d, 4, r), c, x, y, z)
export const egg = (rx, ry, rz, c, x, y, z) => { const o = mesh(new THREE.SphereGeometry(1, 32, 20), c, x, y, z); o.scale.set(rx, ry, rz); return o }

export const lib = {} // models by name, filled by ride.js
export const put = (name, height, x = 0, y = 0, z = 0, turn = 0) => {
  const o = new THREE.Group(), m = lib[name].clone()
  m.scale.setScalar(height / lib[name].userData.height); o.add(m); o.position.set(x, y, z); o.rotation.y = turn
  return o
}
export const DOOR = { w: 5, h: 4.2 }, SHELF = DOOR.h + .88 // the shelf over a door and what stands on it
