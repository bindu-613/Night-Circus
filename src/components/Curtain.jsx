import { useEffect, useRef } from 'react'
import SpiderLily from './SpiderLily.jsx'
import { CURTAIN_PASSES, CURTAIN_VERTEX_SHADER } from '../curtain/shader.js'
import { createPieces } from '../curtain/pieces.js'
import './Curtain.css'

// Timing, in milliseconds
const DROP_TIME = 1500 // the curtain falls and bounces
const OPEN_TIME = 1900 // the halves part and lift away
const FADE_TIME = 280 // the last of it fades out
const MAX_RIPPLES = 16

const clamp01 = (v) => Math.max(0, Math.min(1, v))
const easeOut = (t) => 1 - Math.pow(1 - t, 3)
const easeIn = (t) => t * t * t
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
const easeBack = (t) => 1 + 1.9 * Math.pow(t - 1, 3) + 0.9 * Math.pow(t - 1, 2)

// A torn, filthy circus curtain that drops over the screen when you open a tent.
// It hangs with the tent's name on a plaque until you stir it and click
// (or press Enter), then parts to show the gallery.
//   onCovered: the screen is hidden; swap to the gallery now
//   onOpen:    the curtain has started to part
//   onDone:    it's gone
// Without WebGL, it calls all three at once and shows nothing.
export default function Curtain({ category, onCovered, onOpen, onDone }) {
  const wrapRef = useRef(null)
  const plaqueRef = useRef(null)
  const hintRef = useRef(null)
  const callbacks = useRef({})
  callbacks.current = { onCovered, onOpen, onDone }

  useEffect(() => {
    const wrap = wrapRef.current
    // Made here, not by React, so each run gets a fresh WebGL context
    const cv = document.createElement('canvas')
    cv.className = 'curtain__canvas'
    wrap.prepend(cv)
    const plaque = plaqueRef.current
    const hint = hintRef.current
    const W = window.innerWidth
    const H = window.innerHeight
    const dpr = Math.min(1.5, window.devicePixelRatio || 1)
    cv.width = Math.round(W * dpr)
    cv.height = Math.round(H * dpr)

    const bail = () => {
      callbacks.current.onCovered()
      callbacks.current.onOpen()
      callbacks.current.onDone()
    }

    const gl = cv.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false })
    if (!gl) {
      bail()
      return () => cv.remove()
    }
    const compile = (type, src) => {
      const shader = gl.createShader(type)
      gl.shaderSource(shader, src)
      gl.compileShader(shader)
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        console.error(gl.getShaderInfoLog(shader))
        return null
      }
      return shader
    }
    // One small program per kind of piece
    const vs = compile(gl.VERTEX_SHADER, CURTAIN_VERTEX_SHADER)
    const passes = CURTAIN_PASSES.map(({ shader, pieces: which }) => {
      const fs = compile(gl.FRAGMENT_SHADER, shader)
      const program = gl.createProgram()
      if (vs && fs) {
        gl.attachShader(program, vs)
        gl.attachShader(program, fs)
        gl.bindAttribLocation(program, 0, 'a')
        gl.linkProgram(program)
      }
      return { program, which, U: {} }
    })
    if (!passes.every(({ program }) => gl.getProgramParameter(program, gl.LINK_STATUS))) {
      bail()
      return () => cv.remove()
    }

    // One rectangle covering the canvas
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)

    for (const { program, U } of passes) {
      for (const name of ['uRes', 'uT', 'uDrop', 'uSettle', 'uOpen', 'uOpenE', 'uOpenIn', 'uZoom', 'uSway', 'uLift', 'uGlow', 'uD', 'uDv', 'uDp', 'uP', 'uPiece']) {
        U[name] = gl.getUniformLocation(program, name)
      }
    }
    gl.viewport(0, 0, cv.width, cv.height)

    // The swags, drapes and torn lengths, each swinging on its own
    const pieces = createPieces(W, H)

    // Ripples: where the cloth was stirred, when, and which piece
    const D = new Float32Array(MAX_RIPPLES * 4)
    const DV = new Float32Array(MAX_RIPPLES)
    const DP = new Float32Array(MAX_RIPPLES)
    let next = 0
    let time = 0
    const addRipple = (x, y, strength, push) => {
      D.set([x, y, strength, time], next * 4)
      const piece = pieces.at(x, y)
      DV[next] = push
      DP[next] = piece
      pieces.push(piece, push * strength * 3.2)
      next = (next + 1) % MAX_RIPPLES
    }
    // How far the cloth is being pushed sideways at a point (moves the plaque with it)
    const pushAt = (x, y) => {
      let total = 0
      for (let i = 0; i < MAX_RIPPLES; i++) {
        const s = D[i * 4 + 2]
        const age = time - D[i * 4 + 3]
        if (s <= 0 || age < 0 || age > 3) continue
        const r = Math.hypot(x - D[i * 4], y - D[i * 4 + 1])
        total += s * Math.exp(-(r * r) / (2 * 120 * 120)) * Math.exp(-age * 2.6) * DV[i]
      }
      return total
    }

    let phase = 'drop' // drop → hang → open
    let openedAt = 0
    let covered = false
    let finished = false
    let last = null
    let start = null
    let frameId = null
    const valance = Math.max(70, Math.min(130, H * 0.13))

    const toCanvas = (e) => {
      const r = wrap.getBoundingClientRect()
      return [((e.clientX - r.left) * W) / r.width, ((e.clientY - r.top) * H) / r.height]
    }
    const onPointerMove = (e) => {
      const [x, y] = toCanvas(e)
      if (last) {
        const dx = x - last[0]
        const d = Math.hypot(dx, y - last[1])
        if (d > 14) {
          addRipple(x, y, Math.min(40, 5 + d * 0.3), Math.max(-1, Math.min(1, dx / 36)))
          last = [x, y]
        }
      } else last = [x, y]
    }
    const open = () => {
      if (phase !== 'hang') return
      phase = 'open'
      openedAt = time
      wrap.style.pointerEvents = 'none'
      callbacks.current.onOpen()
    }
    const onPointerDown = (e) => {
      const [x, y] = toCanvas(e)
      addRipple(x, y, 52, 0)
      open()
    }
    // Captures keys before the gallery hears them, so Escape doesn't leave
    const onKeyDown = (e) => {
      if (['Enter', ' ', 'Escape', 'ArrowRight'].includes(e.key)) {
        e.preventDefault()
        e.stopPropagation()
        open()
      }
    }
    wrap.addEventListener('pointermove', onPointerMove)
    wrap.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('keydown', onKeyDown, true)
    try {
      wrap.focus({ preventScroll: true })
    } catch {
      // ignore
    }

    const frame = (ts) => {
      if (start === null) start = ts
      const t = ts - start
      const dt = t / 1000 - time
      time = t / 1000
      if (phase === 'drop' && t >= DROP_TIME) phase = 'hang'
      if (!covered && t >= DROP_TIME * 0.8) {
        covered = true
        callbacks.current.onCovered()
      }
      const po = phase === 'open' ? clamp01(((time - openedAt) * 1000) / OPEN_TIME) : 0
      const zoom = 1 + 1.2 * easeIn(po)
      let lift = -valance * 1.6 * (1 - easeOut(clamp01(t / 1200)))
      if (phase === 'open') lift -= valance * 2.4 * easeIn(po)

      pieces.update(t, dt, po)
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
      for (const { program, which, U } of passes) {
        gl.useProgram(program)
        gl.uniform2f(U.uRes, W, H)
        gl.uniform1f(U.uT, time)
        gl.uniform3fv(U.uP, pieces.out)
        // The two halves fall a moment apart
        gl.uniform2f(U.uDrop, easeBack(clamp01(t / DROP_TIME)), easeBack(clamp01((t - 130) / DROP_TIME)))
        gl.uniform1f(U.uSettle, 1 - clamp01(t / 2200))
        gl.uniform1f(U.uOpen, po)
        gl.uniform1f(U.uOpenE, easeInOut(po))
        gl.uniform1f(U.uOpenIn, easeIn(po))
        gl.uniform1f(U.uZoom, zoom)
        gl.uniform1f(U.uSway, 3 + 22 * (1 - clamp01(t / DROP_TIME)) + 34 * Math.sin(Math.PI * Math.min(1, po * 1.2)))
        gl.uniform1f(U.uLift, lift)
        gl.uniform1f(U.uGlow, 0.95 * Math.sin(Math.PI * Math.min(1, po * 1.4)))
        gl.uniform4fv(U.uD, D)
        gl.uniform1fv(U.uDv, DV)
        gl.uniform1fv(U.uDp, DP)
        for (const piece of which) {
          gl.uniform1f(U.uPiece, piece)
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
        }
      }

      // The plaque fades in as the curtain settles, hangs a little crooked
      // and sways with the cloth,
      // and swells away as it opens.
      const shown =
        phase === 'drop' ? clamp01((t - DROP_TIME * 0.75) / (DROP_TIME * 0.45)) : phase === 'hang' ? 1 : 1 - clamp01(po * 3.5)
      const sway = pushAt(W / 2, H * 0.44) * 0.35
      plaque.style.opacity = String(shown)
      plaque.style.transform =
        `translate(-50%, -50%) translateX(${sway.toFixed(1)}px) ` +
        `translateY(${((1 - shown) * -14 + Math.sin(time * 0.8) * 2).toFixed(1)}px) ` +
        `rotate(${(-1.1 + Math.sin(time * 0.55) * 0.35 + sway * 0.05).toFixed(2)}deg) ` +
        `scale(${(zoom * (1 + po * 0.15)).toFixed(3)})`
      hint.style.opacity = String(0.55 + 0.45 * Math.sin(time * 1.5))
      cv.style.filter = phase === 'open' ? `blur(${(easeIn(po) * 7).toFixed(2)}px)` : 'none'

      const fadeT = phase === 'open' ? (time - openedAt) * 1000 - OPEN_TIME : -1
      wrap.style.opacity = fadeT > 0 ? String(1 - clamp01(fadeT / FADE_TIME)) : '1'
      if (fadeT > FADE_TIME) {
        finished = true
        callbacks.current.onDone()
        return
      }
      frameId = requestAnimationFrame(frame)
    }
    frameId = requestAnimationFrame(frame)

    return () => {
      cancelAnimationFrame(frameId)
      wrap.removeEventListener('pointermove', onPointerMove)
      wrap.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('keydown', onKeyDown, true)
      gl?.getExtension('WEBGL_lose_context')?.loseContext()
      cv.remove()
      if (!finished) wrap.style.opacity = '1'
    }
  }, [])

  const touch = window.matchMedia('(pointer: coarse)').matches

  return (
    <div
      ref={wrapRef}
      className="curtain"
      role="button"
      tabIndex={0}
      aria-label={`${category.name}. Step through the curtain.`}
    >
      <div ref={plaqueRef} className="curtain__plaque" aria-hidden="true">
        <span className="curtain__numeral">{category.numeral}</span>
        <span className="curtain__name">{category.name}</span>
        <span className="nc-label curtain__subtitle">{category.subtitle}</span>
        <span className="curtain__divider">
          <span />
          <SpiderLily size={24} />
          <span />
        </span>
        <span ref={hintRef} className="curtain__hint">
          Stir the veil, then {touch ? 'tap' : 'click'} to step through
        </span>
      </div>
    </div>
  )
}