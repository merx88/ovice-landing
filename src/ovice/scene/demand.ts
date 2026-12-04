// Drawing only while something moves. The building's and the city's canvases
// draw only when asked (`frameloop="demand"`): a frame is drawn when React
// Three Fiber is asked for one (`invalidate`), and none otherwise. What moves
// asks for the next frame on every frame while it moves (`useKeepDrawing`),
// and what changes without moving, outside any frame (a bubble's text, a
// worker sent somewhere, a light turned on), asks for one frame when it
// changes (`useDrawOnChange`). What loops for ever without telling anything
// new frame by frame (the cars round the city, a crane's jib, the smoke, a
// symbol's sway, a typing loop) asks for frames at most `AMBIENT_FPS` a
// second (`useAmbientDrawing`): a canvas where only such things move draws
// half the frames, or fewer on a fast screen. Whatever React Three Fiber sees change (a
// prop of a three.js object, the canvas's size) and drei's `OrbitControls`
// (on every change of the view, its damping included) ask by themselves.
import { useFrame, useThree, type RootState } from '@react-three/fiber'
import { useEffect, useRef } from 'react'

/**
 * For each canvas (by its renderer), the clock's time at the last frame in
 * which something asked to keep drawing (`useKeepDrawing`).
 */
const keptAt = new WeakMap<object, number>()
/** Two frames' times this near (s) are one frame's: the clock adds up the steps it has made. */
const SAME_FRAME = 1e-6

/**
 * Whether something keeps moving: a value known when the component renders,
 * or a check made on every frame, for what only a frame finds out, such as a
 * fade that has come to its end. The check is made at priority 0, after
 * every frame callback of lower priority and after those of priority 0
 * subscribed before it: call `useKeepDrawing` after the component's own
 * `useFrame`, so that it sees what that frame did.
 */
export type Activity = boolean | (() => boolean)

/**
 * While `active`, keeps a demand-mode canvas drawing every frame; when it
 * turns false the loop may stop. A check (a function) is made on every frame
 * the canvas draws, and once on mount and on each render, which draws a frame
 * for it: a component that renders because something changed is looked at
 * again at once, though the canvas was still.
 */
export function useKeepDrawing(active: Activity): void {
  const invalidate = useThree((state) => state.invalidate)
  const latest = useRef(active)
  latest.current = active
  useFrame((state) => {
    const now = latest.current
    if (now !== true && !(typeof now === 'function' && now())) return
    // Asked inside a frame, React Three Fiber draws the next one too.
    invalidate()
    keptAt.set(state.gl, state.clock.elapsedTime)
  })
  useEffect(() => {
    if (active !== false) invalidate()
  }, [active, invalidate])
}

/** How many frames a second, at most, what only loops (`useAmbientDrawing`) has a canvas draw. */
export const AMBIENT_FPS = 30
const AMBIENT_MS = 1000 / AMBIENT_FPS

/** The canvases (by their renderers) waiting for their next frame for what only loops. */
const ambientWaiting = new WeakSet<object>()

/**
 * Asks the canvas of `gl` for a frame `AMBIENT_MS` after `since` (ms, as
 * `performance.now()`), counted in the page's animation frames, so that a page
 * out of sight counts none. One wait at a time for each canvas, however many
 * things loop on it.
 */
function askAmbient(gl: object, since: number, invalidate: () => void) {
  if (ambientWaiting.has(gl)) return
  ambientWaiting.add(gl)
  let last = since
  const tick = (now: number) => {
    const step = Math.max(0, now - last)
    last = now
    // The canvas draws on the animation frame after the one it is asked on: asked a frame early, it draws on time
    if (now + step - since >= AMBIENT_MS - step / 2) {
      ambientWaiting.delete(gl)
      invalidate()
      return
    }
    requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
}

/**
 * As `useKeepDrawing`, for what only loops for ever while `active` (cars going
 * round, a jib turning, a symbol swaying, a typing loop): it keeps the canvas
 * drawing at most `AMBIENT_FPS` frames a second. Where something else keeps
 * the canvas drawing every frame, it moves on every one of those too.
 */
export function useAmbientDrawing(active: Activity): void {
  const invalidate = useThree((state) => state.invalidate)
  const latest = useRef(active)
  latest.current = active
  useFrame((state) => {
    const now = latest.current
    if (now !== true && !(typeof now === 'function' && now())) return
    askAmbient(state.gl, performance.now(), invalidate)
    keptAt.set(state.gl, state.clock.elapsedTime)
  })
  useEffect(() => {
    if (active !== false) invalidate()
  }, [active, invalidate])
}

/**
 * Draws one frame whenever `value` changes (for things that change without a
 * useFrame: text, cards, lights, data), and one when it mounts. Compared by
 * identity, as React compares an effect's dependencies.
 */
export function useDrawOnChange(value: unknown): void {
  const invalidate = useThree((state) => state.invalidate)
  useEffect(() => {
    invalidate()
  }, [value, invalidate])
}

/**
 * In a frame (`state` and `delta` as `useFrame` hands them): whether the
 * frame was asked for by something that keeps drawing (`useKeepDrawing`, `useAmbientDrawing`) in
 * the frame before, or the canvas draws every frame anyway. What only rides
 * along on frames drawn for others, such as a character's blink, starts only
 * on such a frame: if it asked for frames to start itself, the frames it was
 * drawn on would start more of its kind, and a crowd would keep a still
 * canvas drawing by itself.
 */
export function drawnForOthers(state: RootState, delta: number): boolean {
  if (state.frameloop === 'always') return true
  const at = keptAt.get(state.gl)
  return at !== undefined && at >= state.clock.elapsedTime - delta - SAME_FRAME
}
