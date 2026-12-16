import type { GroupProps } from '@react-three/fiber'
import { LatheGeometry, Vector2 } from 'three'
import { disc, extrudeLow, ringShape } from '../../../city/buildings/low'
import { roundedCylinder } from '../../../geometry'
import { glow, toy } from '../../materials'
import { merged, placed } from './parts'

// OF-LMP-01 · lamp: a cream dome of a shade, an orange rim under it round a
// warm glowing disc, an orange knob on its top, on a thin orange pole that
// stands on a round cream foot. As tall as the desk lamp it is to replace.
const HEIGHT = 0.562
const FOOT = { radius: 0.075, height: 0.03 } as const
const POLE = 0.012
const KNOB = { radius: 0.013, height: 0.02 } as const
const SHADE = { radius: 0.14, height: 0.125, lip: 0.008, rim: 0.112 } as const
const SIDES = 16

const shadeTop = HEIGHT - KNOB.height
const shadeFoot = shadeTop - SHADE.height - SHADE.lip

/** The dome: a short straight lip, then a quarter of an ellipse up to its crown. */
function shadeProfile() {
  const points = [new Vector2(SHADE.radius - 0.004, 0), new Vector2(SHADE.radius, 0.004), new Vector2(SHADE.radius, SHADE.lip)]
  for (let step = 1; step <= 4; step++) {
    const angle = (step / 4) * (Math.PI / 2)
    points.push(new Vector2(Math.cos(angle) * SHADE.radius, SHADE.lip + Math.sin(angle) * SHADE.height))
  }
  return points
}

/** A flat part (a disc or a ring) lying level, its top at `y`. */
const level = (geometry: ReturnType<typeof extrudeLow>, thickness: number, y: number) =>
  placed(geometry, { at: [0, y - thickness / 2, 0], turn: [-Math.PI / 2, 0, 0] })

const cream = merged([
  roundedCylinder(FOOT.radius, FOOT.radius, FOOT.height, 0.01, SIDES),
  new LatheGeometry(shadeProfile(), SIDES).translate(0, shadeFoot, 0),
])
const orange = merged([
  // The pole, from the foot up into the shade
  roundedCylinder(POLE, POLE, shadeTop - FOOT.height - 0.02, 0.004, 8).translate(0, FOOT.height - 0.004, 0),
  // The knob on the crown
  roundedCylinder(KNOB.radius, KNOB.radius, KNOB.height + 0.004, 0.006, 8).translate(0, shadeTop - 0.004, 0),
  // The rim under the shade, round the light
  level(extrudeLow(ringShape(SHADE.radius - 0.002, SHADE.rim, SIDES), 0.024, 0), 0.024, shadeFoot + 0.008),
])
// The light under the shade, hanging a little below the rim so that it shows from the side
const light = level(extrudeLow(disc(SHADE.rim + 0.002, SIDES), 0.03, 0), 0.03, shadeFoot + 0.002)

export function Lamp(props: GroupProps) {
  return (
    <group {...props}>
      <mesh geometry={cream} material={toy('cream')} castShadow receiveShadow />
      <mesh geometry={orange} material={toy('orange')} castShadow />
      <mesh geometry={light} material={glow('noteYellow', 0.9)} />
    </group>
  )
}
