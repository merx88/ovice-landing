// What the character wears. The model is one body with a painted texture; an
// outfit repaints the part of that texture that is clothing and gives it a
// finish. Nothing here needs a renderer, so it can be unit tested.
import { Color, type Material } from 'three'
import { tokens } from '../theme/tokens'

/** Claude's white hoodie, the subagents' three hoodies, and a hoodie for each resident of the building. */
export type OutfitName =
  | 'white'
  | 'blue'
  | 'cream'
  | 'yellow'
  | 'orange'
  | 'mint'
  | 'navy'
  | 'green'
  | 'lavender'
  | 'pink'
  | 'black'
  | 'lime'
  | 'brown'
  | 'grey'
  | 'amber'
  | 'sage'
  | 'red'
  | 'olive'
  | 'charcoal'
  | 'silver'

export interface Outfit {
  /** The color of the clothing. */
  color: string
  metalness: number
  roughness: number
  /**
   * The texture is painted with light and shade. The clothing is `shade` times
   * its color where the texture is darkest, gains `light` times the texture's
   * own brightness, and is never brighter than `brightest` times its color.
   */
  shade: number
  light: number
  brightest: number
  /** Round spots of another color scattered over the clothing, or null for plain clothing. */
  spots: { color: string } | null
  /**
   * The color of face and hands, or null to leave them as the texture paints
   * them: glossy, with a painted shine. A color makes them as matte as clay
   * and takes most of that shine away.
   */
  skin: string | null
  /** The color of the soles, or null for soles of the clothing's color. */
  sole: string | null
}

/** Soft, unglazed clay: the finish of the hoodies. They keep little of the texture's painted shine. */
const CLAY = { metalness: 0, roughness: 0.82, shade: 0.74, light: 0.46, brightest: 1.04 } as const

export const OUTFITS: Record<OutfitName, Outfit> = {
  /** Claude's: a white hoodie, under the colour of its conversation while it works (see `staffColors.ts`). */
  white: { color: tokens.white, ...CLAY, spots: null, skin: tokens.skin, sole: tokens.soleGrey },
  blue: { color: tokens.hoodieBlue, ...CLAY, spots: null, skin: tokens.skin, sole: tokens.soleGrey },
  cream: { color: tokens.hoodieCream, ...CLAY, spots: null, skin: tokens.skin, sole: tokens.soleGrey },
  yellow: { color: tokens.hoodieYellow, ...CLAY, spots: { color: tokens.hoodieSpot }, skin: tokens.skin, sole: tokens.soleBrown },
  // The residents' hoodies, in colors the building already has: each can be told at a glance from white,
  // from the subagents' three and from its floor-mates' (none is a pale blue, none white).
  orange: { color: tokens.orange, ...CLAY, spots: null, skin: tokens.skin, sole: tokens.soleGrey },
  mint: { color: tokens.mint, ...CLAY, spots: null, skin: tokens.skin, sole: tokens.soleGrey },
  navy: { color: tokens.navy, ...CLAY, spots: null, skin: tokens.skin, sole: tokens.soleGrey },
  green: { color: tokens.plantGreen, ...CLAY, spots: null, skin: tokens.skin, sole: tokens.soleBrown },
  lavender: { color: tokens.archiveBand, ...CLAY, spots: null, skin: tokens.skin, sole: tokens.soleGrey },
  pink: { color: tokens.notePink, ...CLAY, spots: null, skin: tokens.skin, sole: tokens.soleGrey },
  black: { color: tokens.black, ...CLAY, spots: null, skin: tokens.skin, sole: tokens.soleBrown },
  lime: { color: tokens.badgeGreen, ...CLAY, spots: null, skin: tokens.skin, sole: tokens.soleGrey },
  brown: { color: tokens.soleBrown, ...CLAY, spots: null, skin: tokens.skin, sole: tokens.soleGrey },
  grey: { color: tokens.soleGrey, ...CLAY, spots: null, skin: tokens.skin, sole: tokens.soleBrown },
  amber: { color: tokens.badgeOrange, ...CLAY, spots: null, skin: tokens.skin, sole: tokens.soleBrown },
  sage: { color: tokens.ownerBand, ...CLAY, spots: null, skin: tokens.skin, sole: tokens.soleGrey },
  red: { color: tokens.danger, ...CLAY, spots: null, skin: tokens.skin, sole: tokens.soleGrey },
  olive: { color: tokens.bookOlive, ...CLAY, spots: null, skin: tokens.skin, sole: tokens.soleBrown },
  charcoal: { color: tokens.uiButton, ...CLAY, spots: null, skin: tokens.skin, sole: tokens.soleBrown },
  // 랜딩 페이지 주인공(소유자 요청, 2026-12-06): 살짝 매트한 은색. 은은하게 빛을 받아 바닥·벽 위에서도 또렷하다.
  silver: { color: '#d3d7de', metalness: 0.6, roughness: 0.5, shade: 0.74, light: 0.5, brightest: 1.12, spots: null, skin: tokens.skin, sole: tokens.soleGrey },
}

