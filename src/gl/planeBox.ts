import { Mesh, Vector3, type BufferAttribute, type Camera, type Group } from 'three'

/**
 * Development only, for `?debug=path`: the aircraft's outline on screen, as a few
 * hundred points of its own skin in css px. A box round a banked wing is mostly
 * air, so the points are what the text is checked against.
 */
export const plane = { points: [] as Array<[number, number]>, roll: 0, yaw: 0, seen: false }

const SAMPLES = 320
let skin: Vector3[] = []
const v = new Vector3()

export function reportBox(group: Group, model: Group, camera: Camera, size: { width: number; height: number }) {
  plane.seen = group.visible
  plane.roll = group.rotation.z
  plane.yaw = group.rotation.y
  if (!group.visible) return
  group.updateMatrixWorld(true)
  if (!skin.length) {
    const all: Vector3[] = []
    group.traverse((node) => {
      if (!(node instanceof Mesh)) return
      const at = node.geometry.getAttribute('position') as BufferAttribute
      for (let i = 0; i < at.count; i += 7) {
        all.push(model.worldToLocal(node.localToWorld(new Vector3().fromBufferAttribute(at, i))))
      }
    })
    const step = Math.max(1, Math.floor(all.length / SAMPLES))
    skin = all.filter((_, i) => i % step === 0)
    plane.points = skin.map(() => [0, 0])
  }
  skin.forEach((p, i) => {
    v.copy(p).applyMatrix4(model.matrixWorld).project(camera)
    plane.points[i][0] = ((v.x + 1) / 2) * size.width
    plane.points[i][1] = ((1 - v.y) / 2) * size.height
  })
}
