// A storey's still things in few draws. Every mesh is a draw call, and a
// floor is hundreds of small meshes (each leg, board, book and folder) in a
// few dozen materials. Once they are mounted, the meshes of one material are
// merged into one mesh, in place, and the meshes they were made of are hidden:
// what is drawn is the same, in a draw for each material. Materials that differ
// in their colour alone (the toy plastic of every colour) are drawn as one, each
// mesh's colour kept on its points.
import { useThree } from '@react-three/fiber'
import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { BufferAttribute, BufferGeometry, Float32BufferAttribute, Matrix4, Mesh, type Color, type Group, type Material, type Object3D } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

/**
 * The `userData` of what is to be drawn as it is, not merged, with all it
 * holds: what changes after it is mounted (a lamp that lights, a shelf that
 * fills, people who move).
 */
export const KEEP_UNMERGED = { keep: true } as const

/**
 * What a see-through material that writes no depth has in its `userData` when
 * its layers blend alike in whatever order they are drawn (glass of one tint):
 * the meshes of that one material are merged too, drawn in one go.
 */
export const LAYERS_ALIKE = { layersAlike: true } as const

/** Whether `material` is see-through glass whose meshes can be drawn in one go (`LAYERS_ALIKE`). */
function layersAlike(material: Material): boolean {
  return material.transparent && !material.depthWrite && material.userData.layersAlike === true
}

/** The meshes hidden by a merge, drawn in a merged mesh instead. */
const mergedAway = new WeakSet<object>()

/** Whether `object` is hidden by a merge, drawn in a merged mesh instead. */
export function isMergedAway(object: object): boolean {
  return mergedAway.has(object)
}

/**
 * What a merged mesh is hit as by the pointer: nothing. The meshes it was
 * made of are hit in its place, hidden as they are (three.js's raycaster, and
 * React Three Fiber's, look at hidden meshes too): a click on a merged storey
 * finds what it found before, as cheaply, each mesh tested within its own small bounds.
 */
function noRaycast() {}

/** React Three Fiber's own record of an object: the handlers it was given. */
interface Handled {
  __r3f?: { eventCount?: number; handlers?: Record<string, unknown> }
}

/** Whether `object` was given a pointer handler. */
function takesEvents(object: Object3D): boolean {
  const own = (object as Object3D & Handled).__r3f
  return (own?.eventCount ?? 0) > 0 || Object.keys(own?.handlers ?? {}).length > 0
}

/** Whether `material` has a texture of any kind (a map, a normal map...). */
function textured(material: Material): boolean {
  return Object.values(material).some((value) => (value as { isTexture?: boolean } | null)?.isTexture === true)
}

/**
 * What a material draws as, as one key: two materials of one key draw
 * alike, and one of them can stand for both. Its every setting, as three.js
 * writes it out, but for its name and identity. A material with a texture
 * or a shader of its own is only like itself.
 */
function materialKey(material: Material, known: Map<Material, string>): string {
  let key = known.get(material)
  if (key !== undefined) return key
  const own = Object.hasOwn(material, 'onBeforeCompile') || (material as { isShaderMaterial?: boolean }).isShaderMaterial === true
  if (own || textured(material)) key = `#${material.uuid}`
  else {
    const { uuid: _uuid, name: _name, metadata: _metadata, ...settings } = material.toJSON() as unknown as Record<string, unknown>
    key = JSON.stringify(settings)
  }
  known.set(material, key)
  return key
}

/** A lit, untextured material of the standard kind with no shader of its own: one that can be drawn in any colour by its points'. */
function tintable(material: Material): material is Material & { color: Color; vertexColors: boolean } {
  const standard = (material as { isMeshStandardMaterial?: boolean }).isMeshStandardMaterial === true
  return standard && !textured(material) && !Object.hasOwn(material, 'onBeforeCompile')
}

/** What a tintable material draws as but for its colour, as one key: two materials of one key differ in their colour alone. */
function tintKey(material: Material, known: Map<Material, string>): string {
  let key = known.get(material)
  if (key !== undefined) return key
  const json = material.toJSON() as unknown as Record<string, unknown>
  const { uuid: _uuid, name: _name, metadata: _metadata, color: _color, vertexColors: _vertexColors, ...settings } = json
  key = `tint:${JSON.stringify(settings)}`
  known.set(material, key)
  return key
}

