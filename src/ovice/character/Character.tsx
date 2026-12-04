import { useGLTF } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import {
  AnimationMixer,
  Color,
  Euler,
  LoopOnce,
  LoopRepeat,
  Matrix4,
  Quaternion,
  Vector3,
  type AnimationAction,
  type Group,
  type Mesh,
} from 'three'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { STILL } from '../scene/building/live/clipFor'
import { drawnForOthers, useAmbientDrawing, useDrawOnChange, useKeepDrawing } from '../scene/demand'
import type { Vec3 } from '../scene/layout'
import { useSettings } from '../store/settings'
import { tokens } from '../theme/tokens'
import { carryOver, rootReach } from './carryOver'
import { CLIPS, resolveClip, type ClipName } from './clips'
import { LOUNGE_CLIPS } from './clips/lounge'
import { SIP_GRIP } from './clips/sip'
import { Folder } from './Folder'
import { carryCup } from './heldCup'
import { computeLookPitch, computeLookYaw, damp, lookAngles } from './lookAt'
import { TINT_FINISH, type OutfitName } from './outfits'
import { advancePlayback, createPlayback, MAX_STEP } from './playback'
import { applyPose, applyRest, createRig, MODEL_URL, setEyeOpenness, turnBone, type Rig } from './rig'
import { StatusBadge } from './StatusBadge'
import { BADGE_ABOVE_HEAD, badgeLiftFor, badgeRoom, raiseFor, type BadgeStatus } from './statusSymbols'

/** Where the character is and which way it faces. */
export interface CharacterPlacement {
  /**
   * The point on the ground under the character: between its feet when it
   * stands, under its hips when it sits. A y above 0 lifts the character off
   * the floor; its shadow stays on the floor.
   */
  position: [number, number, number]
  /** Yaw in radians about +y; 0 faces +z. */
  facing: number
}

export interface CharacterProps {
  /** The animation to play. Changing it cross-fades from whatever pose the body is in. */
  clip: ClipName
  /** How fast the clip plays, 1 (the default) being the pace it was written at. */
  clipSpeed?: number
  /**
   * Whether it is seen and animates (true by default). While false (it is out
   * of view) nothing of it is moved on, its clip's time included, and it keeps
   * no canvas drawing. When it turns true it shows the clip it is given now,
   * where it is placed now, at once: a clip that changed meanwhile starts
   * without a fade from the pose it was left in.
   */
  active?: boolean
  /**
   * Read every frame: whoever moves the character keeps one object and
   * changes its numbers in place, without rendering.
   */
  placement: CharacterPlacement
  /** A point in world space to look at, or null to look straight ahead. Read every frame, like `placement`. */
  lookTarget: Vec3 | null
  /** What it wears (see `outfits.ts`); Claude's white hoodie by default. Not meant to change while mounted. */
  outfit?: OutfitName
  /**
   * The colour of the stage of work it is in (see `building/phases.ts`), or null to wear its outfit's own;
   * leave it out for a character whose clothing never changes colour. The clothing eases over to a new
   * colour. Whether it is given at all is not meant to change while mounted.
   */
  phaseColor?: string | null
  /**
   * Whether the cup on the desk is this character's to take (true by default). There is one cup: of several
   * characters in a scene, only one may own it, or the others would put it back while the one drinks.
   */
  ownsCup?: boolean
  /** The status icon above the head. */
  badge: BadgeStatus
  /** How large the status icon is drawn, 1 (the default) being its own size; a larger one keeps its bottom where the icon's own is. */
  badgeSize?: number
  /**
   * Whether the whole body is drawn as a white ghost, softly glowing at its edges (see `GHOST` in `outfits.ts`): one
   * who rests, beside those at work in their colours. It eases there and back. Only a character given `phaseColor`
   * (whose clothing can be moved) turns ghost.
   */
  ghost?: boolean
  /**
   * Written every frame while it is seen: where a label over it is to stand (m, in the space it is placed in),
   * clear over the room its status symbol takes, so that the label never covers the symbol. Left as it is out of view.
   */
  labelBase?: { y: number | null }
  /** Shows the result folder between the hands. */
  holdingFile: boolean
  /** Called once each time a clip of finite length has played to its end, with the name of that clip. */
  onClipFinished(clip: ClipName): void
}

