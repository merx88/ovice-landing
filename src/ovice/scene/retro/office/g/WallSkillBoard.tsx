import type { GroupProps } from '@react-three/fiber'
import { Path, Shape, Vector2, type BufferGeometry } from 'three'
import { disc, extrudeLow, ringShape, roundTop } from '../../../city/buildings/low'
import { toy } from '../../materials'
import { bar, frameRect, join, panel, roundRect } from '../f/parts'

// 벽걸이 스킬 게시판 (docs/reference/2026-12-06/03): a thick cream frame with rounded corners round a
// blue-grey board, hung on the wall by two dark tabs standing up from its back; on the board six cream
// tiles, three across and two high, each with a skill drawn on it (an orange gear, a lime wrench and
// screwdriver, a yellow hard hat, yellow bars, blue-grey people, an orange target). Its back is flat, for
// the wall. As wide as a room's skill board (1.9 m, `BOARD.wide`), as high as one (1.2 m), the drawing's
// proportions; it is made to any width (`width`), its frame's corners and rim kept, so that a room can
// hang one as wide as its board. Drawn with its foot's middle on the origin and its back on z = 0, the
// wall: everything stands out to the front (+z).
const WIDTH = 1.9
const FRAME = { height: 1.2, depth: 0.17, round: 0.14, rim: 0.075, bevel: 0.03 } as const
/** The board's face: set back into the frame. */
const BOARD_Z = FRAME.depth - 0.025
const TILE = { depth: 0.035, round: 0.06, margin: 0.09, rowMargin: 0.075, gap: 0.1, rowGap: 0.08 } as const
const ICON = { depth: 0.016, size: 0.45 } as const
const TAB = { width: 0.16, height: 0.3, above: 0.105, depth: 0.024, hole: 0.022, in: 0.36 } as const

/**
 * The blue-grey board inside the frame, at a board `width` wide: its middle, size, and where its face is (in front of
 * the wall), where the room's skills can be written over it on a board shown without its tiles (`tiles={false}`): at
 * 1.9 m wide, 1.75 × 1.05 m, its middle 0.6 m up, its face 0.145 m out from the wall.
 */
export function wallSkillBoardFace(width = WIDTH): { x: number; y: number; width: number; height: number; z: number } {
  return { x: 0, y: FRAME.height / 2, width: width - FRAME.rim * 2, height: FRAME.height - FRAME.rim * 2, z: BOARD_Z }
}

/** The six tiles' faces, at a board `width` wide: their middles, top row first, left to right, their size, and where their faces are. */
function wallSkillBoardTiles(width = WIDTH): { at: [number, number][]; width: number; height: number; z: number } {
  const face = wallSkillBoardFace(width)
  const tileWidth = (face.width - TILE.margin * 2 - TILE.gap * 2) / 3
  const tileHeight = (face.height - TILE.rowMargin * 2 - TILE.rowGap) / 2
  const xs = [-1, 0, 1].map((column) => column * (tileWidth + TILE.gap))
  const ys = [1, -1].map((row) => face.y + (row * (tileHeight + TILE.rowGap)) / 2)
  return { at: ys.flatMap((y) => xs.map((x) => [x, y] as [number, number])), width: tileWidth, height: tileHeight, z: BOARD_Z + TILE.depth }
}

/** A flat outline `shape`, `ICON.depth` thick, scaled by `size` and set on a tile's face at (`x`, `y`). */
const flat = (shape: Shape, x: number, y: number, z: number, size: number) =>
  extrudeLow(shape, ICON.depth, 0).scale(size, size, 1).translate(x, y, z + ICON.depth / 2)

/** A round hole of `radius` round (`x`, `y`), in `steps` pieces, to cut out of a shape. */
const hole = (radius: number, x: number, y: number, steps: number) =>
  new Path(
    Array.from({ length: steps }, (_, step) => {
      const angle = (-step / steps) * Math.PI * 2
      return new Vector2(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius)
    }),
  )

