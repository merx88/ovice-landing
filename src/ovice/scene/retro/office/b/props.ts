// The small things group b's shelves hold: books, a potted plant, a pale arch
// for a bookend, a box tied with a band. Each made where it stands, to be
// merged with the others of its colour.
import { BoxGeometry, CylinderGeometry, type BufferGeometry } from 'three'
import { doorFrame, extrudeLow, lumps } from '../../../city/buildings/low'

/** A book standing on `floor` at (x, z), `width` thick, `height` tall, `depth` deep, leaning by `tilt` (radians, + to the left) on its foot. */
export function book(width: number, height: number, depth: number, x: number, floor: number, z: number, tilt = 0): BufferGeometry {
  return new BoxGeometry(width, height, depth)
    .translate(tilt > 0 ? -width / 2 : tilt < 0 ? width / 2 : 0, height / 2, 0)
    .rotateZ(tilt)
    .translate(x + (tilt > 0 ? width / 2 : tilt < 0 ? -width / 2 : 0), floor, z)
}

/** A pot `radius` wide and `height` tall standing on `floor` at (x, z), a little narrower at its foot. */
export const pot = (radius: number, height: number, x: number, floor: number, z: number): BufferGeometry =>
  new CylinderGeometry(radius, radius * 0.8, height, 10).translate(x, floor + height / 2, z)

/** A pot's plant: three lumps of leaves, `size` across, over (x, top, z). The bright one and the dark ones apart. */
export function leaves(size: number, x: number, top: number, z: number): { light: BufferGeometry; dark: BufferGeometry } {
  const s = size / 2
  return {
    light: lumps([{ at: [x, top + s * 1.2, z], size: [s * 0.55, s * 1.1, s * 0.55] }]),
    dark: lumps([
      { at: [x - s * 0.5, top + s * 0.7, z], size: [s * 0.55, s * 0.8, s * 0.5] },
      { at: [x + s * 0.5, top + s * 0.75, z + s * 0.1], size: [s * 0.55, s * 0.85, s * 0.5] },
    ]),
  }
}

/** A thick pale arch standing on `floor` at (x, z): `width` across, `height` tall, `depth` deep. */
export const arch = (width: number, height: number, depth: number, x: number, floor: number, z: number): BufferGeometry =>
  extrudeLow(doorFrame(width, height, width / 2, width * 0.28, 4), depth, 0).translate(x, floor, z)

/** A box tied with a band across its middle, on `floor` at (x, z): its body and its band apart. */
export function tiedBox(width: number, height: number, depth: number, x: number, floor: number, z: number): { body: BufferGeometry; band: BufferGeometry } {
  return {
    body: new BoxGeometry(width, height, depth).translate(x, floor + height / 2, z),
    band: new BoxGeometry(width * 0.16, height + 0.008, depth + 0.008).translate(x, floor + height / 2, z),
  }
}
