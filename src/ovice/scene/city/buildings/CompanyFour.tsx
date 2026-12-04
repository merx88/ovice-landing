import type { GroupProps } from '@react-three/fiber'
import { Shape } from 'three'
import { glow, toy } from '../../retro/materials'
import { CompanyOffice, companyParts } from './CompanyThree'
import { blockLow, boxes, disc, extrudeLow } from './low'

// The construction company's office of four storeys, after its four-view
// sheet: the three-storey office (`CompanyThree`) a storey taller, its back
// door in the middle between two vent boxes, and a charcoal box with two
// yellow lights on the plinth at its front right corner.
// Origin at the middle of the footprint on the ground, the front facing +z.

const PLINTH = 0.06

const PARTS = companyParts({
  storeys: 4,
  vents: [PLINTH + 0.6, PLINTH + 1.36],
  hazards: [-0.62, 0.52],
  backDoor: 0.15,
  backVents: [-0.62, 0.85],
  backGround: [
    [-0.45, 0.02],
    [0.28, 0.66],
  ],
  backUpper: [-0.45, 0.95],
})

// The box at the front right corner: charcoal, two yellow lights over two slats
const BOX = { x: 0.98, z: 0.72, width: 0.26, depth: 0.2, height: 0.3 } as const
const outline = new Shape()
  .moveTo(-BOX.width / 2 + 0.04, -BOX.depth / 2)
  .lineTo(BOX.width / 2 - 0.04, -BOX.depth / 2)
  .lineTo(BOX.width / 2, -BOX.depth / 2 + 0.04)
  .lineTo(BOX.width / 2, BOX.depth / 2 - 0.04)
  .lineTo(BOX.width / 2 - 0.04, BOX.depth / 2)
  .lineTo(-BOX.width / 2 + 0.04, BOX.depth / 2)
  .lineTo(-BOX.width / 2, BOX.depth / 2 - 0.04)
  .lineTo(-BOX.width / 2, -BOX.depth / 2 + 0.04)
const box = blockLow(outline, PLINTH, BOX.height, 0.02).translate(BOX.x, 0, BOX.z)
const boxFront = BOX.z + BOX.depth / 2
const lights = extrudeLow(disc(0.035, 8), 0.03, 0.008)
const lightsAt = [-0.05, 0.05].map((dx) => [BOX.x + dx, PLINTH + 0.22, boxFront + 0.005] as [number, number, number])
const slats = boxes([0.1, 0.06].map((dy) => [0.16, 0.025, 0.02, BOX.x, PLINTH + dy, boxFront + 0.005] as const))

/** The construction company's office of four storeys: the three-storey office a storey taller, with a signal box at its front right. */
export function CompanyFour(props: GroupProps) {
  return (
    <CompanyOffice parts={PARTS} {...props}>
      <mesh geometry={box} material={toy('companyCharcoal')} castShadow />
      {lightsAt.map((at, k) => (
        <mesh key={k} geometry={lights} material={glow('noteYellow', 0.7)} position={at} />
      ))}
      <mesh geometry={slats} material={toy('companyAsphalt')} />
    </CompanyOffice>
  )
}
