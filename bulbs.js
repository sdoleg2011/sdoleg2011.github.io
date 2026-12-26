// All light bulbs of the park in two draw calls: one mesh for the glass, one cloud of points for the halo.
import * as THREE from 'three'
import { clamp, lerp } from './kit.js'

const halo = (() => {
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 64
  const a = g.createRadialGradient(32, 32, 0, 32, 32, 32)
  for (const [at, color] of [[0, '#fff'], [.18, '#ffffff8c'], [.5, '#ffffff1f'], [1, '#fff0']]) a.addColorStop(at, color)
  g.fillStyle = a; g.fillRect(0, 0, 64, 64)
  return new THREE.CanvasTexture(c)
})()
const WHITE = new THREE.Color('#fff'), color = new THREE.Color(), matrix = new THREE.Matrix4()

export class Bulbs {
  list = []
  hand = null // the pointer in the plane of the big letters
  add(owner, x, y, z, kind, n, tint = '#ffb43a', r = .1, moves = kind === 'letter') { this.list.push({ owner, p: new THREE.Vector3(x, y, z), kind, n, color: new THREE.Color(tint), r, moves, lit: true }) }
  row(owner, points, gap, z, kind, tint, r) {
    let n = 0
    for (let i = 0; i < points.length - 1; i++) {
      const [a, b] = [points[i], points[i + 1]], count = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / gap))
      for (let j = 0; j < count; j++) this.add(owner, lerp(a[0], b[0], j / count), lerp(a[1], b[1], j / count), z, kind, n++, tint, r)
    }
  }
  hang(world, size) { // once everything stands in its place
    world.updateMatrixWorld(true)
    for (const b of this.list) {
      b.w = b.owner.localToWorld(b.p.clone()); b.home = b.owner
      while (b.home && b.home.parent !== world) b.home = b.home.parent
    }
    const count = this.list.length, cloud = new THREE.BufferGeometry()
    this.glass = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 8), new THREE.MeshBasicMaterial({ toneMapped: false }), count)
    for (const name of ['position', 'color']) cloud.setAttribute(name, new THREE.BufferAttribute(new Float32Array(count * 3), 3))
    this.halo = new THREE.Points(cloud, new THREE.PointsMaterial({ size, map: halo, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, vertexColors: true, toneMapped: false }))
    this.glass.frustumCulled = this.halo.frustumCulled = false
    world.add(this.glass, this.halo)
  }
  update(time, still, hand) { // the letters light up around the hand
    const { position, color: glow } = this.halo.geometry.attributes
    this.list.forEach((b, i) => {
      if (!b.home.visible) {
        if (b.lit) { b.lit = false; this.glass.setMatrixAt(i, matrix.makeScale(0, 0, 0)); glow.setXYZ(i, 0, 0, 0) }
        return
      }
      b.lit = true
      let v = 1, spread = .55
      if (b.kind === 'chase') v = still ? 1 : .28 + .72 * ((b.n - Math.floor(time * 7)) % 3 === 0)
      else if (b.kind === 'letter') {
        const on = time - .35 - b.n * .16
        v = still ? 1 : on < 0 ? .06 : on < .5 ? (Math.sin(on * 70) > 0 ? 1 : .15) : .86 + .14 * Math.sin(time * 3 - b.w.x * .7)
        if (hand) v += 1.3 * Math.max(0, 1 - Math.hypot(b.w.x - hand.x, b.w.y - hand.y) / 2.4)
      } else if (b.kind === 'line') { v = still ? .6 : .22 + 1.1 * Math.max(0, Math.sin(time * 5.5 + b.w.z * 1.1)) ** 8; spread = .5 }
      else if (b.kind === 'wheel') v = still ? .8 : .45 + .55 * Math.max(0, Math.sin(b.n * .314 - time * 2))
      else if (b.kind === 'star') { v = .35 + .65 * Math.abs(Math.sin(time * .9 + b.n)); spread = .3 }
      if (b.moves) b.owner.localToWorld(b.w.copy(b.p))
      this.glass.setMatrixAt(i, matrix.makeScale(b.r, b.r, b.r).setPosition(b.w))
      this.glass.setColorAt(i, color.copy(b.color).multiplyScalar(.35 + v * .9).lerp(WHITE, clamp(v - .55) * .7))
      position.setXYZ(i, b.w.x, b.w.y, b.w.z + .06)
      glow.setXYZ(i, b.color.r * v * spread, b.color.g * v * spread, b.color.b * v * spread)
    })
    this.glass.instanceMatrix.needsUpdate = this.glass.instanceColor.needsUpdate = position.needsUpdate = glow.needsUpdate = true
  }
}
