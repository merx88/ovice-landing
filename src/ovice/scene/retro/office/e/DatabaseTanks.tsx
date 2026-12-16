import type { GroupProps } from '@react-three/fiber'
import { CylinderGeometry, Vector3 } from 'three'
import { tubeThrough } from '../../../geometry'
import { toy } from '../../materials'
import { merged, pill, puck, rodZ, roundBox } from './parts'

// Database tanks (data room): three stacks of cream drums on a low cream plinth with rounded corners, a
// tall one in the middle and back, a short one either side, each capped in orange, with a slate band
// between the drums and a small orange pill on each drum's front. An orange pipe runs from the foot of
// one short stack forward, along the front of the plinth and back up to the other, through a dark box
// in the middle carrying a cream database sign (three stacked discs).
const PLINTH = { width: 1.64, depth: 1.1, height: 0.11 } as const
const GAP = 0.03

interface Tank {
  x: number
  z: number
  radius: number
  drum: number
  cap: number
  sides: number
  /** The drums, from the bottom, that carry a pill. */
  pills: readonly number[]
  pillSize: readonly [number, number]
}
const BIG: Tank = { x: 0, z: -0.2, radius: 0.35, drum: 0.24, cap: 0.17, sides: 24, pills: [0, 1, 2], pillSize: [0.14, 0.05] }
const small = (x: number): Tank => ({ x, z: -0.02, radius: 0.21, drum: 0.14, cap: 0.12, sides: 14, pills: [1, 2], pillSize: [0.09, 0.04] })
const TANKS: readonly Tank[] = [BIG, small(-0.56), small(0.56)]
const DRUMS = 3

const drumBase = (tank: Tank, index: number) => PLINTH.height + index * (tank.drum + GAP)
const capBase = (tank: Tank) => drumBase(tank, DRUMS) - GAP

/** The pipe: out of each short stack's front low down, down and forward, and along the plinth's front. */
const PIPE = { radius: 0.03, y: 0.17, front: 0.41, stubX: 0.52, stubY: 0.27 } as const
const stubZ = (tank: Tank) => tank.z + Math.sqrt(tank.radius ** 2 - (PIPE.stubX - Math.abs(tank.x)) ** 2)
const BOX = { width: 0.27, height: 0.18, depth: 0.12, y: 0.2 } as const

// Every part made once, for every copy
const plinth = roundBox(PLINTH.width, PLINTH.depth, PLINTH.height, 0.16, 0.03)
  .rotateX(-Math.PI / 2)
  .translate(0, PLINTH.height / 2, 0)
/** Every stack's drums, cream. */
const drums = merged(
  TANKS.flatMap((tank) =>
    Array.from({ length: DRUMS }, (_, index) => puck(tank.radius, tank.drum, drumBase(tank, index), 0.02, tank.sides).translate(tank.x, 0, tank.z)),
  ),
)
/** The slate core showing in the gaps between the drums. */
const cores = merged(
  TANKS.map((tank) => {
    const height = capBase(tank) - PLINTH.height
    return new CylinderGeometry(tank.radius - 0.03, tank.radius - 0.03, height, tank.sides, 1, true).translate(tank.x, PLINTH.height + height / 2, tank.z)
  }),
)
/** The orange caps, a little wider than the drums, with the drums' pills and the pipe. */
const caps = TANKS.map((tank) => puck(tank.radius + 0.012, tank.cap, capBase(tank), 0.05, tank.sides).translate(tank.x, 0, tank.z))
/** A pill on the front of a drum, a little to its right, turned to lie on its curve. */
const pills = TANKS.flatMap((tank) =>
  tank.pills.map((index) => {
    const turn = Math.asin(0.4)
    const [w, h] = tank.pillSize
    return pill(w, h, 0.03)
      .rotateY(turn)
      .translate(tank.x + Math.sin(turn) * tank.radius, drumBase(tank, index) + tank.drum / 2, tank.z + Math.cos(turn) * tank.radius)
  }),
)
const pipe = tubeThrough(
  [-1, 1].flatMap((side) => {
    const tank = TANKS[side < 0 ? 1 : 2]
    const points = [
      new Vector3(side * PIPE.stubX, PIPE.stubY, stubZ(tank)),
      new Vector3(side * PIPE.stubX, PIPE.stubY - 0.02, PIPE.front - 0.09),
      new Vector3(side * (PIPE.stubX - 0.05), PIPE.y, PIPE.front),
      new Vector3(side * 0.25, PIPE.y, PIPE.front),
    ]
    return side < 0 ? points : points.reverse()
  }),
  PIPE.radius,
  { tubularSegments: 16, radialSegments: 8 },
)
const orange = merged([...caps, ...pills, pipe])
/** Where the pipe leaves each short stack: a dark collar. */
const collars = merged(
  [-1, 1].map((side) => {
    const tank = TANKS[side < 0 ? 1 : 2]
    return rodZ(0.045, 0.05, 10).translate(side * PIPE.stubX, PIPE.stubY, stubZ(tank) + 0.01)
  }),
)
const box = roundBox(BOX.width, BOX.height, BOX.depth, 0.04, 0.02).translate(0, BOX.y, PIPE.front)
/** The database sign on the box: three flat discs stacked, seen from the side. */
const sign = merged([-0.042, 0, 0.042].map((y) => pill(0.09, 0.032, 0.012).translate(0, BOX.y + y, PIPE.front + BOX.depth / 2 + 0.002)))

export function OfficeDatabaseTanks(props: GroupProps) {
  return (
    <group {...props}>
      <mesh geometry={plinth} material={toy('creamShade')} castShadow receiveShadow />
      <mesh geometry={drums} material={toy('cream')} castShadow receiveShadow />
      <mesh geometry={cores} material={toy('gunmetal')} />
      <mesh geometry={orange} material={toy('tangerine')} castShadow />
      <mesh geometry={collars} material={toy('gunmetal')} />
      <mesh geometry={box} material={toy('gunmetal')} castShadow />
      <mesh geometry={sign} material={toy('cream')} />
    </group>
  )
}
