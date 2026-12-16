import type { GroupProps } from '@react-three/fiber'
import { Euler, Shape, Vector3, type BufferGeometry } from 'three'
import { disc, extrudeLow } from '../../../city/buildings/low'
import { roundedCylinder } from '../../../geometry'
import { glow, toy } from '../../materials'
import { merged, pad, placed } from '../d/parts'
import { ball, panel, rod } from '../f/parts'

// 오락기 (docs/reference/2026-12-06/02): a stand-up arcade cabinet in soft cream on a dark grey plinth with
// four small feet. From the side it is a box with a rounded back top, a hood over the screen holding an
// orange marquee, a screen face leaning back, recessed between two cream cheeks, and below it a fat front
// reaching forward whose sloping top carries a dark control panel: an orange-knobbed joystick at the left,
// a yellow and a green button at the right. The screen is a dark grey CRT in a dark bezel, glowing faintly
// like the monitor wall's. On its back, a dark plate with four screws. Its proportions are the sheet's,
// sized so that it stands 1.55 m high, a little below a grown-up's eyes (1.6 to 1.7 m): the screen's middle
// at 1.02 m, the controls at 0.65 to 0.8 m.
const SIZE = { width: 0.92, depth: 1.0, top: 1.55 } as const
const BACK = -SIZE.depth / 2
const FRONT = SIZE.depth / 2
/** The plinth (inset from the cabinet) and its feet. */
const PLINTH = { width: 0.86, depth: 0.84, z: -0.03, top: 0.232, foot: 0.025 } as const
/** The front's sloping top (the control panel's deck): its front edge's height and how steeply it rises to the back. */
const DECK = { frontY: 0.59, slope: 0.393, z: 0.29, depth: 0.34 } as const
/** The screen face, recessed between the cheeks: its foot and top (z, y), the cheeks' width and how far forward of the face they stand. */
const FACE = { foot: [0.1, 0.746], top: [-0.026, 1.3], cheek: 0.1, proud: 0.064 } as const
/** The hood over the screen: the front of its marquee and its underside. */
const HOOD = { front: 0.087, under: 1.32 } as const
const MARQUEE = { width: 0.77, height: 0.17, y: 1.42 } as const
/** On the deck, across: the joystick and the two buttons. */
const CONTROLS = { stick: -0.19, yellow: 0.09, green: 0.28, button: 0.055 } as const

const deckY = (z: number) => DECK.frontY + (FRONT - z) * DECK.slope

/**
 * An outline through `points` (x, y, and the radius its corner there is rounded by), each rounded corner
 * cut in `steps` straight pieces along a curve from the edge before it to the edge after.
 */
function cornered(points: readonly (readonly [number, number, number])[], steps = 3): Shape {
  const at: [number, number][] = []
  points.forEach(([x, y, r], index) => {
    if (r <= 0) return void at.push([x, y])
    const [px, py] = points[(index + points.length - 1) % points.length]
    const [nx, ny] = points[(index + 1) % points.length]
    const [before, after] = [Math.hypot(px - x, py - y), Math.hypot(nx - x, ny - y)]
    const [rb, ra] = [Math.min(r, before / 2) / before, Math.min(r, after / 2) / after]
    const [fx, fy, tx, ty] = [x + (px - x) * rb, y + (py - y) * rb, x + (nx - x) * ra, y + (ny - y) * ra]
    for (let step = 0; step <= steps; step++) {
      const t = step / steps
      at.push([(1 - t) * (1 - t) * fx + 2 * (1 - t) * t * x + t * t * tx, (1 - t) * (1 - t) * fy + 2 * (1 - t) * t * y + t * t * ty])
    }
  })
  const shape = new Shape()
  at.forEach(([x, y], index) => (index === 0 ? shape.moveTo(x, y) : shape.lineTo(x, y)))
  return shape
}

/** An outline drawn on the side (its x forward along z, y up), extruded `width` across at `x`. */
const across = (outline: Shape, width: number, bevel: number, x = 0): BufferGeometry =>
  extrudeLow(outline, width, bevel).rotateY(-Math.PI / 2).translate(x, 0, 0)

/** The cabinet's side, its screen face recessed. */
const side = cornered([
  [BACK, PLINTH.top - 0.008, 0.02],
  [FRONT, PLINTH.top - 0.008, 0.07],
  [FRONT, DECK.frontY, 0.06],
  [FACE.foot[0], FACE.foot[1], 0.02],
  [FACE.top[0], FACE.top[1], 0.015],
  [HOOD.front, HOOD.under, 0.015],
  [HOOD.front, SIZE.top, 0.05],
  [BACK, SIZE.top, 0.12],
])
/** A cheek: the sliver between the recessed face and the cheeks' edge, from inside the deck up into the hood. */
const cheek = cornered([
  [FACE.foot[0] - 0.04, FACE.foot[1] - 0.05, 0],
  [FACE.foot[0] + FACE.proud + 0.012, FACE.foot[1] - 0.05, 0],
  [FACE.top[0] + FACE.proud - 0.002, FACE.top[1] + 0.012, 0],
  [FACE.top[0] - 0.04, FACE.top[1] + 0.012, 0],
])

