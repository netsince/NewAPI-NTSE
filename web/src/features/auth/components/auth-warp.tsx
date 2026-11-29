/*
Copyright (C) 2023-2026 QuantumNous

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU Affero General Public License as
published by the Free Software Foundation, either version 3 of the
License, or (at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
GNU Affero General Public License for more details.

You should have received a copy of the GNU Affero General Public License
along with this program. If not, see <https://www.gnu.org/licenses/>.

For commercial licensing, please contact support@quantumnous.com
*/
import { useEffect, useRef } from 'react'

/**
 * Warp starfield.
 *
 * Stars live in a normalised 3D box and are projected with a focal length, so
 * each one keeps a fixed direction and simply accelerates as it approaches the
 * camera. Drawing the segment between the previous and current projection turns
 * that motion into a streak; the faster the field moves, the longer the streak.
 *
 * Every `JUMP_INTERVAL_MS` the field makes a jump to light speed: speed ramps up
 * and decays, which is the moment the panel reads as "warp" rather than drift.
 * With reduced motion it paints one static field and never schedules a frame.
 */
const JUMP_INTERVAL_MS = 9000
const JUMP_DECAY_MS = 950
const DRIFT_SPEED = 0.00035
const WARP_SPEED = 0.0062
const AREA_PER_STAR = 1900
const MAX_STARS = 340

interface Star {
  x: number
  y: number
  z: number
  previousZ: number
  accent: boolean
}

export function AuthWarp({ className }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const context = canvas.getContext('2d')
    if (!context) return

    const reduceMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches

    let width = 0
    let height = 0
    let stars: Star[] = []
    let frame = 0
    let color = 'currentColor'
    let accent = 'currentColor'
    let jump = 0
    let nextJump = 0
    let lastFrame = 0

    const seedStar = (star: Star, atFarPlane: boolean) => {
      // Uniform direction on the unit square, depth in (0, 1].
      star.x = (Math.random() - 0.5) * 2
      star.y = (Math.random() - 0.5) * 2
      star.z = atFarPlane ? 1 : 0.02 + Math.random() * 0.98
      star.previousZ = star.z
      // A fifth of the field carries the accent colour so the streaks read as
      // a mix of white and brand blue instead of one flat hue.
      star.accent = Math.random() < 0.2
    }

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      width = rect.width
      height = rect.height
      canvas.width = Math.max(1, Math.round(width * dpr))
      canvas.height = Math.max(1, Math.round(height * dpr))
      context.setTransform(dpr, 0, 0, dpr, 0, 0)
      const styles = getComputedStyle(canvas)
      color = styles.color || 'currentColor'
      // `--primary` is a theme token, so the accent follows the active theme.
      accent = styles.getPropertyValue('--primary').trim() || color

      const count = Math.round(
        Math.min(MAX_STARS, (width * height) / AREA_PER_STAR)
      )
      stars = Array.from({ length: count }, () => {
        const star: Star = { x: 0, y: 0, z: 1, previousZ: 1, accent: false }
        seedStar(star, false)
        return star
      })
    }

    const paint = (deltaMs: number) => {
      const centerX = width / 2
      const centerY = height / 2
      // Half the long edge: a star at z = 1 lands within the panel, and
    // only starts leaving it as it gets close to the camera.
    const focal = Math.max(width, height) * 0.52

      const eased = jump * jump
      const speed = DRIFT_SPEED + (WARP_SPEED - DRIFT_SPEED) * eased
      const travel = speed * deltaMs

      context.clearRect(0, 0, width, height)
      context.strokeStyle = color
      context.lineCap = 'round'

      for (const star of stars) {
        star.previousZ = star.z
        star.z -= travel

        if (star.z <= 0.02) {
          seedStar(star, true)
          continue
        }

        const nextX = centerX + (star.x / star.z) * focal
        const nextY = centerY + (star.y / star.z) * focal
        const prevX = centerX + (star.x / star.previousZ) * focal
        const prevY = centerY + (star.y / star.previousZ) * focal

        // Ignore stars that left the panel; the projection blows up near z = 0.
        if (
          nextX < -80 ||
          nextX > width + 80 ||
          nextY < -80 ||
          nextY > height + 80
        ) {
          seedStar(star, true)
          continue
        }

        const depth = 1 - star.z
        context.strokeStyle = star.accent ? accent : color
        context.globalAlpha = Math.min(1, depth * 2.2) * (0.72 + eased * 0.28)
        context.lineWidth = 0.8 + depth * 2.4 + eased * 1.8
        context.beginPath()
        context.moveTo(prevX, prevY)
        context.lineTo(nextX, nextY)
        context.stroke()
      }

      // Core flash on the jump: a radial bloom that fades with it.
      if (eased > 0.02) {
        const radius = Math.min(width, height) * 0.45
        const bloom = context.createRadialGradient(
          centerX,
          centerY,
          0,
          centerX,
          centerY,
          radius
        )
        bloom.addColorStop(0, accent)
        bloom.addColorStop(1, 'transparent')
        context.globalAlpha = eased * 0.22
        context.fillStyle = bloom
        context.fillRect(0, 0, width, height)
      }

      context.globalAlpha = 1
    }

    const loop = (now: number) => {
      const deltaMs = lastFrame ? Math.min(48, now - lastFrame) : 16
      lastFrame = now

      if (now >= nextJump) {
        jump = 1
        nextJump = now + JUMP_INTERVAL_MS
      } else {
        jump = Math.max(0, jump - deltaMs / JUMP_DECAY_MS)
      }

      paint(deltaMs)
      frame = window.requestAnimationFrame(loop)
    }

    resize()

    // One static field: same geometry, no streaks, no loop.
    const paintStatic = () => {
      const centerX = width / 2
      const centerY = height / 2
      // Half the long edge: a star at z = 1 lands within the panel, and
      // only starts leaving it as it gets close to the camera.
      const focal = Math.max(width, height) * 0.52
      context.clearRect(0, 0, width, height)
      context.fillStyle = color
      for (const star of stars) {
        const x = centerX + (star.x / star.z) * focal
        const y = centerY + (star.y / star.z) * focal
        if (x < 0 || x > width || y < 0 || y > height) continue
        context.globalAlpha = Math.min(1, (1 - star.z) * 1.6) * 0.8
        context.beginPath()
        context.arc(x, y, 0.8 + (1 - star.z) * 1.6, 0, Math.PI * 2)
        context.fill()
      }
      context.globalAlpha = 1
    }

    if (reduceMotion) {
      paintStatic()
    } else {
      nextJump = performance.now() + 2600
      frame = window.requestAnimationFrame(loop)
    }

    const observer = new ResizeObserver(() => {
      resize()
      // Resizing wipes the backing store, so the static field has to be
      // repainted; clearing alone would leave an empty canvas.
      if (reduceMotion) paintStatic()
    })
    observer.observe(canvas)

    return () => {
      window.cancelAnimationFrame(frame)
      observer.disconnect()
    }
  }, [])

  return <canvas ref={canvasRef} aria-hidden className={className} />
}
