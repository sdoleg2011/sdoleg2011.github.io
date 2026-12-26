// three.js groundwork: the renderer, soft room light, models from the games, and warming everything up before the start.
import * as THREE from 'three'
import { GLTFLoader } from './vendor/GLTFLoader.js'
import { mergeGeometries } from './vendor/BufferGeometryUtils.js'
import { RoomEnvironment } from './vendor/RoomEnvironment.js'

export function makeRenderer(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap
  renderer.toneMapping = THREE.NeutralToneMapping
  renderer.toneMappingExposure = 1.05
  return renderer
}

export function roomLight(renderer, scene, intensity) {
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), .04).texture
  scene.environmentIntensity = intensity
}

// The game models come as 60-130 small parts. Here they are merged into one to three meshes that keep their colours in
// the vertices: a giant costs three draw calls instead of a hundred. The model stands on the ground, centred.
const loader = new GLTFLoader()
export async function model(name) {
  const { scene } = await loader.loadAsync(`assets/models/${name}.glb`), kinds = new Map()
  scene.updateMatrixWorld(true)
  scene.traverse(o => {
    if (!o.isMesh) return
    const m = o.material, kind = m.map ? 'map' : m.emissiveIntensity * m.emissive.getHex() > 0 ? 'glow' : m.metalness > .6 ? 'metal' : 'paint'
    if (!kinds.has(kind)) kinds.set(kind, { map: m.map, geos: [] })
    const g = o.geometry.clone().applyMatrix4(o.matrixWorld)
    for (const a of Object.keys(g.attributes)) if (a !== 'position' && a !== 'normal' && !(a === 'uv' && m.map)) g.deleteAttribute(a)
    if (!m.map) {
      const c = kind === 'glow' ? m.emissive : m.color
      g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).map((_, i) => [c.r, c.g, c.b][i % 3]), 3))
    }
    kinds.get(kind).geos.push(g)
  })
  const root = new THREE.Group()
  for (const [kind, { map, geos }] of kinds) {
    const mesh = new THREE.Mesh(mergeGeometries(geos), kind === 'glow' ? new THREE.MeshBasicMaterial({ vertexColors: true })
      : new THREE.MeshStandardMaterial({ map, vertexColors: !map, roughness: kind === 'metal' ? .3 : .5, metalness: kind === 'metal' ? .8 : 0 }))
    mesh.castShadow = mesh.receiveShadow = kind !== 'glow'
    root.add(mesh)
  }
  const all = new THREE.Box3().setFromObject(root), mid = all.getCenter(new THREE.Vector3())
  root.children.forEach(m => m.geometry.translate(-mid.x, -all.min.y, -mid.z))
  root.userData.height = all.max.y - all.min.y
  return root
}

// Compiles every shader and uploads every model while the bulbs of the loading screen light up, so nothing freezes later.
export async function warm(renderer, scene, camera) {
  await renderer.compileAsync(scene, camera)
  const was = []
  scene.traverse(o => { if (!o.isLight) { was.push([o, o.visible, o.frustumCulled]); o.visible = true; o.frustumCulled = false } })
  renderer.render(scene, camera)
  for (const [o, visible, culled] of was) { o.visible = visible; o.frustumCulled = culled }
}
