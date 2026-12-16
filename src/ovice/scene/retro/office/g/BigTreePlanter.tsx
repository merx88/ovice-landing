import type { GroupProps } from '@react-three/fiber'
import { CylinderGeometry, Matrix4, Quaternion, Vector3, type BufferGeometry } from 'three'
import { disc, extrudeLow, lumps } from '../../../city/buildings/low'
import { roundedCylinder, roundSegments } from '../../../geometry'
import { toy } from '../../materials'
import { placed } from '../d/parts'
import { join } from '../f/parts'

// 큰 나무 화분 (docs/reference/2026-12-06/13): a small tree in a big round pot, for a garden corner. The pot is
// a fat cream tub, a little narrower at its foot, with an orange band low round it and dark soil at its top;
// out of it a brown trunk rises and forks into three branches, under a broad crown of five lumps of leaves,
// wider across than deep: a big bright one on top, a bright one at the left and a dark one at the right
// under it, and below them a dark one at the left and a bright one at the right. The lumps are 20-faced
// balls, as the rules want leaves. Its proportions are the sheet's, sized to stand 1.9 m high, well above
// the office's potted plant (0.7 m): the pot is 0.94 m across and 0.56 m high, the crown 1.9 m across.
const POT = { top: 0.47, foot: 0.44, height: 0.56, edge: 0.09, sides: 32 } as const
const BAND = { from: 0.12, height: 0.07 } as const
const TRUNK = { foot: 0.11, top: 0.075, fork: 1.0, radius: 0.05 } as const

const UP = new Vector3(0, 1, 0)

/** A branch from `from` to `to`, a cylinder `radius` round, a little longer so that its ends sink into what they meet. */
function branch(from: readonly [number, number, number], to: readonly [number, number, number], radius: number): BufferGeometry {
  const [a, b] = [new Vector3(...from), new Vector3(...to)]
  const along = b.clone().sub(a)
  const geometry = new CylinderGeometry(radius * 0.8, radius, along.length() + radius, 8)
  return geometry.applyMatrix4(new Matrix4().compose(
    a.add(b).multiplyScalar(0.5),
    new Quaternion().setFromUnitVectors(UP, along.normalize()),
    new Vector3(1, 1, 1),
  ))
}

const pot = roundedCylinder(POT.top, POT.foot, POT.height, POT.edge, POT.sides)
/** The band, just proud of the pot where it runs round it. */
const bandRadius = POT.foot + (POT.top - POT.foot) * ((BAND.from + BAND.height / 2) / POT.height) + 0.006
const band = new CylinderGeometry(
  bandRadius,
  bandRadius,
  BAND.height,
  roundSegments(bandRadius, POT.sides),
  1,
  true,
).translate(0, BAND.from + BAND.height / 2, 0)
const soil = placed(extrudeLow(disc(POT.top - 0.05, 16), 0.01, 0), { at: [0, POT.height + 0.002, 0], turn: [-Math.PI / 2, 0, 0] })

const FORK = [0, TRUNK.fork, 0] as const
const wood = join([
  new CylinderGeometry(TRUNK.top, TRUNK.foot, TRUNK.fork - POT.height + 0.08, 10).translate(0, (TRUNK.fork + POT.height - 0.08) / 2, 0),
  branch(FORK, [-0.4, 1.2, 0.12], TRUNK.radius),
  branch(FORK, [0.36, 1.22, -0.02], TRUNK.radius),
  branch(FORK, [0.02, 1.36, 0], TRUNK.radius + 0.005),
])

/** The crown's lumps, in its two greens: the bright ones up top and to the sides, the dark ones under them. */
const bright = lumps([
  { at: [0, 1.5, 0], size: [0.56, 0.42, 0.54] },
  { at: [-0.55, 1.29, 0.18], size: [0.47, 0.36, 0.44] },
  { at: [0.45, 0.98, -0.26], size: [0.4, 0.28, 0.38] },
])
const dark = lumps([
  { at: [0.54, 1.29, 0.04], size: [0.45, 0.36, 0.44] },
  { at: [-0.43, 0.98, -0.16], size: [0.4, 0.28, 0.36] },
])

export function BigTreePlanter(props: GroupProps) {
  return (
    <group {...props}>
      <mesh geometry={pot} material={toy('cream')} castShadow receiveShadow />
      <mesh geometry={band} material={toy('orange')} />
      <mesh geometry={soil} material={toy('soil')} />
      <mesh geometry={wood} material={toy('cocoa')} castShadow />
      <mesh geometry={bright} material={toy('companyLime')} />
      <mesh geometry={dark} material={toy('leafDark')} />
    </group>
  )
}
