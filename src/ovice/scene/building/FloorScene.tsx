import { retroThing } from './RetroItems'
import type { FloorPlan } from './plan'

/** What a plan puts onto its floor: what stands on it, each as its office model draws it. */
export function FloorContent({ plan }: { plan: FloorPlan }) {
  return (
    <>
      {plan.items.map((item, index) => {
        const thing = retroThing(item, plan.items)
        return thing ? <group key={index}>{thing}</group> : null
      })}
    </>
  )
}
