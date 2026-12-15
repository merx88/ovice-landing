// What every floor is shown with: the empty floor and its lift.
import type { GroupProps } from '@react-three/fiber'
import { useMemo, type ReactNode } from 'react'
import { LiftBody, LiftDoors } from './Lift'
import { Shell, type FloorTint } from './Shell'
import { LIFT_SPOT, type GlassRun, type Spot } from './shellSpec'
import { StaticMerge } from './StaticMerge'

/** Where a spot is and how it is turned, as what a group takes. */
const placed = ({ position, yaw }: Spot): GroupProps => ({ position: [...position], rotation: [0, yaw, 0] })

interface FloorBodyProps {
  tint: FloorTint
  /** The glass walls the floor has of its own. */
  glass?: readonly GlassRun[]
  /** How far the lift's doors stand open, 0 (shut, the default) to 1. */
  liftOpen?: number
  /** What stands on the floor. */
  children?: ReactNode
  /**
   * What the floor's still things are made from: they are merged again
   * (see `StaticMerge`) only when it, the tint or the glass changes. By
   * default `children` itself, compared by identity; a live storey gives
   * the plan it is made from, whose own changes (its lights, its shelves'
   * fill) touch only what is kept out of the merge.
   */
  mergeKey?: unknown
}

/**
 * A floor of the building without a view of it: the empty floor in its
 * colors, its lift, and whatever is put onto it. The floor and what stands
 * on it and the lift's body are drawn merged, a mesh for each material (see
 * `StaticMerge`); the lift's doors, which slide, are drawn as they are.
 */
export function FloorBody({ tint, glass, liftOpen, children, mergeKey }: FloorBodyProps) {
  const made = mergeKey ?? children
  const version = useMemo(() => [tint, glass, made], [tint, glass, made])
  return (
    <>
      <StaticMerge version={version}>
        <Shell tint={tint} glass={glass} />
        <LiftBody {...placed(LIFT_SPOT)} />
        {children}
      </StaticMerge>
      <LiftDoors {...placed(LIFT_SPOT)} open={liftOpen} />
    </>
  )
}
