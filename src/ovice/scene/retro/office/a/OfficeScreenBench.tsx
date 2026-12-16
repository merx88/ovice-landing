import type { GroupProps } from '@react-three/fiber'
import { CylinderGeometry } from 'three'
import { doorFrame, extrudeLow, roundTop } from '../../../city/buildings/low'
import { glow, toy } from '../../materials'
import { join, panel, post, slab } from './parts'

// OF-SBN-01 · screen bench: a thick cream arch standing on the floor, its face
// an orange arched niche holding a big dark screen with a light strip over it,
// two orange speaker discs on each of its sides, and before it a low cream
// bench on three steel posts.
const ARCH = { width: 1.55, height: 1.4, round: 0.62, depth: 0.3, z: -0.18, wall: 0.1 } as const
/** The orange back of the niche, this far behind the arch's face. */
const NICHE = { back: 0.12 } as const
const SCREEN = { width: 0.86, height: 0.48, y: 0.78 } as const
const BENCH = { width: 1.42, depth: 0.3, top: 0.42, thick: 0.05, z: 0.18 } as const

const face = ARCH.z + ARCH.depth / 2
const niche = face - NICHE.back

/** Cream: the arch's thick rim, and the bench's top. */
const cream = join(
  extrudeLow(doorFrame(ARCH.width, ARCH.height, ARCH.round, ARCH.wall, 4), ARCH.depth, 0.04).translate(0, 0, ARCH.z),
  slab(BENCH.width, BENCH.depth, 0.1, BENCH.top - BENCH.thick, BENCH.thick, 0.02, 0, BENCH.z),
)
/** Orange: the niche's back and its lining, and the speaker discs on the arch's sides. */
const back = ARCH.depth - NICHE.back
const orange = join(
  extrudeLow(
    roundTop(ARCH.width - ARCH.wall * 2 + 0.02, ARCH.height - ARCH.wall + 0.01, ARCH.round - ARCH.wall + 0.01, 4),
    back,
    0,
  ).translate(0, 0, ARCH.z - ARCH.depth / 2 + back / 2),
  extrudeLow(
    doorFrame(ARCH.width - ARCH.wall * 2 + 0.01, ARCH.height - ARCH.wall + 0.005, ARCH.round - ARCH.wall + 0.005, 0.015, 4),
    ARCH.depth - 0.03,
    0,
  ).translate(0, 0, ARCH.z),
  ...[-1, 1].flatMap((side) =>
    [0.62, 0.38].map((y) => new CylinderGeometry(0.075, 0.075, 0.02, 12).rotateZ(Math.PI / 2).translate(side * (ARCH.width / 2 + 0.005), y, ARCH.z + 0.02)),
  ),
)
/** Steel: the bench's three posts. */
const steel = join(...[-0.52, 0, 0.52].map((x) => post(0.04, BENCH.top - BENCH.thick, x, BENCH.z, 0, 10)))
/** The dark screen, and the light strip over it. */
const screen = panel(SCREEN.width, SCREEN.height, 0.02, 0.03, 0.008, 0, SCREEN.y, niche + 0.015)
const strip = panel(0.5, 0.025, 0.012, 0.02, 0, 0, SCREEN.y + SCREEN.height / 2 + 0.11, niche + 0.01)

export function OfficeScreenBench(props: GroupProps) {
  return (
    <group {...props}>
      <mesh geometry={cream} material={toy('cream')} castShadow receiveShadow />
      <mesh geometry={orange} material={toy('orange')} />
      <mesh geometry={steel} material={toy('steel')} castShadow />
      <mesh geometry={screen} material={glow('charcoal', 0.15)} />
      <mesh geometry={strip} material={glow('white', 0.8)} />
    </group>
  )
}
