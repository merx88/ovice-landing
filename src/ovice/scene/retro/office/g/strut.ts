// A rod from one point to another, for group g's bent frames (a chair's legs, a lamp's arm, a stand's
// links): made once at module load like every other part (see `docs/3d-asset-rules.md`).
import { Quaternion, Vector3, type BufferGeometry } from 'three'
import { rod } from '../f/parts'

const UP = new Vector3(0, 1, 0)

/** A rod of `radius` from `from` to `to`, in `sides`. */
export function strut(from: readonly [number, number, number], to: readonly [number, number, number], radius: number, sides = 8): BufferGeometry {
  const [a, b] = [new Vector3(...from), new Vector3(...to)]
  const along = b.clone().sub(a)
  const turn = new Quaternion().setFromUnitVectors(UP, along.clone().normalize())
  return rod(radius, along.length(), sides).applyQuaternion(turn).translate(...a.add(b).multiplyScalar(0.5).toArray())
}
