import type { GroupProps } from '@react-three/fiber'
import { Path } from 'three'
import { blockLow } from '../../../city/buildings/low'
import { toy } from '../../materials'
import { pad, rounded } from './parts'

// OF-RUG-01 · rug: a thick cream rug shaped like a running track (straight
// sides, round ends), with an orange band set in a little from its edge all
// the way round. Drawn at the size the floors' rugs most often are
// (3.8 × 2.3 m); the floors give each rug its own width and depth, which this
// one does not take yet.
const SIZE = { width: 3.8, depth: 2.3, height: 0.05 } as const
const BAND = { inset: 0.24, width: 0.19, proud: 0.006 } as const
const STEPS = 6

/** An outline `inset` in from the rug's edge, as round at its ends. */
const inside = (inset: number) => rounded(SIZE.width - inset * 2, SIZE.depth - inset * 2, SIZE.depth / 2 - inset - 0.002, STEPS)

/** The band: the outline `inset` in, less the one a band's width further in. */
function bandOutline() {
  const shape = inside(BAND.inset)
  shape.holes.push(new Path(inside(BAND.inset + BAND.width).getPoints().reverse()))
  return shape
}

const body = pad(SIZE.width, SIZE.depth, SIZE.height, SIZE.depth / 2 - 0.002, 0.02, 0, 0, 0, STEPS)
// Sunk into the body but for a hair above it
const band = blockLow(bandOutline(), SIZE.height - 0.02, 0.02 + BAND.proud, 0)

export function Rug(props: GroupProps) {
  return (
    <group {...props}>
      <mesh geometry={body} material={toy('cream')} receiveShadow />
      <mesh geometry={band} material={toy('orange')} receiveShadow />
    </group>
  )
}