/**
 * The character poses after whoever drives it (frame priority -1) and before
 * everything that goes by where its body is in the same frame, such as the
 * cup in its hand (priority 0). Not above 0: that would take over rendering.
 */
export const POSE_PRIORITY = -0.5
/** How quickly head and body turn towards the look target (1/s). */
const LOOK_RATE = 8
/** How quickly the badge glides to the height its status floats at (1/s); with reduced motion it is there at once. */
const BADGE_RAISE_RATE = 5
/** How quickly the clothing eases to a new colour, and the body to a ghost or back (1/s). */
const TINT_RATE = 6
const GHOST_RATE = 3
/** A colour, or how far it is a ghost, this near where it is going has got there. */
const TINT_WITHIN = 0.004
/** The eyes close for this long (s), at random intervals within this range (s). */
const BLINK = { duration: 0.16, minGap: 2, maxGap: 6, closed: 0.08 } as const
/** The palm, as a distance (model units) from the hand bone along the hand. */
const PALM_ALONG_HAND = 0.07
/** Where the folder sits relative to the point midway between the palms (m, character space). */
const FOLDER_OFFSET = new Vector3(0, 0.03, 0.06)
/**
 * The folder shows once a change of clip has blended in this far (0..1). Until
 * then the hands are still on their way to where they hold it, and the folder
 * between them would be inside the body.
 */
const FOLDER_SHOWS_FROM = 0.7
/** The soft shadow on the floor (y = 0) under the character; `lift` keeps it from flickering against the floor. */
const GROUND_SHADOW = { diameter: 1.05, opacity: 0.34, lift: 0.006 } as const
/**
 * The clips a character holds still in: each pose's still clip, which a
 * worker at rest plays for good. Settled on one (or on the last pose of a
 * clip played once), it keeps no canvas drawing; a breath it takes is seen
 * only while something else moves.
 */
const STILL_CLIPS: ReadonlySet<ClipName> = new Set(Object.values(STILL))
/** A turn of the head or the body, and a badge's float, this near (rad, m) where it is going has got there. */
const SETTLED_WITHIN = 1e-4

const shadowUniforms = { uColor: { value: new Color(tokens.black) }, uOpacity: { value: GROUND_SHADOW.opacity } }
const shadowVertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`
const shadowFragmentShader = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  varying vec2 vUv;
  void main() {
    float fade = smoothstep(1.0, 0.0, distance(vUv, vec2(0.5)) * 2.0);
    gl_FragColor = vec4(uColor, fade * fade * uOpacity);
  }
`

interface BoneTransform {
  position: Vector3
  quaternion: Quaternion
}

function boneTransforms(rig: Rig): BoneTransform[] {
  return rig.joints.map(({ bone }) => ({ position: bone.position.clone(), quaternion: bone.quaternion.clone() }))
}

function readBones(rig: Rig, into: BoneTransform[]) {
  rig.joints.forEach(({ bone }, index) => {
    into[index].position.copy(bone.position)
    into[index].quaternion.copy(bone.quaternion)
  })
}

function copyTransforms(from: BoneTransform[], into: BoneTransform[]) {
  from.forEach((transform, index) => {
    into[index].position.copy(transform.position)
    into[index].quaternion.copy(transform.quaternion)
  })
}

function writeBones(rig: Rig, from: BoneTransform[]) {
  rig.joints.forEach(({ bone }, index) => {
    bone.position.copy(from[index].position)
    bone.quaternion.copy(from[index].quaternion)
  })
}

const scratchQuaternion = new Quaternion()
const scratchEuler = new Euler()
const scratchVector = new Vector3()
const scratchMatrix = new Matrix4()
const palm = new Vector3()

/**
 * How the model file is read. Its meshes and animation are meshopt
 * compressed, and decoded by three's own decoder, which comes bundled with the
 * page (drei's own choice is switched off, so that the one used is plain).
 * Draco, which drei would otherwise set up with a decoder on Google's
 * servers, is switched off: nothing is fetched from another host to read it.
 */
