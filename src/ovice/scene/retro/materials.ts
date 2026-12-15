// Shared materials of the RetroFuture furniture: one instance per colour.
import { Color, MeshPhysicalMaterial, MeshStandardMaterial } from 'three'
import { RETRO, type RetroColor } from './palette'

const toys = new Map<string, MeshPhysicalMaterial>()
const glasses = new Map<string, MeshPhysicalMaterial>()
const glows = new Map<string, MeshStandardMaterial>()

/** Soft toy plastic with a thin glossy coat: the finish of nearly everything. */
export function toy(color: RetroColor): MeshPhysicalMaterial {
  let material = toys.get(color)
  if (!material) {
    material = new MeshPhysicalMaterial({ color: RETRO[color], roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.35, sheen: 0.2, sheenRoughness: 0.6 })
    toys.set(color, material)
  }
  return material
}

/** Tinted glass (partitions, windows, the meeting room): see-through, a little glossy. */
export function glass(color: RetroColor = 'sky', opacity = 0.55): MeshPhysicalMaterial {
  const key = `${color}:${opacity}`
  let material = glasses.get(key)
  if (!material) {
    material = new MeshPhysicalMaterial({
      color: RETRO[color],
      roughness: 0.15,
      metalness: 0,
      transparent: true,
      opacity,
      clearcoat: 1,
      clearcoatRoughness: 0.1,
      depthWrite: false,
    })
    // Its layers blend alike in any order: a floor's panes of it are drawn in one go (`LAYERS_ALIKE`)
    material.userData.layersAlike = true
    glasses.set(key, material)
  }
  return material
}

/** Something that gives off light: a screen, a status light. */
export function glow(color: RetroColor, intensity = 0.6): MeshStandardMaterial {
  const key = `${color}:${intensity}`
  let material = glows.get(key)
  if (!material) {
    material = new MeshStandardMaterial({ color: RETRO[color], emissive: RETRO[color], emissiveIntensity: intensity, roughness: 0.3 })
    glows.set(key, material)
  }
  return material
}

const banded = new Map<string, MeshPhysicalMaterial>()

/**
 * Toy plastic in `base`, banded across its height: each band paints the part of
 * the mesh between two heights (in the mesh's own space, metres) in its colour,
 * with a crisp edge. One smooth piece of geometry can so carry stripes.
 */
export function bandedToy(base: RetroColor, bands: readonly { color: RetroColor; from: number; to: number }[]): MeshPhysicalMaterial {
  const key = `${base}|${bands.map(({ color, from, to }) => `${color}:${from}:${to}`).join(',')}`
  let material = banded.get(key)
  if (material) return material
  material = toy(base).clone()
  const colors = bands.map(({ color }) => new Color(RETRO[color]))
  material.onBeforeCompile = (shader) => {
    bands.forEach((_, index) => (shader.uniforms[`uBand${index}`] = { value: colors[index] }))
    shader.vertexShader = shader.vertexShader
      .replace('void main() {', 'varying float vBandY;\nvoid main() {')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvBandY = position.y;')
    const declarations = bands.map((_, index) => `uniform vec3 uBand${index};`).join('\n')
    const paint = bands
      .map(({ from, to }, index) => `if (vBandY >= ${from.toFixed(4)} && vBandY < ${to.toFixed(4)}) diffuseColor.rgb = uBand${index};`)
      .join('\n')
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', `varying float vBandY;\n${declarations}\nvoid main() {`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${paint}`)
  }
  // Its bands are read off the mesh's own heights: it is not to be merged with others into another space.
  material.userData.ownSpace = true
  material.customProgramCacheKey = () => `banded:${key}`
  banded.set(key, material)
  return material
}