export const OUTFIT_NAMES = Object.keys(OUTFITS) as OutfitName[]

/** How much bluer than red (linear) a texel has to be to count as clothing: the model's clothing is painted blue. */
const BLUENESS = 0.08
/**
 * The model is painted glossier than the office is: what keeps the texture's
 * own colors (skin, drawstrings, soles) is this much rougher than the model's
 * roughness map says.
 */
const OWN_ROUGHER = 0.375
/**
 * Spots are the cuts of scattered balls through the clothing, so they stay
 * where they are when the body moves. The balls sit in a grid of this many
 * cells to the height of the body; `share` of the cells hold one, of a radius
 * between the two given (in cells), with an edge this soft.
 */
const SPOTS = { cellsPerHeight: 8, share: 0.85, smallest: 0.18, largest: 0.42, edge: 0.035 } as const

/**
 * Skin of a given color: how much of the texture's own color gives way to it,
 * how rough it is, and how its brightness follows the texture's (it is `base`
 * times its color where the texture is of middling brightness `middle`, gains
 * `gain` of what the texture is brighter or darker than that, and stays
 * between `darkest` and `brightest`). Little of the painted shine is left.
 */
const SKIN = { cover: 0.72, roughness: 0.85, base: 0.97, middle: 0.6, gain: 0.3, darkest: 0.78, brightest: 1.03 } as const
/** The soles are this much of the body's height, from the lowest point of the body up. */
const SOLE_HEIGHT = 0.03
/**
 * A ghost (one who rests, see `OutfitTint.ghost`), fully a ghost: its whole
 * body, skin and clothing alike, white, softly shaded from `base` (linear)
 * where it is darkest up by `shade` of how lit it is, and glowing towards a
 * cool white `glow` at its edges, where it turns away from the viewer (by
 * `rim` at most, the edge as sharp as `rimPower`). White and glowing, not
 * see-through: a see-through skinned body sorts badly against what is behind it.
 */
export const GHOST = { base: 0.72, shade: 0.26, glow: [0.93, 0.97, 1.08], rim: 0.75, rimPower: 2.2 } as const

const glsl = (value: number) => value.toFixed(3)

/** One dressed material per material of the model and outfit, shared by every rig built from it. */
const dressed = new WeakMap<Material, Map<OutfitName, Material>>()

const SPOT_FUNCTIONS = /* glsl */ `
vec3 outfitHash(vec3 p) {
  p = fract(p * vec3(0.1031, 0.1030, 0.0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.xxy + p.yxx) * p.zyx);
}
float outfitSpots(vec3 q) {
  vec3 cell = floor(q);
  float spot = 0.0;
  for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) for (int k = -1; k <= 1; k++) {
    vec3 c = cell + vec3(float(i), float(j), float(k));
    vec3 h = outfitHash(c);
    vec3 g = outfitHash(c + 17.0);
    float radius = mix(${glsl(SPOTS.smallest)}, ${glsl(SPOTS.largest)}, g.x) * step(g.y, ${glsl(SPOTS.share)});
    float away = length(q - (c + 0.5 + (h - 0.5) * 0.4));
    spot = max(spot, 1.0 - smoothstep(radius - ${glsl(SPOTS.edge)}, radius, away));
  }
  return spot;
}
`

/**
 * `material` of the model wearing `outfit`: every bluish texel is repainted in
 * the outfit's color, keeping the texture's painted light and shade, and takes
 * the outfit's finish. Skin, drawstrings and soles keep the texture's own
 * colors, unless the outfit gives skin and soles colors of their own. `body`
 * is where the model's lowest and highest points are, in its own units: the
 * spots are sized by its height and the soles are found from its foot.
 */
