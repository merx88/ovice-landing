import type { GroupProps } from '@react-three/fiber'
import { LatheGeometry, Vector2 } from 'three'
import { disc, extrudeLow, ringShape } from '../../../city/buildings/low'
import { roundedCylinder } from '../../../geometry'
import { toy } from '../../materials'
import { merged, placed } from './parts'

// OF-CUP-01 · cup: a cream mug, open at the top, with an orange dot on its
// front and a fat orange ring of a handle at its right, standing on a wide
// orange saucer. As large as the coffee cup it is to replace.
const SAUCER = { radius: 0.07, foot: 0.05, height: 0.014 } as const
const MUG = { radius: 0.047, height: 0.078, wall: 0.005, floor: 0.012 } as const
const SIDES = 12

/** The mug's wall, turned: up the outside, over the rim, down the inside to its floor. */
const mugProfile = [
  new Vector2(0, SAUCER.height),
  new Vector2(MUG.radius - 0.006, SAUCER.height),
  new Vector2(MUG.radius, SAUCER.height + 0.007),
  new Vector2(MUG.radius, SAUCER.height + MUG.height - 0.003),
  new Vector2(MUG.radius - MUG.wall / 2, SAUCER.height + MUG.height),
  new Vector2(MUG.radius - MUG.wall, SAUCER.height + MUG.height - 0.003),
  new Vector2(MUG.radius - MUG.wall, SAUCER.height + MUG.floor + 0.004),
  new Vector2(MUG.radius - MUG.wall - 0.004, SAUCER.height + MUG.floor),
  new Vector2(0, SAUCER.height + MUG.floor),
]
const mug = new LatheGeometry(mugProfile, SIDES)

const handleY = SAUCER.height + MUG.height * 0.52
const orange = merged([
  // The saucer, wider at the top than at its foot
  roundedCylinder(SAUCER.radius, SAUCER.foot, SAUCER.height, 0.006, 16),
  // The handle: a ring at the right, half sunk in the mug's side
  placed(extrudeLow(ringShape(0.026, 0.014, 12), 0.016, 0.004), { at: [MUG.radius + 0.008, handleY, 0] }),
  // The dot on the front
  placed(extrudeLow(disc(0.017, 12), 0.004, 0), { at: [0, handleY, MUG.radius - 0.0005] }),
])

export function Cup(props: GroupProps) {
  return (
    <group {...props}>
      <mesh geometry={mug} material={toy('cream')} castShadow receiveShadow />
      <mesh geometry={orange} material={toy('orange')} castShadow receiveShadow />
    </group>
  )
}
