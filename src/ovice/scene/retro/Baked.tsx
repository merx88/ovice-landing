// A piece of furniture made of many small meshes, drawn in a few: mounted as
// it was modelled only long enough to be baked (see `city/bake.ts`), every
// solid part into one geometry whose points carry their part's colour, and
// drawn from then on as that. For what a floor cannot merge with the rest of
// its still things because it changes while the floor is drawn (a shelf that
// fills): each state of it is baked once, under its `id`, and kept.
import type { GroupProps } from '@react-three/fiber'
import { useThree } from '@react-three/fiber'
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { DoubleSide, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, type Group } from 'three'
import { bake, type Baked as BakedParts } from '../city/bake'

/** Toy plastic whose colour is each point's own: the finish of `toy`, for every colour at once. */
const solid = new MeshPhysicalMaterial({ vertexColors: true, roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.35, sheen: 0.2, sheenRoughness: 0.6 })
const glow = new MeshBasicMaterial({ vertexColors: true })
const glass = new MeshStandardMaterial({ vertexColors: true, roughness: 0.15, transparent: true, opacity: 0.55, depthWrite: false, side: DoubleSide })

const baked = new Map<string, BakedParts>()

/**
 * `children` baked and drawn as a few meshes, placed by the group's own
 * props. `of` names what is baked: the same name is the same picture,
 * whoever draws it.
 */
export function Baked({ of: id, children, ...props }: GroupProps & { of: string; children: ReactNode }) {
  const [parts, setParts] = useState(() => baked.get(id) ?? null)
  const [shown, setShown] = useState(id)
  // Another state of it: what was baked for it, or its meshes until it is
  if (shown !== id) {
    setShown(id)
    setParts(baked.get(id) ?? null)
  }
  const source = useRef<Group>(null)
  const invalidate = useThree((three) => three.invalidate)
  useLayoutEffect(() => {
    if (parts !== null || !source.current) return
    const made = bake(source.current)
    baked.set(id, made)
    setParts(made)
    invalidate()
  }, [id, parts, invalidate])
  return (
    <group {...props}>
      {parts === null ? (
        <group ref={source}>{children}</group>
      ) : (
        <>
          {parts.solid && <mesh name="baked" geometry={parts.solid} material={solid} castShadow receiveShadow />}
          {parts.glow && <mesh name="baked" geometry={parts.glow} material={glow} />}
          {parts.glass && <mesh name="baked" geometry={parts.glass} material={glass} />}
          {parts.own.map((part, index) => (
            <mesh key={index} geometry={part.geometry} material={part.material} matrix={part.matrix} matrixAutoUpdate={false} castShadow receiveShadow />
          ))}
        </>
      )}
    </group>
  )
}
