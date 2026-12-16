import type { GroupProps } from '@react-three/fiber'
import { BoxGeometry } from 'three'
import { extrudeLow } from '../../../city/buildings/low'
import { glow, toy } from '../../materials'
import { frameRect, join, pad, panel, placed } from './parts'

// Laptop, open: a cream base on an orange underside, three rows of dark grey keys and an orange
// trackpad on it, two cream hinge blocks at its back, and a cream lid with a thick orange bezel round
// a dark grey screen, a little dark camera in the bezel's top, tipped a little back. As big as the
// laptop it replaces, and like it open toward +z.
const BASE = { width: 0.36, depth: 0.25, z: 0.005, foot: 0.012, height: 0.026 } as const
const LID = { width: 0.34, length: 0.235, depth: 0.018, bezel: 0.026, tilt: 0.3 } as const
const HINGE = { x: 0.118, z: BASE.z - BASE.depth / 2 + 0.018, y: BASE.foot + BASE.height } as const
const KEYS = { width: 0.3, back: -0.058, pitch: 0.03, depth: 0.024, gap: 0.008, height: 0.008 } as const
const top = BASE.foot + BASE.height

/** Each row of keys, back to front, as widths in key units. */
const ROWS: number[][] = [
  [1, 1, 1, 1, 1, 1, 1, 1],
  [1.4, 1, 1, 1, 1, 1, 1.4],
  [1.4, 1, 3, 1, 1.4],
]

// Every part made once, for every copy
const keys = join(
  ROWS.flatMap((row, r) => {
    const unit = (KEYS.width - KEYS.gap * (row.length - 1)) / row.reduce((a, b) => a + b, 0)
    let x = -KEYS.width / 2
    return row.map((units) => {
      const width = units * unit
      const key = new BoxGeometry(width, KEYS.height, KEYS.depth).translate(x + width / 2, top + KEYS.height / 2, KEYS.back + r * KEYS.pitch)
      x += width + KEYS.gap
      return key
    })
  }),
)

/** The lid's parts are made standing up from its hinge line, then tipped back about it. */
const lid = (part: ReturnType<typeof panel>, z: number) => placed(part.translate(0, LID.length / 2, z), [0, top + 0.006, HINGE.z], [-LID.tilt, 0, 0])

const orange = join([
  // The base's underside
  pad(BASE.width, BASE.depth, BASE.foot + 0.004, 0.03, 0, 0, 2).translate(0, 0, BASE.z),
  // The trackpad
  pad(0.12, 0.055, 0.004, 0.012, 0, top - 0.001, 2).translate(0, 0, 0.083),
  // The bezel round the screen, on the lid's front
  lid(extrudeLow(frameRect(LID.width - 0.012, LID.length - 0.012, 0.03, LID.bezel, 2), 0.01, 0.003), LID.depth / 2),
])

const cream = join([
  // The base's body
  pad(BASE.width, BASE.depth, BASE.height, 0.03, 0.008, BASE.foot, 2).translate(0, 0, BASE.z),
  // The hinge blocks
  ...[-1, 1].map((side) => pad(0.045, 0.03, 0.03, 0.008, 0, top - 0.004, 1).translate(side * HINGE.x, 0, HINGE.z + 0.012)),
  // The lid's back
  lid(panel(LID.width, LID.length, LID.depth, 0.035, 0.006, 2), 0),
])

/** The camera in the bezel's top, moved up the lid before it is tipped. */
const camera = placed(
  new BoxGeometry(0.022, 0.007, 0.006).translate(0, LID.length - 0.006 - LID.bezel / 2, LID.depth / 2 + 0.006),
  [0, top + 0.006, HINGE.z],
  [-LID.tilt, 0, 0],
)
const dark = join([keys, camera])
const screen = lid(panel(LID.width - 0.012 - LID.bezel * 2 + 0.006, LID.length - 0.012 - LID.bezel * 2 + 0.006, 0.006, 0.012, 0, 1), LID.depth / 2 + 0.001)

export function Laptop(props: GroupProps) {
  return (
    <group {...props}>
      <mesh geometry={cream} material={toy('cream')} castShadow receiveShadow />
      <mesh geometry={orange} material={toy('orange')} castShadow />
      <mesh geometry={dark} material={toy('graphite')} />
      <mesh geometry={screen} material={glow('gunmetal', 0.25)} />
    </group>
  )
}
