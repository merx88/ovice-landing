import type { GroupProps } from '@react-three/fiber'
import { LatheGeometry, Quaternion, Vector2, Vector3, type BufferGeometry } from 'three'
import { disc, extrudeLow } from '../../../city/buildings/low'
import { roundedCylinder } from '../../../geometry'
import { glow, toy } from '../../materials'
import { ball, join, rod } from '../f/parts'
import { strut } from './strut'

// 바닥형 독서등 (docs/reference/2026-12-06/15): a round dark grey foot, a thin grey pole up to a grey
// hinge with a cream pin facing the front, a short grey arm up and out to the right, and on its end
// an orange dome of a shade with a knob on its crown, tipped to light down and forward, warm light
// inside its rim. As tall (1.5 m) as a reading lamp beside the armchair; the foot and the shade are
// drawn smaller against the pole than on the sheet, which draws a desk lamp's.
const FOOT = { radius: 0.2, height: 0.08 } as const
const POLE = { radius: 0.02, top: 1.32 } as const
const HINGE = { radius: 0.045, depth: 0.07, pin: 0.02 } as const
const ARM = { radius: 0.018, length: 0.3, rise: 30 * (Math.PI / 180) } as const
const SHADE = { radius: 0.17, height: 0.15, lip: 0.02, knob: 0.05 } as const
/** Which way the shade's crown points: up, back to the pole and a little behind, so that it lights down, out and forward. */
const CROWN = new Vector3(-0.55, 0.72, -0.42).normalize()

const armEnd: [number, number, number] = [Math.cos(ARM.rise) * ARM.length, POLE.top + Math.sin(ARM.rise) * ARM.length, 0]

/** The dome, its mouth on the origin: a short straight lip, then a quarter of an ellipse up to its crown. */
function domeProfile() {
  const points = [new Vector2(SHADE.radius - 0.006, 0), new Vector2(SHADE.radius, 0.006), new Vector2(SHADE.radius, SHADE.lip)]
  for (let step = 1; step <= 5; step++) {
    const angle = (step / 5) * (Math.PI / 2)
    points.push(new Vector2(Math.cos(angle) * SHADE.radius, SHADE.lip + Math.sin(angle) * SHADE.height))
  }
  return points
}

/** A part of the shade (made with its mouth on the origin, crown up +y), tipped and hung with its knob on the arm's end. */
const crownTop = SHADE.lip + SHADE.height + SHADE.knob * 0.6
const tip = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), CROWN)
const mouth = new Vector3(...armEnd).sub(CROWN.clone().multiplyScalar(crownTop))
const hung = (geometry: BufferGeometry) => geometry.applyQuaternion(tip).translate(mouth.x, mouth.y, mouth.z)

// Every part made once, for every copy
const orange = join([
  hung(new LatheGeometry(domeProfile(), 16)),
  hung(ball(SHADE.knob, 10).translate(0, SHADE.lip + SHADE.height + SHADE.knob * 0.2, 0)),
])
// The light inside the shade's mouth, a little up into it
const light = hung(extrudeLow(disc(SHADE.radius - 0.012, 16), 0.012, 0).rotateX(-Math.PI / 2).translate(0, 0.012, 0))

const grey = join([
  rod(POLE.radius, POLE.top - FOOT.height + 0.01, 8).translate(0, (POLE.top + FOOT.height) / 2, 0),
  // The hinge, its pin to the front
  rod(HINGE.radius, HINGE.depth, 12).rotateX(Math.PI / 2).translate(0, POLE.top, 0),
  strut([0, POLE.top, 0], armEnd, ARM.radius, 8),
])
const dark = roundedCylinder(FOOT.radius, FOOT.radius, FOOT.height, 0.025, 20)
const pin = rod(HINGE.pin, 0.01, 8).rotateX(Math.PI / 2).translate(0, POLE.top, HINGE.depth / 2 + 0.003)

export function FloorLamp(props: GroupProps) {
  return (
    <group {...props}>
      <mesh geometry={dark} material={toy('companyCharcoal')} castShadow receiveShadow />
      <mesh geometry={grey} material={toy('roofGray')} castShadow />
      <mesh geometry={pin} material={toy('cream')} />
      <mesh geometry={orange} material={toy('orange')} castShadow />
      <mesh geometry={light} material={glow('cream', 0.9)} />
    </group>
  )
}