// The screen face: its middle, how far it leans back, and which way it looks
const faceMiddle = new Vector3(0, (FACE.foot[1] + FACE.top[1]) / 2, (FACE.foot[0] + FACE.top[0]) / 2)
const faceLength = Math.hypot(FACE.top[0] - FACE.foot[0], FACE.top[1] - FACE.foot[1])
const faceLean = -Math.atan2(FACE.foot[0] - FACE.top[0], FACE.top[1] - FACE.foot[1])
const faceOut = new Vector3(0, 0, 1).applyEuler(new Euler(faceLean, 0, 0))
/** A part made facing the front (+z) round the origin, laid on the screen face `out` in front of it. */
const onFace = (geometry: BufferGeometry, out: number) =>
  placed(geometry, { at: faceMiddle.clone().addScaledVector(faceOut, out).toArray() as [number, number, number], turn: [faceLean, 0, 0] })

// The deck: tipped forward as the front's top slopes, its middle at DECK.z
const deckTilt = Math.atan(DECK.slope)
/** Where a point on the deck (`x` across, `up` off it, `z` forward of its middle) is. */
function onDeck(x: number, up: number, z: number): [number, number, number] {
  const point = new Vector3(x, up, z).applyEuler(new Euler(deckTilt, 0, 0))
  return [point.x, point.y + deckY(DECK.z), point.z + DECK.z]
}
const deckTurn = [deckTilt, 0, 0] as const
const stickFoot = onDeck(CONTROLS.stick, 0.012, 0.03)

const cream = merged([
  across(side, SIZE.width, 0.05),
  ...[-1, 1].map((sx) => across(cheek, FACE.cheek, 0.012, sx * (SIZE.width / 2 - FACE.cheek / 2))),
])

const darkGrey = merged([
  // The bezel filling the face between the cheeks
  onFace(panel(SIZE.width - FACE.cheek * 2, faceLength - 0.02, 0.03, 0.03, 0.01, 2), 0.0),
  // The control panel on the deck
  placed(pad(SIZE.width - 0.08, DECK.depth, 0.02, 0.03, 0.006, 0, 0, -0.006), { at: onDeck(0, 0, 0), turn: deckTurn }),
  // The joystick's round foot and its stick, standing upright
  placed(roundedCylinder(0.045, 0.05, 0.02, 0.006, 12), { at: onDeck(CONTROLS.stick, 0, 0.03), turn: deckTurn }),
  rod(0.012, 0.1, 8).translate(stickFoot[0], stickFoot[1] + 0.05, stickFoot[2]),
  // The plate on the back
  panel(0.4, 0.25, 0.02, 0.03, 0.006, 2).translate(0, 0.43, BACK - 0.004),
])

const orange = merged([
  // The marquee on the hood's front
  panel(MARQUEE.width, MARQUEE.height, 0.03, 0.035, 0.01, 2).translate(0, MARQUEE.y, HOOD.front + 0.006),
  // The joystick's knob
  ball(0.058, 10).translate(stickFoot[0], stickFoot[1] + 0.13, stickFoot[2]),
])

const button = roundedCylinder(CONTROLS.button, CONTROLS.button, 0.03, 0.01, 12)
const yellow = placed(button, { at: onDeck(CONTROLS.yellow, 0.008, -0.01), turn: deckTurn })
const green = placed(button, { at: onDeck(CONTROLS.green, 0.008, -0.01), turn: deckTurn })

const plinth = merged([
  pad(PLINTH.width, PLINTH.depth, PLINTH.top - PLINTH.foot, 0.05, 0.02, 0, PLINTH.z, PLINTH.foot),
  ...[-1, 1].flatMap((sx) => [-1, 1].map((sz) => roundedCylinder(0.035, 0.035, PLINTH.foot + 0.01, 0.006, 10).translate(sx * 0.34, 0, PLINTH.z + sz * 0.33))),
])

/** The four screws at the plate's corners. */
const screws = merged([-1, 1].flatMap((sx) => [-1, 1].map((sy) => extrudeLow(disc(0.014, 8), 0.008, 0).translate(sx * 0.165, 0.43 + sy * 0.09, BACK - 0.016))))

/** The CRT, bulging out of its bezel. */
const screen = onFace(panel(0.6, faceLength - 0.12, 0.05, 0.08, 0.025, 3), 0.018)

export function Arcade(props: GroupProps) {
  return (
    <group {...props}>
      <mesh geometry={cream} material={toy('putty')} castShadow receiveShadow />
      <mesh geometry={darkGrey} material={toy('graphite')} castShadow receiveShadow />
      <mesh geometry={plinth} material={toy('companyCharcoal')} castShadow receiveShadow />
      <mesh geometry={orange} material={toy('orange')} castShadow />
      <mesh geometry={yellow} material={toy('yellow')} />
      <mesh geometry={green} material={toy('noteLime')} />
      <mesh geometry={screws} material={toy('steel')} />
      <mesh geometry={screen} material={glow('charcoal', 0.3)} />
    </group>
  )
}
