import type { GroupProps } from '@react-three/fiber'
import { CylinderGeometry, Path } from 'three'
import { extrudeLow, roundTop } from '../../../city/buildings/low'
import { box, button, frame, merge, Pieces, post, roundRectOn, slab, type Part } from './kit'

// OF-CMP-01 · compactor: a wide cream base on four short steel feet, an orange
// slot across its front with a sheet of paper sliding out over an orange lip and
// a little cream panel with an orange button at its right. On it a cream housing
// with rounded shoulders and a window: inside, a stack of paper under an orange
// press plate on a steel screw, turned by an orange knob on top. A round orange
// vent on its right side.
const BASE = { width: 1.4, height: 0.46, depth: 0.56, foot: 0.08, z: -0.02 } as const
const BASE_TOP = BASE.foot + BASE.height
const BASE_FRONT = BASE.z + BASE.depth / 2
const HOUSING = { width: 1.0, height: 0.6, depth: 0.48, z: -0.06 } as const
const HOUSING_TOP = BASE_TOP + HOUSING.height
const WINDOW = { width: 0.76, height: 0.4, y: BASE_TOP + 0.3 } as const

// The feet and the base
const feet = merge([-0.52, 0.52].flatMap((x) => [-0.2, 0.16].map((z) => post(0.04, BASE.foot + 0.01, x, 0, z, 10))))
const base = slab(BASE.width, BASE.height, BASE.depth, 0.14, 0.03).translate(0, BASE.foot + BASE.height / 2, BASE.z)
// The slot, its dark mouth, the lip under it and the sheet sliding out
const SLOT = { x: -0.18, y: BASE.foot + 0.22 } as const
const slot = frame(0.66, 0.16, 0.03, 0.07, 0.035, 0.01).translate(SLOT.x, SLOT.y, BASE_FRONT)
// Its face a little proud of the base's front, behind the slot's: never in one plane with either
const mouth = box(0.6, 0.1, 0.01, SLOT.x, SLOT.y, BASE_FRONT - 0.002)
const lip = box(0.6, 0.03, 0.08, SLOT.x, SLOT.y - 0.1, BASE_FRONT + 0.03)
const sheet = box(0.5, 0.012, 0.2, 0, 0, 0).rotateX(0.12).translate(SLOT.x, SLOT.y - 0.02, BASE_FRONT + 0.07)
// The panel at the right, its button and a little bar under it
const panel = slab(0.17, 0.27, 0.04, 0.07, 0.012).translate(0.5, SLOT.y, BASE_FRONT)
const panelButton = button(0.035, 0.02, 0.5, SLOT.y + 0.05, BASE_FRONT + 0.025, 12)
const panelBar = box(0.07, 0.018, 0.01, 0.5, SLOT.y - 0.06, BASE_FRONT + 0.022)

// The housing, its window cut through it, a grey wall behind the window
const housingShape = roundTop(HOUSING.width, HOUSING.height, 0.22, 4)
housingShape.holes.push(roundRectOn(new Path(), WINDOW.width, WINDOW.height, 0.06, 0, WINDOW.y - BASE_TOP))
const housing = extrudeLow(housingShape, HOUSING.depth, 0.03).translate(0, BASE_TOP, HOUSING.z)
const inside = box(WINDOW.width + 0.02, WINDOW.height + 0.02, 0.02, 0, WINDOW.y, HOUSING.z - 0.14)
// The press: a base plate, the paper on it, the press plate over it, the screw up to the knob
const PRESS_Z = HOUSING.z + 0.02
const plate = box(0.6, 0.03, 0.26, 0, BASE_TOP + 0.115, PRESS_Z)
const papers = box(0.5, 0.15, 0.22, 0, BASE_TOP + 0.205, PRESS_Z)
const press = box(0.56, 0.04, 0.26, 0, BASE_TOP + 0.33, PRESS_Z)
// The screw's top inside the post on the housing, not in one plane with the housing's top
const screw = merge([post(0.025, HOUSING_TOP - BASE_TOP - 0.32, 0, BASE_TOP + 0.33, PRESS_Z, 10), post(0.03, 0.06, 0, HOUSING_TOP, HOUSING.z, 10)])
const knob = new CylinderGeometry(0.1, 0.1, 0.06, 16).translate(0, HOUSING_TOP + 0.09, HOUSING.z)

// The vent on the right side: an orange disc ridged across
const SIDE = HOUSING.width / 2
const vent = button(0.13, 0.02, 0, 0, 0, 16).rotateY(Math.PI / 2).translate(SIDE + 0.005, BASE_TOP + 0.3, HOUSING.z)
const ridges = merge([-0.06, -0.02, 0.02, 0.06].map((dy) => box(0.008, 0.014, 0.19 - Math.abs(dy) * 1.2, SIDE + 0.018, BASE_TOP + 0.3 + dy, HOUSING.z)))

const PARTS: Part[] = [
  { geometry: merge([base, housing, panel]), color: 'cream' },
  { geometry: merge([feet, screw, inside]), color: 'steel' },
  { geometry: merge([slot, lip, panelButton, panelBar, plate, press, knob, vent]), color: 'orange' },
  { geometry: merge([sheet, papers]), color: 'white' },
  { geometry: mouth, color: 'charcoal' },
  { geometry: ridges, color: 'burntOrange' },
]

export function Compactor(props: GroupProps) {
  return <Pieces parts={PARTS} {...props} />
}