/** Gives `piece` (made from `geometry`) a colour at every point: `material`'s, times the geometry's own where it is drawn with its own. */
function colourPoints(piece: BufferGeometry, geometry: BufferGeometry, material: Material & { color: Color; vertexColors: boolean }) {
  const count = piece.getAttribute('position').count
  const own = material.vertexColors ? geometry.getAttribute('color') : undefined
  const useOwn = own !== undefined && own.count === count && own.itemSize >= 3
  const colours = new Float32Array(count * 3)
  for (let at = 0; at < count; at++) {
    colours[at * 3] = material.color.r * (useOwn ? own.getX(at) : 1)
    colours[at * 3 + 1] = material.color.g * (useOwn ? own.getY(at) : 1)
    colours[at * 3 + 2] = material.color.b * (useOwn ? own.getZ(at) : 1)
  }
  piece.setAttribute('color', new Float32BufferAttribute(colours, 3))
}

/** The attributes a merged mesh is drawn with: where each point is and which way it faces, and where on a texture with one. */
function attributesFor(material: Material): string[] {
  return textured(material) ? ['position', 'normal', 'uv'] : ['position', 'normal']
}

/**
 * A copy of `geometry` with only the attributes `names`, every point in the
 * merge's space (`matrix`), with an index (one made for it if it had none),
 * so that it can be merged with any other; null if it cannot be merged.
 */
function placedCopy(geometry: BufferGeometry, names: readonly string[], matrix: Matrix4): BufferGeometry | null {
  const position = geometry.getAttribute('position')
  if (!position || Object.keys(geometry.morphAttributes).length > 0) return null
  const { start, count } = geometry.drawRange
  if (start !== 0 || (count !== Infinity && count < (geometry.index ?? position).count)) return null
  const copy = new BufferGeometry()
  for (const name of names) {
    // Interleaved, packed or of another length, it is left as it is.
    const attribute = geometry.getAttribute(name) as (BufferAttribute & { isInterleavedBufferAttribute?: true }) | undefined
    if (!attribute || attribute.isInterleavedBufferAttribute || attribute.normalized) return null
    if (!(attribute.array instanceof Float32Array) || attribute.count !== position.count) return null
    copy.setAttribute(name, new BufferAttribute(attribute.array.slice(), attribute.itemSize))
  }
  const index = new Uint32Array(geometry.index ? geometry.index.array : Array.from({ length: position.count }, (_, at) => at))
  // A mirrored placement turns every triangle over: they are turned back, so that their fronts stay their fronts.
  if (matrix.determinant() < 0) for (let at = 0; at + 2 < index.length; at += 3) [index[at + 1], index[at + 2]] = [index[at + 2], index[at + 1]]
  copy.setIndex(new BufferAttribute(index, 1))
  copy.applyMatrix4(matrix)
  return copy
}

/** The meshes of one look: one material (or one like it), cast and taking shadows alike, drawn in the same order. */
interface Batch {
  material: Material
  /** Whether its meshes are of materials alike but for their colour, each mesh's colour carried on its points. */
  tinted: boolean
  like: Mesh
  names: string[]
  pieces: BufferGeometry[]
  meshes: Mesh[]
}

/**
 * Merges what is under `root` that can be, a mesh for each look, into
 * `into`; hides the meshes merged. Left as they are: whatever is hidden, or
 * marked `KEEP_UNMERGED`, or takes the pointer, and all they hold; whatever
 * is see-through (it is drawn in the order of its distance) but glass whose
 * layers blend alike (`LAYERS_ALIKE`), painted by
 * its own heights (`userData.ownSpace` on its material), instanced,
 * skinned or drawn in several materials. Gives back what undoes it.
 */
