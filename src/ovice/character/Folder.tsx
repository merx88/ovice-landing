import { forwardRef } from 'react'
import type { Group } from 'three'
import { extrudeRounded, roundedRectShape } from '../scene/geometry'
import { glossy, matte } from '../scene/materials'
import { tokens } from '../theme/tokens'

/** Overall size of the folder (m); it is seen from its front, +z. */
const WIDTH = 0.43
const HEIGHT = 0.3
const DEPTH = 0.04
const COVER = { thickness: 0.016, corner: 0.024, edge: 0.004 } as const
/** The back cover carries a tab on the left that stands this much taller. */
const TAB = { width: WIDTH * 0.4, rise: 0.028, height: 0.09 } as const
/** The front cover stops this far below the back cover, showing the paper. */
const FRONT_DROP = 0.03
/** The sheet of paper shows this much above the front cover. */
const PAPER = { inset: 0.018, show: 0.016, thickness: 0.006, corner: 0.008 } as const

const backGeometry = extrudeRounded(roundedRectShape(WIDTH, HEIGHT, COVER.corner), COVER.thickness, COVER.edge)
const tabGeometry = extrudeRounded(roundedRectShape(TAB.width, TAB.height, COVER.corner), COVER.thickness, COVER.edge)
const frontGeometry = extrudeRounded(
  roundedRectShape(WIDTH, HEIGHT - FRONT_DROP, COVER.corner),
  COVER.thickness,
  COVER.edge,
)
const paperGeometry = extrudeRounded(
  roundedRectShape(WIDTH - PAPER.inset * 2, HEIGHT - PAPER.inset, PAPER.corner),
  PAPER.thickness,
  PAPER.thickness / 3,
)

/** The folder leans back a little, towards whoever looks at it from above. */
const TILT = -0.12

/**
 * The result file: an orange folder with a tab and a sheet of paper showing at
 * its top edge. Origin: its centre; the front faces +z, leaning back a little.
 * Move it by the position of the group its ref points at. It is only held: it
 * takes no clicks.
 */
export const Folder = forwardRef<Group>(function Folder(_props, ref) {
  const cover = glossy(tokens.orange)
  const coverZ = (DEPTH - COVER.thickness) / 2
  return (
    <group ref={ref} rotation={[TILT, 0, 0]}>
      <mesh geometry={backGeometry} material={cover} position={[0, 0, -coverZ]} castShadow />
      <mesh
        geometry={tabGeometry}
        material={cover}
        position={[(TAB.width - WIDTH) / 2, HEIGHT / 2 + TAB.rise - TAB.height / 2, -coverZ]}
        castShadow
      />
      <mesh
        geometry={paperGeometry}
        material={matte(tokens.white)}
        position={[0, PAPER.show - FRONT_DROP + PAPER.inset / 2, 0]}
      />
      <mesh geometry={frontGeometry} material={cover} position={[0, -FRONT_DROP / 2, coverZ]} castShadow />
    </group>
  )
})
