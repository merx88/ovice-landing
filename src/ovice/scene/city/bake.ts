// A building of the city as few draws as it can be: its many meshes baked into
// three, by what they are drawn as. Everything solid in one geometry, each
// point carrying its part's colour, drawn in one material; everything that
// glows in another; everything see-through in a third. What paints itself by
// its own heights (a material marked `ownSpace`) is kept as it is. A fourth
// geometry holds once more what lights up while the building is at work: its
// glass, and whatever is marked `LIGHTS`. A kind of building is baked once,
// and every copy of it in the city is an instance.
import { Box3, BufferAttribute, BufferGeometry, Color, Matrix4, type Material, type Mesh, type Object3D } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

/** How far toward white a lit window's own colour is paled. */
const LIT_PALE = 0.2

/** The `userData` of a mesh that lights up while its building is at work, though it is not glass: a door, a wall of windows. */
export const LIGHTS = { lights: true } as const

/** The `userData` key of a baked geometry under which the number of points of each mesh baked into it is kept, in order: which points were one part (`far.ts` keeps parts apart). */
export const PARTS = 'parts'

/** A mesh kept as it is: its geometry and material, and where it is in the building. */
export interface OwnPart {
  geometry: BufferGeometry
  material: Material
  matrix: Matrix4
}

export interface Baked {
  /** What is solid, what glows and what is see-through: each one geometry with a colour at every point, or null for none. */
  solid: BufferGeometry | null
  glow: BufferGeometry | null
  glass: BufferGeometry | null
  /** What lights up while the building is at work: its glass and what is marked `LIGHTS`, once more, to be drawn lit over them. */
  lights: BufferGeometry | null
  own: OwnPart[]
  /** What the building reaches, in its own space. */
  box: Box3
}

const WHITE = new Color('#ffffff')

type Kind = 'solid' | 'glow' | 'glass' | 'lights'

interface Coloured {
  color?: Color
  emissive?: Color
  emissiveIntensity?: number
}

/** What a mesh in `material` is drawn as. */
function kindOf(material: Material & Coloured): Kind {
  if (material.transparent) return 'glass'
  const { emissive, emissiveIntensity = 0 } = material
  if (emissive && emissiveIntensity > 0 && emissive.r + emissive.g + emissive.b > 0) return 'glow'
  return 'solid'
}

/** A copy of `geometry` placed by `matrix`, with its points, the way they face and `color` at every one, and an index. */
function placed(geometry: BufferGeometry, matrix: Matrix4, color: Color): BufferGeometry | null {
  const position = geometry.getAttribute('position')
  if (!position) return null
  const copy = new BufferGeometry()
  copy.setAttribute('position', new BufferAttribute(Float32Array.from(position.array as ArrayLike<number>).slice(0, position.count * 3), 3))
  const normal = geometry.getAttribute('normal')
  if (normal) copy.setAttribute('normal', new BufferAttribute(Float32Array.from(normal.array as ArrayLike<number>).slice(0, position.count * 3), 3))
  const index = new Uint32Array(geometry.index ? geometry.index.array : Array.from({ length: position.count }, (_, at) => at))
  // A mirrored placement turns every triangle over: turned back, so that their fronts stay their fronts.
  if (matrix.determinant() < 0) for (let at = 0; at + 2 < index.length; at += 3) [index[at + 1], index[at + 2]] = [index[at + 2], index[at + 1]]
  copy.setIndex(new BufferAttribute(index, 1))
  if (!normal) copy.computeVertexNormals()
  copy.applyMatrix4(matrix)
  const colors = new Float32Array(position.count * 3)
  for (let at = 0; at < position.count; at++) color.toArray(colors, at * 3)
  copy.setAttribute('color', new BufferAttribute(colors, 3))
  return copy
}

/** Bakes what is under `root` (shown, a mesh in one material), in `root`'s own space. */
export function bake(root: Object3D): Baked {
  root.updateWorldMatrix(true, true)
  const toRoot = root.matrixWorld.clone().invert()
  const pieces: Record<Kind, BufferGeometry[]> = { solid: [], glow: [], glass: [], lights: [] }
  const own: OwnPart[] = []
  const box = new Box3()
  const visit = (object: Object3D) => {
    if (object !== root && !object.visible) return
    const mesh = object as Mesh
    if (mesh.isMesh && !Array.isArray(mesh.material)) {
      const material = mesh.material as Material & Coloured
      const matrix = new Matrix4().multiplyMatrices(toRoot, mesh.matrixWorld)
      if (material.userData.ownSpace === true) {
        own.push({ geometry: mesh.geometry, material, matrix })
        mesh.geometry.computeBoundingBox()
        box.union(mesh.geometry.boundingBox!.clone().applyMatrix4(matrix))
      } else {
        const kind = kindOf(material)
        // What glows is drawn unlit, in the colour it gives off.
        const piece = placed(mesh.geometry, matrix, (kind === 'glow' ? material.emissive : material.color) ?? WHITE)
        if (piece) pieces[kind].push(piece)
        if (kind === 'glass' || mesh.userData.lights === true) {
          // Its own colour, paled as by the light behind it: lit, it stays the colour it is
          const lit = placed(mesh.geometry, matrix, (material.color ?? WHITE).clone().lerp(WHITE, LIT_PALE))
          if (lit) pieces.lights.push(lit)
        }
      }
    }
    for (const child of object.children) visit(child)
  }
  visit(root)
  const merged = (kind: Kind) => {
    const all = pieces[kind]
    const one = all.length === 0 ? null : all.length === 1 ? all[0] : mergeGeometries(all)
    if (one) one.userData[PARTS] = all.map((piece) => piece.getAttribute('position').count)
    if (all.length > 1) for (const piece of all) piece.dispose()
    if (one) {
      one.computeBoundingBox()
      one.computeBoundingSphere()
      box.union(one.boundingBox!)
    }
    return one
  }
  return { solid: merged('solid'), glow: merged('glow'), glass: merged('glass'), lights: merged('lights'), own, box }
}
