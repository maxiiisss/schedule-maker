"use client"

import { gsap } from "gsap"
import { Pause, Play } from "lucide-react"
import { useEffect, useRef, useState } from "react"

import { BOARDS } from "@/lib/account/calendar-boards"
import { nextSteps, type Piece } from "@/lib/account/calendar-motion"
import { resolveColor } from "@/lib/schedule/colors"
import { cn } from "@/lib/utils"

/** Blocks are faint outlines, and a little clearer while they move. */
const STILL = 0.4
const MOVING = 0.85

/**
 * A tilted week, drawn only with lines, whose blocks keep finding a new place. Only decoration: it
 * says nothing the forms need, so it is hidden from screen readers. It has a pause button because it
 * never ends by itself, and stays still for people who asked their device for less motion.
 */
export function MovingCalendar({ size, className }: { size: keyof typeof BOARDS; className?: string }) {
  const { days, rows, pieces: initial } = BOARDS[size]
  const area = useRef<HTMLDivElement>(null)
  const current = useRef<gsap.core.Timeline>(null)
  const pausedRef = useRef(false)
  const [paused, setPaused] = useState(false)

  useEffect(() => {
    const root = area.current
    if (!root) return
    const elements = new Map(
      [...root.querySelectorAll<HTMLElement>("[data-piece]")].map((element) => [element.dataset.piece!, element]),
    )
    const start = new Map(initial.map((piece) => [piece.id, piece]))
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)")
    let pieces: Piece[] = initial
    let resting = new Set<string>()

    // Movement is a transform measured from the starting place, which CSS sets in percentages.
    const place = (piece: Piece) => {
      const from = start.get(piece.id)!
      return {
        x: ((piece.x - from.x) * root.clientWidth) / (days * 2),
        y: ((piece.y - from.y) * root.clientHeight) / rows,
        width: `${(piece.w * 100) / (days * 2)}%`,
      }
    }

    const step = () => {
      const changes = nextSteps(pieces, { days, rows }, resting, 2, Math.random)
      const timeline = gsap.timeline({ paused: pausedRef.current, onComplete: step })
      changes.forEach((together, index) => {
        // Pieces of one step share timing and easing: that is what keeps their edges touching.
        const at = index * gsap.utils.random(0.12, 0.35)
        const duration = gsap.utils.random(0.8, 1.25)
        for (const piece of together) {
          const element = elements.get(piece.id)!
          timeline
            .to(element, { ...place(piece), duration, ease: "power3.inOut" }, at)
            .to(element, { opacity: MOVING, duration: duration * 0.4, ease: "power2.out" }, at)
            .to(element, { opacity: STILL, duration: duration * 0.5, ease: "power2.inOut" }, at + duration * 0.5)
        }
      })
      timeline.to({}, { duration: gsap.utils.random(0.1, 0.45) })
      const moved = changes.flat()
      resting = new Set(moved.map((piece) => piece.id))
      pieces = pieces.map((piece) => moved.find((to) => to.id === piece.id) ?? piece)
      current.current = timeline
    }

    const stop = () => {
      current.current?.kill()
      current.current = null
    }
    /** Leaves every piece where it is heading and goes on from there. */
    const restart = () => {
      stop()
      for (const piece of pieces) gsap.set(elements.get(piece.id)!, { ...place(piece), opacity: STILL })
      // A size of zero means that this calendar is hidden on this screen.
      if (root.clientWidth > 0 && !reduced.matches) step()
    }

    // Also runs once at the beginning.
    const observer = new ResizeObserver(restart)
    observer.observe(root)
    reduced.addEventListener("change", restart)
    return () => {
      observer.disconnect()
      reduced.removeEventListener("change", restart)
      stop()
      for (const piece of initial) gsap.set(elements.get(piece.id)!, place(piece))
    }
  }, [days, rows, initial])

  const toggle = () => {
    pausedRef.current = !paused
    setPaused(!paused)
    current.current?.paused(!paused)
  }

  return (
    <div className={cn("relative overflow-hidden", className)}>
      {/* Larger than its frame, so the tilt never shows a corner and the week goes on past the edges. */}
      <div aria-hidden className="absolute -inset-x-[18%] -inset-y-[24%] -rotate-12">
        <div ref={area} className="relative size-full contain-strict">
          <div className="absolute inset-0 grid divide-x opacity-60" style={{ gridTemplateColumns: `repeat(${days}, 1fr)` }}>
            {Array.from({ length: days }, (_, day) => (
              <div key={day} className="grid divide-y" style={{ gridTemplateRows: `repeat(${rows}, 1fr)` }}>
                {Array.from({ length: rows }, (_, row) => (
                  <span key={row} />
                ))}
              </div>
            ))}
          </div>
          {initial.map((piece) => (
            <div
              key={piece.id}
              data-piece={piece.id}
              className="absolute p-1 lg:p-1.5"
              style={{
                left: `${(piece.x * 100) / (days * 2)}%`,
                top: `${(piece.y * 100) / rows}%`,
                width: `${(piece.w * 100) / (days * 2)}%`,
                height: `${(piece.h * 100) / rows}%`,
                opacity: STILL,
              }}
            >
              <div className="size-full rounded-lg border-[1.5px] lg:rounded-xl" style={{ borderColor: resolveColor(piece.colorId).hex }} />
            </div>
          ))}
        </div>
      </div>
      {/* Melts the edges into the page. A mask would look the same, but it is redrawn on every frame. */}
      <div
        aria-hidden
        className="absolute inset-0 bg-linear-to-t from-background to-transparent to-60% lg:bg-linear-to-r lg:to-35%"
      />
      <button
        type="button"
        onClick={toggle}
        aria-label={paused ? "Reanudar la animación" : "Pausar la animación"}
        className="absolute bottom-1 right-1 z-10 grid size-11 place-items-center rounded-full text-muted-foreground transition-[color,scale] hover:text-foreground active:scale-[0.96] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring motion-reduce:hidden"
      >
        <span className="grid size-8 place-items-center rounded-full bg-background/70">
          {[Pause, Play].map((Icon, index) => (
            <Icon
              key={index}
              aria-hidden
              className={cn(
                "col-start-1 row-start-1 size-3.5 transition-[opacity,scale,filter] duration-300 ease-[cubic-bezier(0.2,0,0,1)]",
                paused !== (index === 1) && "scale-25 opacity-0 blur-xs",
              )}
            />
          ))}
        </span>
      </button>
    </div>
  )
}