function merge(root: Group, into: Group, shadows: boolean): () => void {
  root.updateWorldMatrix(true, true)
  const toRoot = root.matrixWorld.clone().invert()
  const keys = new Map<Material, string>()
  const tints = new Map<Material, string>()
  const batches = new Map<string, Batch>()
  const relative = new Matrix4()

  const visit = (object: Object3D) => {
    if (object === into || !object.visible || object.userData.keep === true || takesEvents(object)) return
    const mesh = object as Mesh
    const plain = mesh.isMesh && !(mesh as { isInstancedMesh?: boolean }).isInstancedMesh && !(mesh as { isSkinnedMesh?: boolean }).isSkinnedMesh
    const material = plain && !Array.isArray(mesh.material) ? mesh.material : null
    if (material && (!material.transparent || layersAlike(material)) && material.userData.ownSpace !== true && !Object.hasOwn(mesh, 'onBeforeRender')) {
      // Glass is merged only with its own material: drawn as one, it is sorted among what else is see-through as one
      const glass = material.transparent
      const tinted = !glass && tintable(material)
      // Without shadows, whether a mesh casts or takes them does not show.
      const kind = glass ? `glass:${material.uuid}` : tinted ? tintKey(material, tints) : materialKey(material, keys)
      const look = [kind, shadows && mesh.castShadow, shadows && mesh.receiveShadow, mesh.renderOrder, mesh.frustumCulled, mesh.layers.mask].join('|')
      let batch = batches.get(look)
      const names = batch?.names ?? attributesFor(material)
      const piece = placedCopy(mesh.geometry, names, relative.multiplyMatrices(toRoot, mesh.matrixWorld))
      if (piece && tinted) colourPoints(piece, mesh.geometry, material)
      if (piece) {
        if (!batch) batches.set(look, (batch = { material, tinted, like: mesh, names, pieces: [], meshes: [] }))
        batch.pieces.push(piece)
        batch.meshes.push(mesh)
      }
    }
    for (const child of object.children) visit(child)
  }
  for (const child of root.children) visit(child)

  const made: Mesh[] = []
  const hidden: Mesh[] = []
  const owned: Material[] = []
  for (const batch of batches.values()) {
    // One alone is drawn as it is.
    const merged = batch.meshes.length > 1 ? mergeGeometries(batch.pieces) : null
    for (const piece of batch.pieces) piece.dispose()
    if (!merged) continue
    // Materials alike but for their colour: one of them, white, drawn in its points' colours
    let material = batch.material
    if (batch.tinted) {
      const white = batch.material.clone() as Material & { color: Color; vertexColors: boolean }
      white.color.setRGB(1, 1, 1)
      white.vertexColors = true
      owned.push((material = white))
    }
    const mesh = new Mesh(merged, material)
    mesh.name = 'merged'
    mesh.userData.merged = true
    mesh.castShadow = batch.like.castShadow
    mesh.receiveShadow = batch.like.receiveShadow
    mesh.renderOrder = batch.like.renderOrder
    mesh.frustumCulled = batch.like.frustumCulled
    mesh.layers.mask = batch.like.layers.mask
    mesh.raycast = noRaycast
    into.add(mesh)
    made.push(mesh)
    for (const one of batch.meshes) {
      hidden.push(one)
      one.visible = false
      mergedAway.add(one)
    }
  }

  return () => {
    for (const mesh of made) {
      into.remove(mesh)
      mesh.geometry.dispose()
    }
    for (const mesh of hidden) {
      mergedAway.delete(mesh)
      mesh.visible = true
    }
    for (const material of owned) material.dispose()
  }
}

interface StaticMergeProps {
  children: ReactNode
  /**
   * What the children are made from: they are merged again, from the meshes
   * as they are then, whenever it changes (compared by identity). What
   * mounts in between is drawn as it is; what is merged must not change in
   * between, or what is drawn will not show it (mark it `KEEP_UNMERGED`).
   */
  version: unknown
}

/**
 * Draws `children` merged: once mounted, their meshes of one material (or of
 * materials alike) are drawn as one mesh, placed as they were relative to
 * this group, and they themselves are hidden. A click on what was merged
 * reaches what holds this group, as it did (see `noRaycast`). What takes the pointer itself,
 * what is see-through and what is marked `KEEP_UNMERGED` is left as it is
 * (see `merge`). One frame is drawn once it is merged; the merged meshes
 * are let go when it unmounts or merges again.
 */
export function StaticMerge({ children, version }: StaticMergeProps) {
  const root = useRef<Group>(null)
  const into = useRef<Group>(null)
  const invalidate = useThree((state) => state.invalidate)
  const shadows = useThree((state) => (state.gl as { shadowMap?: { enabled?: boolean } }).shadowMap?.enabled === true)
  useLayoutEffect(() => {
    if (!root.current || !into.current) return
    const undo = merge(root.current, into.current, shadows)
    invalidate()
    return () => {
      undo()
      invalidate()
    }
  }, [version, shadows, invalidate])
  return (
    <group ref={root} name="static-merge">
      {children}
      <group ref={into} name="merged" />
    </group>
  )
}