/** A gear: eight teeth round a hole. */
function gearShape(): Shape {
  const shape = new Shape()
  const [outer, root, teeth] = [0.12, 0.092, 8]
  for (let tooth = 0; tooth < teeth; tooth++) {
    const middle = (tooth / teeth) * Math.PI * 2
    const points = [
      [root, middle - 0.27],
      [outer, middle - 0.17],
      [outer, middle + 0.17],
      [root, middle + 0.27],
    ] as const
    points.forEach(([radius, angle], index) => {
      const [px, py] = [Math.cos(angle) * radius, Math.sin(angle) * radius]
      if (tooth === 0 && index === 0) shape.moveTo(px, py)
      else shape.lineTo(px, py)
    })
  }
  shape.holes.push(hole(0.045, 0, 0, 12))
  return shape
}
/** A half disc of `radius`, its flat side down on the origin: a hard hat's dome. */
function domeShape(radius: number, steps = 8): Shape {
  const shape = new Shape()
  shape.moveTo(radius, 0)
  for (let step = 1; step <= steps; step++) {
    const angle = (step / steps) * Math.PI
    shape.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius)
  }
  return shape
}

const GEAR = gearShape()

/** The skills drawn on the tiles, in their colours: each as (tile middle, its face, how large) to geometries. */
type Icon = (x: number, y: number, z: number, size: number) => BufferGeometry[]
const gear: Icon = (x, y, z, size) => [flat(GEAR, x, y, z, size)]
const target: Icon = (x, y, z, size) => [
  flat(ringShape(0.12, 0.094, 16), x, y, z, size),
  flat(ringShape(0.07, 0.044, 16), x, y, z, size),
  flat(disc(0.02, 8), x, y, z, size),
]
const tools: Icon = (x, y, z, size) => {
  const s = (v: number) => v * size
  const face = z + ICON.depth / 2
  return [
    // The wrench, bottom right to top left, its open ring at the top
    bar(x + s(0.1), y - s(0.1), x - s(0.07), y + s(0.07), s(0.036), ICON.depth, face),
    flat(ringShape(0.048, 0.022, 8), x - s(0.09), y + s(0.09), z, size),
    // The screwdriver, its thick handle at the bottom left, its blade up to the top right
    bar(x - s(0.12), y - s(0.12), x - s(0.04), y - s(0.04), s(0.06), ICON.depth, face),
    bar(x - s(0.04), y - s(0.04), x + s(0.12), y + s(0.12), s(0.026), ICON.depth, face),
  ]
}
const hardHat: Icon = (x, y, z, size) => [
  flat(domeShape(0.105), x, y - 0.035 * size, z, size),
  flat(roundRect(0.29, 0.04, 0.02, 2), x, y - 0.05 * size, z, size),
]
const barChart: Icon = (x, y, z, size) =>
  [
    [-0.09, 0.08],
    [0, 0.14],
    [0.09, 0.2],
  ].map(([bx, height]) => flat(roundRect(0.06, height, 0.012, 2), x + bx * size, y + (-0.1 + height / 2) * size, z, size))
const people: Icon = (x, y, z, size) => [
  // The one in the middle, larger, and one either side of them
  flat(disc(0.042, 12), x, y + 0.04 * size, z, size),
  flat(roundTop(0.17, 0.09, 0.07, 3), x, y - 0.1 * size, z + 0.002, size),
  ...[-1, 1].flatMap((side) => [
    flat(disc(0.032, 10), x + side * 0.105 * size, y + 0.02 * size, z, size),
    flat(roundTop(0.13, 0.075, 0.055, 3), x + side * 0.105 * size, y - 0.1 * size, z, size),
  ]),
]

/** The board's parts in their colours, at a board `width` wide, with its tiles or without. */
interface Parts {
  cream: BufferGeometry
  /** The frame and the tiles, one geometry: both cream. */
  creamTiled: BufferGeometry
  board: BufferGeometry
  dark: BufferGeometry
  orange: BufferGeometry
  lime: BufferGeometry
  yellow: BufferGeometry
  blue: BufferGeometry
}

