import test from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Vector3 } from 'three'
import { chaseCamera } from '../src/view.js'

const me = Object.freeze({ id: 'local', x: 11, z: -24 })
test('Arkadan gelen oyuncu ve top, farklı kamera yönlerinde ve ekranlarda kadrajda kalır', () => {
  for (const [width, height] of [
    [1060, 636],
    [390, 844],
    [844, 390],
  ]) {
    const cam = new PerspectiveCamera(50, width / height, 0.045, 650)
    for (const yaw of [0, Math.PI, -Math.PI / 2, Math.PI / 3]) {
      const sx = Math.sin(yaw),
        cz = Math.cos(yaw)
      for (const zoom of [4.4, 5.88, 12]) {
        const controls = Object.freeze({ yaw, zoom, pitch: 0 })
        for (const [behind, side] of [
          [0.9, 0.18],
          [1.55, 0],
          [2.6, 0.6],
          [3, 0.55],
        ]) {
          const other = Object.freeze({
            id: 'chaser',
            x: me.x + behind * sx + side * cz,
            z: me.z + behind * cz - side * sx,
          })
          const amount = chaseCamera(cam, controls, me, me, [me, other], width, null, 1 / 60)
          assert.ok(amount > 0)
          cam.updateProjectionMatrix()
          cam.updateMatrixWorld()
          for (const v of [
            new Vector3(me.x, 1.85, me.z),
            new Vector3(me.x, 0, me.z),
            new Vector3(other.x, 1.85, other.z),
            new Vector3(other.x, 0, other.z),
            new Vector3(me.x - 0.82 * sx, 0.11, me.z - 0.82 * cz),
          ]) {
            v.project(cam)
            assert.ok([v.x, v.y, v.z].every((n) => Math.abs(n) < 1))
          }
        }
      }
    }
  }
})

test('Kamera takipçi yaklaşınca ve uzaklaşınca yumuşak geçiş yapar', () => {
  const controls = Object.freeze({ yaw: 0, zoom: 5.88, pitch: 0 })
  const cam = new PerspectiveCamera()
  const runner = { id: 'other', x: me.x, z: me.z + 1.6 }
  const forward = { id: 'forward', x: me.x, z: me.z - 1 }
  const base = [me, forward, { id: 'wide', x: me.x + 10, z: me.z + 1.6 }]
  const step = (prev, roster, dt = 1 / 60) => chaseCamera(cam, controls, me, me, roster, 1080, prev, dt)
  const initial = step(null, base)
  const rest = cam.position.clone()
  assert.equal(initial, 0)
  const full = [...base, runner]
  const first = step(initial, full)
  assert.ok(first > 0 && first < 0.15)
  let level = first
  for (let i = 1; i < 60; i++) level = step(level, full)
  assert.ok(level > 0.99 && cam.position.y > rest.y && cam.position.z > rest.z)
  assert.ok(Math.abs(level - step(initial, full, 1)) < 1e-6)
  const returning = step(level, base)
  assert.ok(returning < level && returning > 0.9)
  step(returning, base, 4)
  assert.ok(rest.distanceTo(cam.position) < 0.001)
})
