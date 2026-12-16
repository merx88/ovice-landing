import type { GroupProps } from '@react-three/fiber'
import { CylinderGeometry, Vector3 } from 'three'
import { extrudeLow } from '../../../city/buildings/low'
import { roundedCylinder, tubeThrough } from '../../../geometry'
import { glow, toy } from '../../materials'
import { frameRect, join, pad, panel } from '../f/parts'

// 검사대 (docs/reference/2026-12-06/08): a small work bench, a thick cream top with a blue-grey mat set in
// it, over a blue-grey apron with one orange drawer (a cream handle) at the front, on four dark legs
// with capped feet; from a dark block at the middle of its back a dark post goes up, bends forward over
// the top and holds, by a joint, a long orange lamp head glowing underneath: the stand to look closely
// by. Its top as high as the office table's (0.58 m), a chair drawn up to its front (+z); its width and
// depth the drawing's proportions to that height.
const TOP = { width: 1.0, depth: 0.79, height: 0.58, thick: 0.067, round: 0.06 } as const
const MAT = { width: 0.72, depth: 0.46, z: 0.05, thick: 0.006 } as const
const APRON = { width: 0.93, depth: 0.72, height: 0.2, round: 0.05 } as const
const DRAWER = { width: 0.615, height: 0.13, depth: 0.024, gap: 0.012 } as const
const HANDLE = { width: 0.155, height: 0.045, depth: 0.03 } as const
const LEG = { top: 0.05, bottom: 0.042, x: 0.376, z: 0.283, cap: 0.065 } as const
const LAMP = { z: -0.293, block: [0.15, 0.13, 0.05], post: 0.045, rise: 1.1, reach: -0.03, bend: 0.1 } as const
const HEAD = { width: 0.655, depth: 0.32, height: 0.125, bottom: 0.94, z: 0.034 } as const

const apronBase = TOP.height - TOP.thick - APRON.height
const drawerY = apronBase + APRON.height / 2 - 0.005
const front = APRON.depth / 2

/** The post up from the block at the back, bent forward over the top to the joint above the head. */
function arm() {
  const [z, rise, reach, r] = [LAMP.z, LAMP.rise, LAMP.reach, LAMP.bend]
  const points = [new Vector3(0, TOP.height + LAMP.block[2] - 0.01, z), new Vector3(0, rise - r, z)]
  for (let step = 1; step < 4; step++) {
    const angle = Math.PI - (step / 4) * (Math.PI / 2)
    points.push(new Vector3(0, rise - r + Math.sin(angle) * r, z + r + Math.cos(angle) * r))
  }
  points.push(new Vector3(0, rise, z + r), new Vector3(0, rise, reach))
  return tubeThrough(points, LAMP.post, { tubularSegments: 24, radialSegments: 10 })
}

// Every part made once, for every copy
const cream = join([
  // The top
  pad(TOP.width, TOP.depth, TOP.thick, TOP.round, 0.025, TOP.height - TOP.thick, 3),
  // The drawer's handle
  panel(HANDLE.width, HANDLE.height, HANDLE.depth, HANDLE.height / 2, 0.01, 3).translate(0, drawerY, front + DRAWER.depth + HANDLE.depth / 2 - 0.004),
])
const blue = join([
  // The apron under the top
  pad(APRON.width, APRON.depth, APRON.height + 0.005, APRON.round, 0.025, apronBase, 3),
  // The mat set in the top
  pad(MAT.width, MAT.depth, MAT.thick, 0.04, 0, TOP.height - 0.002, 2).translate(0, 0, MAT.z),
])
const orange = join([
  // The drawer's front, standing a little out of the apron
  panel(DRAWER.width, DRAWER.height, DRAWER.depth, 0.02, 0.006, 2).translate(0, drawerY, front + DRAWER.depth / 2 - 0.002),
  // The lamp head
  pad(HEAD.width, HEAD.depth, HEAD.height, 0.06, 0.035, HEAD.bottom, 3).translate(0, 0, HEAD.z),
])
const dark = join([
  // The legs, a little narrower to their foot, and the caps they stand in
  ...[-1, 1].flatMap((sx) =>
    [-1, 1].flatMap((sz) => [
      new CylinderGeometry(LEG.top, LEG.bottom, apronBase - LEG.cap + 0.01, 10).translate(sx * LEG.x, LEG.cap + (apronBase - LEG.cap) / 2, sz * LEG.z),
      roundedCylinder(LEG.bottom + 0.004, LEG.bottom + 0.004, LEG.cap, 0.008, 10).translate(sx * LEG.x, 0, sz * LEG.z),
    ]),
  ),
  // A thin dark seam round the drawer
  extrudeLow(
    frameRect(DRAWER.width + DRAWER.gap * 2, DRAWER.height + DRAWER.gap * 2, 0.03, DRAWER.gap + 0.002, 2),
    0.01,
    0,
  ).translate(0, drawerY, front + 0.002),
  // The lamp: its block on the top, the bent post, and the joint the head hangs from
  pad(LAMP.block[0], LAMP.block[1], LAMP.block[2], 0.025, 0.012, TOP.height - 0.005, 2).translate(0, 0, LAMP.z),
  arm(),
  new CylinderGeometry(0.055, 0.055, 0.12, 12).rotateZ(Math.PI / 2).translate(0, LAMP.rise - 0.01, LAMP.reach),
])
/** The light along the underside of the head. */
const light = pad(HEAD.width - 0.04, HEAD.depth - 0.04, 0.04, 0.035, 0.006, HEAD.bottom - 0.022, 2).translate(0, 0, HEAD.z)

export function InspectionBench(props: GroupProps) {
  return (
    <group {...props}>
      <mesh geometry={cream} material={toy('creamShade')} castShadow receiveShadow />
      <mesh geometry={blue} material={toy('companyBlue')} castShadow receiveShadow />
      <mesh geometry={orange} material={toy('tangerine')} castShadow />
      <mesh geometry={dark} material={toy('companyCharcoal')} castShadow />
      <mesh geometry={light} material={glow('cream', 0.9)} />
    </group>
  )
}