const NO_DRACO = false
const NO_DREI_MESHOPT = false
function withMeshopt(loader: { setMeshoptDecoder(decoder: unknown): unknown }): void {
  loader.setMeshoptDecoder(MeshoptDecoder)
}

/**
 * The office's resident: the rigged model, posed every frame by the current
 * clip, with a layer on top that turns head and body towards `lookTarget`,
 * blinking eyes, a status badge above the head, the result folder in its
 * hands and a soft shadow at its feet. It places itself in the space of the
 * group it is mounted in (the scene's root, or a building's floor).
 */
export function Character(props: CharacterProps) {
  const { badge, holdingFile, outfit } = props
  const gltf = useGLTF(MODEL_URL, NO_DRACO, NO_DREI_MESHOPT, withMeshopt)
  const tintable = props.phaseColor !== undefined
  const rig = useMemo(() => createRig(gltf.scene, gltf.animations, outfit, tintable), [gltf, outfit, tintable])
  const phaseTarget = useMemo(() => new Color(), [])
  const mixer = useMemo(() => new AnimationMixer(rig.model), [rig])

  const latest = useRef(props)
  latest.current = props

  const body = useRef<Group>(null)
  const badgeAnchor = useRef<Group>(null)
  const folder = useRef<Group>(null)
  const shadow = useRef<Mesh>(null)

  const animation = useMemo(
    () => ({
      playback: createPlayback(),
      /** The action playing a clip that came with the model. */
      action: null as AnimationAction | null,
      /** The pose the cross-fade started from. */
      fadeFrom: boneTransforms(rig),
      /** The pose shown last frame, before the look layer. */
      shown: boneTransforms(rig),
      /** What the mixer last wrote, so that it finds the bones as it left them. */
      mixed: boneTransforms(rig),
      look: { head: 0, body: 0, pitch: 0 },
      /** Where the character was placed in the last frame, and how far the pose shown then held the root away from there. */
      placed: null as { position: [number, number, number]; facing: number } | null,
      reach: 0,
      head: new Vector3(),
      /** How far above its usual place the badge floats, on its way to where its status has it (see `raiseFor`). */
      badgeRaise: 0,
      blink: { untilNext: BLINK.minGap as number, elapsed: BLINK.duration as number },
      /**
       * Whether anything of it is on its way somewhere in the last frame or is
       * about to: a cross-fade, a turn or a badge's float. True until its first
       * frame has been seen. A blink is not counted: it rides along on frames
       * drawn for something else (see Blinking).
       */
      moving: true,
      /** Whether its clip loops on (one that is not still and has not finished): it is drawn at most `AMBIENT_FPS` frames a second for that. */
      looping: false,
      /** Whether it was out of view (`active` false) in its last frame. */
      resting: false,
    }),
    [rig],
  )

  // Whatever happens to the character, the cup does not stay in a hand that is gone.
  const ownsCup = props.ownsCup ?? true
  useEffect(() => {
    if (!ownsCup) return
    return () => carryCup(false, rig.byName['arm_L.003'].bone.matrixWorld)
  }, [rig, ownsCup])

  useEffect(() => {
    // A clip that came with the model reports its own end.
    const onFinished = (event: { action: AnimationAction }) => {
      const { playback } = animation
      if (event.action !== animation.action || playback.finished || playback.name === null) return
      playback.finished = true
      latest.current.onClipFinished(playback.name)
    }
    mixer.addEventListener('finished', onFinished)
    return () => {
      mixer.removeEventListener('finished', onFinished)
      mixer.stopAllAction()
      mixer.uncacheRoot(rig.model)
    }
  }, [mixer, rig, animation])

  const invalidate = useThree((three) => three.invalidate)

  // The clothing eases towards the colour of its stage, or back to the outfit's own (under half a second);
  // the body eases to a ghost, or back (about a second). Out of view it is there at once, and asks for no frame.
  useFrame((_, delta) => {
    if (rig.tints.length === 0) return
    const color = latest.current.phaseColor ?? null
    const ghost = latest.current.ghost ? 1 : 0
    const seen = latest.current.active ?? true
    const step = Math.min(delta, MAX_STEP)
    const ease = seen ? 1 - Math.exp(-step * TINT_RATE) : 1
    const ghostEase = seen ? 1 - Math.exp(-step * GHOST_RATE) : 1
    let easing = false
    for (const tint of rig.tints) {
      phaseTarget.copy(color === null ? tint.baseColor : phaseTarget.set(color))
      // Still on its way: another frame is asked for, as nothing else may be moving.
      if (Math.abs(tint.color.r - phaseTarget.r) + Math.abs(tint.color.g - phaseTarget.g) + Math.abs(tint.color.b - phaseTarget.b) > TINT_WITHIN) easing = true
      tint.color.lerp(phaseTarget, ease)
      const finish = color === null ? tint.baseFinish : TINT_FINISH
      for (let index = 0; index < 3; index++) tint.finish[index] += (finish[index] - tint.finish[index]) * ease
      if (Math.abs(tint.ghost.value - ghost) > TINT_WITHIN) {
        easing = true
        tint.ghost.value += (ghost - tint.ghost.value) * ghostEase
      } else tint.ghost.value = ghost
    }
    if (easing && seen) invalidate()
  })

  useFrame((three, delta) => {
    if (!body.current) return
    const { clip, clipSpeed = 1, placement, lookTarget, onClipFinished, active = true } = latest.current
    const state = animation
    // Out of view: nothing is moved on, and nothing keeps the canvas drawing.
    if (!active) {
      state.resting = true
      state.moving = false
      state.looping = false
      return
    }
    if (state.resting) {
      state.resting = false
      // Back in view: a clip that changed meanwhile is shown at once, as a first clip is, not faded
      // into from the pose it was left in; and the place it is at now is no jump to carry a pose over.
      if (state.playback.name !== clip) state.playback.name = null
      state.placed = null
    }
    const { position, facing } = placement
    const step = Math.min(delta, MAX_STEP)

    body.current.position.set(position[0], position[1], position[2])
    body.current.rotation.y = facing

    // --- The clip's own pose ----------------------------------------------
    const resolved = resolveClip(clip, rig.clips)
    const duration = resolved.kind === 'procedural' ? resolved.clip.duration : null
    const { started, justFinished, fadeWeight } = advancePlayback(state.playback, clip, step, duration, clipSpeed)
    if (started) {
      copyTransforms(state.shown, state.fadeFrom)
      // A hop is played from the sofa's seat spot with the root held out to where the body is, so the
      // placement jumps where a hop joins a walk or a run. The body must not: what the fade starts
      // from is carried over into the new placement. (Any other jump of the placement stays a jump.)
      //
      // This acts only when the clip starts and the placement jumps in one and the same frame, and
      // whoever places the character has to see to that. The clip reaches the character as a prop, a
      // render after it was asked for; the placement is one object rewritten in place, read here every
      // frame. So the placement may change in the first frame in which the new clip is the one that
      // has been rendered, and in no other: a frame early, the old pose is drawn in the new place and
      // nothing is carried over when the clip then starts (see `carryOver.ts`, and `useCharacterDriver`,
      // which places the character by the clip it has been shown).
      // A hop that comes with the model file is not carried over (its reach is taken as 0): such a
      // clip would have to be made for the stand spot.
      const was = state.placed
      const jumped = was !== null && (was.facing !== facing || was.position.some((value, axis) => value !== position[axis]))
      const reach = Math.max(state.reach, resolved.kind === 'procedural' ? rootReach(resolved.clip.sample(0)) : 0)
      if (was && jumped && reach > 0 && fadeWeight < 1) {
        const root = rig.byName['root 1'].bone
        const from = state.fadeFrom[rig.joints.findIndex((joint) => joint.bone === root)]
        if (root.parent) {
          root.parent.updateWorldMatrix(true, false)
          scratchMatrix.copy(body.current.matrixWorld).invert().multiply(root.parent.matrixWorld)
          carryOver(from.position, from.quaternion, scratchMatrix, was, placement)
        }
      }
      state.action?.stop()
      state.action = null
      if (resolved.kind === 'glb') {
        // Clips that play once procedurally play once from the model too.
        const once = CLIPS[clip].duration !== null
        applyRest(rig)
        readBones(rig, state.mixed)
        state.action = mixer.clipAction(resolved.clip)
        state.action.reset().setLoop(once ? LoopOnce : LoopRepeat, Infinity)
        state.action.clampWhenFinished = once
        state.action.play()
      }
    }
    if (resolved.kind === 'procedural') {
      const { time } = state.playback
      const pose = resolved.clip.sample(duration === null ? time : Math.min(time, duration))
      state.reach = rootReach(pose)
      applyPose(rig, pose)
    } else {
      state.reach = 0
      // The mixer only writes a bone when its value changes, so hand the bones back as it left them.
      writeBones(rig, state.mixed)
      mixer.update(started ? 0 : step * clipSpeed)
      readBones(rig, state.mixed)
    }

    // --- Cross-fade from the previous pose --------------------------------
    if (fadeWeight < 1) {
      rig.joints.forEach(({ bone }, index) => {
        const from = state.fadeFrom[index]
        scratchQuaternion.copy(bone.quaternion)
        bone.quaternion.copy(from.quaternion).slerp(scratchQuaternion, fadeWeight)
        scratchVector.copy(bone.position)
        bone.position.copy(from.position).lerp(scratchVector, fadeWeight)
      })
    }
    readBones(rig, state.shown)

    // --- Looking at the target --------------------------------------------
    let headYaw = 0
    let bodyYaw = 0
    let pitch = 0
    if (lookTarget) {
      rig.byName.head.bone.getWorldPosition(state.head)
      const angles = lookAngles([state.head.x, state.head.y, state.head.z], facing, lookTarget)
      // On the sofa the hands rest on the legs: the head alone turns.
      ;({ head: headYaw, body: bodyYaw } = computeLookYaw(angles.yaw, !LOUNGE_CLIPS.includes(clip)))
      pitch = computeLookPitch(angles.pitch)
    }
    state.look.head = damp(state.look.head, headYaw, LOOK_RATE, step)
    state.look.body = damp(state.look.body, bodyYaw, LOOK_RATE, step)
    state.look.pitch = damp(state.look.pitch, pitch, LOOK_RATE, step)
    turnBone(rig, 'body', scratchQuaternion.setFromEuler(scratchEuler.set(0, state.look.body, 0, 'XYZ')))
    // Tilt first, then turn; a positive pitch looks up, which is a negative rotation about x.
    turnBone(rig, 'head', scratchQuaternion.setFromEuler(scratchEuler.set(-state.look.pitch, state.look.head, 0, 'YXZ')))

    // --- Blinking -----------------------------------------------------------
    // A blink starts only on a frame something else asked for (`drawnForOthers`): on a canvas that
    // is otherwise still, a character at rest does not blink. One under way is seen to its end
    // (BLINK.duration), its eyes not left half shut, but it starts no other: blinks drawn on frames
    // drawn for blinks would start more, and a crowd would keep the canvas drawing by itself.
    const { blink } = state
    blink.untilNext -= step
    if (blink.untilNext <= 0 && drawnForOthers(three, delta)) {
      blink.elapsed = 0
      blink.untilNext = BLINK.minGap + Math.random() * (BLINK.maxGap - BLINK.minGap)
    }
    const closing = blink.elapsed < BLINK.duration ? Math.sin((blink.elapsed / BLINK.duration) * Math.PI) : 0
    blink.elapsed += step
    setEyeOpenness(rig, 1 - (1 - BLINK.closed) * closing)
    if (closing > 0) invalidate()

    // --- The cup in the hand ------------------------------------------------
    // Only the clip written here says when the hand has the cup; a sip that came with the model leaves it standing.
    const { time } = state.playback
    const holdsCup = clip === 'sip' && resolved.kind === 'procedural' && time >= SIP_GRIP.from && time < SIP_GRIP.to
    const cupHand = rig.byName['arm_L.003'].bone
    if (holdsCup) cupHand.updateWorldMatrix(true, false)
    if (latest.current.ownsCup ?? true) carryCup(holdsCup, cupHand.matrixWorld)

    // --- The things that follow the body ------------------------------------
    rig.byName.head.bone.getWorldPosition(state.head)
    const raise = raiseFor(latest.current.badge)
    state.badgeRaise = useSettings.getState().reduceMotion ? raise : damp(state.badgeRaise, raise, BADGE_RAISE_RATE, step)
    // The head is found in world space; the badge is placed in the space the character is placed in, which a building's floor lifts.
    body.current.parent?.worldToLocal(state.head)
    const badgeSize = latest.current.badgeSize ?? 1
    const badgeY = state.head.y + BADGE_ABOVE_HEAD + badgeLiftFor(badgeSize) + state.badgeRaise
    badgeAnchor.current?.position.copy(state.head).setY(badgeY)
    if (latest.current.labelBase) latest.current.labelBase.y = badgeY + badgeRoom(badgeSize)
    shadow.current?.position.set(position[0], GROUND_SHADOW.lift, position[2])
    if (folder.current) {
      folder.current.visible = fadeWeight >= FOLDER_SHOWS_FROM
      scratchVector.set(0, 0, 0)
      for (const hand of [rig.byName['arm_L.003'].bone, rig.byName['arm_R.003'].bone]) {
        hand.updateWorldMatrix(true, false)
        scratchVector.addScaledVector(hand.localToWorld(palm.set(0, PALM_ALONG_HAND, 0)), 0.5)
      }
      folder.current.position.copy(body.current.worldToLocal(scratchVector)).add(FOLDER_OFFSET)
    }

    // A clip played once holds its last pose when it has finished.
    const holds = STILL_CLIPS.has(clip) || state.playback.finished
    state.looping = !holds
    state.moving =
      fadeWeight < 1 ||
      Math.abs(state.look.head - headYaw) > SETTLED_WITHIN ||
      Math.abs(state.look.body - bodyYaw) > SETTLED_WITHIN ||
      Math.abs(state.look.pitch - pitch) > SETTLED_WITHIN ||
      Math.abs(state.badgeRaise - raise) > SETTLED_WITHIN

    if (state.placed) {
      state.placed.position[0] = position[0]
      state.placed.position[1] = position[1]
      state.placed.position[2] = position[2]
      state.placed.facing = facing
    } else state.placed = { position: [position[0], position[1], position[2]], facing }

    if (justFinished) onClipFinished(clip)
  }, POSE_PRIORITY)

  // On a canvas that draws only while something moves: a new clip is drawn at once, and the frames go on until it has settled.
  // Out of view, a change of clip draws nothing; coming back into view draws a frame.
  const active = props.active ?? true
  useDrawOnChange(active ? props.clip : null)
  useDrawOnChange(props.ghost ?? false)
  useKeepDrawing(() => animation.moving)
  useAmbientDrawing(() => animation.looping)

  return (
    <>
      <group ref={body}>
        <group scale={rig.scale}>
          <primitive object={rig.model} />
        </group>
        {holdingFile && <Folder ref={folder} />}
      </group>
      <group ref={badgeAnchor}>
        <StatusBadge status={badge} active={active} size={props.badgeSize} />
      </group>
      <mesh ref={shadow} rotation={[-Math.PI / 2, 0, 0]} scale={GROUND_SHADOW.diameter}>
        <planeGeometry />
        <shaderMaterial
          uniforms={shadowUniforms}
          vertexShader={shadowVertexShader}
          fragmentShader={shadowFragmentShader}
          transparent
          depthWrite={false}
        />
      </mesh>
    </>
  )
}

/**
 * Starts downloading the character's model, the largest file of the page,
 * ahead of the first render that needs it. Called only where the scene can
 * be drawn: elsewhere the download would be for nothing.
 */
export function preloadCharacter(): void {
  useGLTF.preload(MODEL_URL, NO_DRACO, NO_DREI_MESHOPT, withMeshopt)
}