export function dress(material: Material, name: OutfitName, body: { foot: number; height: number }, own = false): Material {
  let versions = dressed.get(material)
  if (!versions) dressed.set(material, (versions = new Map()))
  const existing = own ? undefined : versions.get(name)
  if (existing) return existing

  const outfit = OUTFITS[name]
  const uniforms = {
    uOutfitColor: { value: new Color(outfit.color) },
    uOutfitSpotColor: { value: new Color(outfit.spots?.color ?? outfit.color) },
    /** Metalness, roughness, and whether there are spots. */
    uOutfitFinish: { value: [outfit.metalness, outfit.roughness, outfit.spots ? 1 : 0] },
    uOutfitTone: { value: [outfit.shade, outfit.light, outfit.brightest] },
    uOutfitSpotScale: { value: SPOTS.cellsPerHeight / body.height },
    uOutfitSkinColor: { value: new Color(outfit.skin ?? outfit.color) },
    uOutfitSoleColor: { value: new Color(outfit.sole ?? outfit.color) },
    /** How much of the skin is repainted, the height under which the body is sole, and whether soles are repainted. */
    uOutfitOwn: { value: [outfit.skin ? SKIN.cover : 0, body.foot + body.height * SOLE_HEIGHT, outfit.sole ? 1 : 0] },
    /** How far the whole body is a ghost, 0 (not at all) to 1 (`GHOST`). */
    uOutfitGhost: { value: 0 },
  }
  const worn = material.clone()
  // Every outfit compiles to the same program: what differs between them is in the uniforms.
  worn.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader = shader.vertexShader
      .replace('void main() {', 'varying vec3 vOutfitRest;\nvoid main() {')
      // The position before the skeleton moves it: where on the body this is.
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvOutfitRest = position;')
    shader.fragmentShader = shader.fragmentShader
      .replace(
        'void main() {',
        `uniform vec3 uOutfitColor;
        uniform vec3 uOutfitSpotColor;
        uniform vec3 uOutfitFinish;
        uniform vec3 uOutfitTone;
        uniform float uOutfitSpotScale;
        uniform vec3 uOutfitSkinColor;
        uniform vec3 uOutfitSoleColor;
        uniform vec3 uOutfitOwn;
        uniform float uOutfitGhost;
        varying vec3 vOutfitRest;
        ${SPOT_FUNCTIONS}
        void main() {
        float outfit = 0.0;`,
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        outfit = smoothstep(0.0, ${glsl(BLUENESS)}, diffuseColor.b - diffuseColor.r);
        float outfitTone = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
        float outfitLight = min(uOutfitTone.x + outfitTone * uOutfitTone.y, uOutfitTone.z);
        vec3 outfitColor = uOutfitColor;
        if (uOutfitFinish.z > 0.5) outfitColor = mix(outfitColor, uOutfitSpotColor, outfitSpots(vOutfitRest * uOutfitSpotScale));
        float outfitSole = step(vOutfitRest.y, uOutfitOwn.y) * uOutfitOwn.z;
        outfitColor = mix(outfitColor, uOutfitSoleColor, outfitSole);
        float skinLight = clamp(${glsl(SKIN.base)} + (outfitTone - ${glsl(SKIN.middle)}) * ${glsl(SKIN.gain)}, ${glsl(SKIN.darkest)}, ${glsl(SKIN.brightest)});
        diffuseColor.rgb = mix(diffuseColor.rgb, uOutfitSkinColor * skinLight, uOutfitOwn.x);
        diffuseColor.rgb = mix(diffuseColor.rgb, outfitColor * outfitLight, outfit);`,
      )
      .replace(
        '#include <metalnessmap_fragment>',
        `#include <metalnessmap_fragment>
        metalnessFactor = mix(metalnessFactor, uOutfitFinish.x, outfit);
        float ownRoughness = mix(min(roughnessFactor + ${glsl(OWN_ROUGHER)}, 1.0), ${glsl(SKIN.roughness)}, step(0.001, uOutfitOwn.x));
        roughnessFactor = mix(ownRoughness, uOutfitFinish.y, outfit);`,
      )
      // A ghost: the lit colour goes white, skin and clothing alike, softly shaded, with a glow at the edges.
      .replace(
        '#include <opaque_fragment>',
        `float ghostLight = min(dot(outgoingLight, vec3(0.2126, 0.7152, 0.0722)), 1.0);
        float ghostEdge = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), ${glsl(GHOST.rimPower)});
        vec3 ghostColor = vec3(${glsl(GHOST.base)} + ${glsl(GHOST.shade)} * ghostLight);
        ghostColor = mix(ghostColor, vec3(${GHOST.glow.map(glsl).join(', ')}), ghostEdge * ${glsl(GHOST.rim)});
        outgoingLight = mix(outgoingLight, ghostColor, uOutfitGhost);
        #include <opaque_fragment>`,
      )
  }
  if (own) {
    // A material of its own, whose colour and finish can be moved (see `OutfitTint`): it is not shared.
    const tint: OutfitTint = {
      color: uniforms.uOutfitColor.value,
      finish: uniforms.uOutfitFinish.value,
      baseColor: new Color(outfit.color),
      baseFinish: [...uniforms.uOutfitFinish.value],
      ghost: uniforms.uOutfitGhost,
    }
    worn.userData.outfitTint = tint
    return worn
  }
  versions.set(name, worn)
  return worn
}

/**
 * The clothing of a material dressed as its own (`dress(…, own = true)`): its
 * colour and finish (metalness, roughness, spots), which can be moved, and
 * what the outfit had them as; and how far the whole body is a ghost (0 to 1,
 * see `GHOST`), which can be moved too.
 */
export interface OutfitTint {
  color: Color
  finish: number[]
  baseColor: Color
  baseFinish: readonly number[]
  ghost: { value: number }
}

/** The finish clothing takes when it wears a stage's colour: the hoodies' clay, without spots. */
export const TINT_FINISH: readonly number[] = [CLAY.metalness, CLAY.roughness, 0]