function partsOf(width: number): Parts {
  const face = wallSkillBoardFace(width)
  const tileFaces = wallSkillBoardTiles(width)
  const [t1, t2, t3, t4, t5, t6] = tileFaces.at
  // Each skill as large as its tile lets it be, never larger than drawn
  const size = Math.min(1, tileFaces.width / ICON.size, tileFaces.height / 0.4)
  const z = tileFaces.z
  const tabX = width / 2 - TAB.in
  // A tab: a dark plate, its top round, a hole near its top
  const tabShape = roundTop(TAB.width, TAB.height, TAB.width / 2, 4)
  tabShape.holes.push(hole(TAB.hole, 0, TAB.height - TAB.width / 2, 8))
  const tab = extrudeLow(tabShape, TAB.depth, 0.006)
  // The frame, round the board, and the tiles on the board
  const frame = extrudeLow(frameRect(width, FRAME.height, FRAME.round, FRAME.rim, 4), FRAME.depth, FRAME.bevel).translate(0, face.y, FRAME.depth / 2)
  const tiles = join(
    tileFaces.at.map(([x, y]) =>
      panel(tileFaces.width, tileFaces.height, TILE.depth, TILE.round, 0.014, 3).translate(x, y, BOARD_Z + TILE.depth / 2),
    ),
  )
  return {
    cream: frame,
    creamTiled: join([frame, tiles]),
    // The board filling the frame up to its face
    board: panel(face.width + 0.01, face.height + 0.01, BOARD_Z, FRAME.round - FRAME.rim, 0, 4).translate(0, face.y, BOARD_Z / 2),
    // The two tabs it hangs by, up from its back
    // Two millimetres off the wall: their backs never in one plane with the board's and the frame's
    dark: join([-1, 1].map((side) => tab.clone().translate(side * tabX, FRAME.height + TAB.above - TAB.height, TAB.depth / 2 + 0.002))),
    orange: join([...gear(t1[0], t1[1], z, size), ...target(t6[0], t6[1], z, size)]),
    lime: join(tools(t2[0], t2[1], z, size)),
    yellow: join([...hardHat(t3[0], t3[1], z, size), ...barChart(t4[0], t4[1], z, size)]),
    blue: join(people(t5[0], t5[1], z, size)),
  }
}

/** Every width a board has been made to, each made once, for every copy at that width. */
const MADE = new Map<number, Parts>([[WIDTH, partsOf(WIDTH)]])
function partsAt(width: number): Parts {
  const key = Math.round(width * 1000) / 1000
  let parts = MADE.get(key)
  if (!parts) {
    parts = partsOf(key)
    MADE.set(key, parts)
  }
  return parts
}

/**
 * The wall skill board, `width` wide (1.9 m, the drawing's, by default), with its six skill tiles or, for a
 * board the room's skills are written on (`wallSkillBoardFace`), without them.
 */
export function WallSkillBoard({ width = WIDTH, tiles = true, ...props }: GroupProps & { width?: number; tiles?: boolean }) {
  const parts = partsAt(width)
  return (
    <group {...props}>
      <mesh geometry={tiles ? parts.creamTiled : parts.cream} material={toy('creamShade')} castShadow receiveShadow />
      <mesh geometry={parts.board} material={toy('companyBlue')} receiveShadow />
      <mesh geometry={parts.dark} material={toy('companyCharcoal')} castShadow />
      {tiles && (
        <>
          <mesh geometry={parts.orange} material={toy('orange')} />
          <mesh geometry={parts.lime} material={toy('companyLime')} />
          <mesh geometry={parts.yellow} material={toy('yellow')} />
          <mesh geometry={parts.blue} material={toy('slateGlass')} />
        </>
      )}
    </group>
  )
}
