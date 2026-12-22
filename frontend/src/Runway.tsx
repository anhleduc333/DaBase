import { useEffect, useRef, useState } from 'react'
import { tiers, link, photo } from './wardrobe'
const step = (2 * Math.PI) / 3
export default function Runway({ blocked }: { blocked: boolean }) {
  const stage = useRef<HTMLDivElement>(null)
  const motion = useRef({
    position: 1,
    target: null as number | null,
    down: false,
    startX: 0,
    origin: 1,
    dragged: false,
    touch: false,
    until: 0,
  })
  const [paused, setPaused] = useState(
    () => matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  const [preview, setPreview] = useState(-1)
  const [tile, setTile] = useState(-1)
  function snapTo(index: number) {
    const m = motion.current
    m.target = index + 3 * Math.round((m.position - index) / 3)
    m.until = 3500
  }
  function move(d: number) {
    const m = motion.current
    setPreview(-1)
    m.target = Math.round(m.target ?? m.position) + d
    m.until = 3500
  }
  useEffect(() => {
    const root = stage.current!
    const items = Array.from(root.querySelectorAll<HTMLElement>('.pair'))
    const m = motion.current
    let last = performance.now(),
      frame = 0,
      visible = true
    const observer = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting
    })
    observer.observe(root)
    function tick(time: number) {
      const dt = Math.min(50, time - last)
      last = time
      frame = requestAnimationFrame(tick)
      if (!visible || blocked) return
      if (!m.down) {
        if (m.target !== null) {
          m.position += (m.target - m.position) * (1 - Math.exp(-dt / 120))
          if (
            Math.abs(m.target - m.position) < 0.001 ||
            matchMedia('(prefers-reduced-motion: reduce)').matches
          ) {
            m.position = m.target
            m.target = null
          }
        } else if (!paused && preview < 0 && (m.until -= dt) < 0)
          m.position += dt / 11500
      }
      const mobile = innerWidth < 740
      items.forEach((item, i) => {
        const angle = (i - m.position) * step
        const depth = Math.cos(angle)
        const size = (mobile ? 0.75 : 0.81) + (mobile ? 0.25 : 0.19) * depth
        item.style.filter =
          'blur(' +
          (i === preview ? 0 : Math.max(0, 0.55 - depth) * 0.48) +
          'px)'
        item.style.left = 50 + Math.sin(angle) * (mobile ? 53 : 36) + '%'
        item.style.top = 45 + depth * 5 + '%'
        item.style.zIndex = String(
          i === preview ? 60 : 25 + Math.round(depth * 20),
        )
        item.style.transform = 'translate(-50%,-50%) scale(' + size + ')'
      })
    }
    tick(last)
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
    }
  }, [preview, paused, blocked])
  return (
    <>
      <section
        className="orbit"
        aria-label="Bộ sưu tập"
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') move(1)
          if (e.key === 'ArrowLeft') move(-1)
          if (e.key === 'Escape') setPreview(-1)
        }}
      >
        <div
          className="stage"
          ref={stage}
          onPointerDown={(e) => {
            if (!e.isPrimary) return
            const m = motion.current
            Object.assign(m, {
              down: true,
              dragged: false,
              startX: e.clientX,
              origin: m.position,
              target: null,
              touch: e.pointerType !== 'mouse',
            })
          }}
          onPointerMove={(e) => {
            const m = motion.current
            if (!m.down || !e.isPrimary) return
            const dx = e.clientX - m.startX
            if (Math.abs(dx) > 6 || m.dragged) {
              e.currentTarget.setPointerCapture(e.pointerId)
              m.dragged = true
              setPreview(-1)
              m.position =
                m.origin - dx / (innerWidth * (innerWidth < 740 ? 0.5 : 0.32))
            }
          }}
          onPointerUp={() => {
            const m = motion.current
            m.down = false
            if (m.dragged) snapTo(Math.round(m.position))
          }}
          onPointerCancel={() => {
            motion.current.down = false
            setPreview(-1)
          }}
          onPointerLeave={() => {
            if (!motion.current.touch) {
              motion.current.down = false
              setPreview(-1)
            }
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setPreview(-1)
          }}
        >
          {tiers.map((t, i) => (
            <a
              className={'pair ' + (preview === i ? 'chosen' : '')}
              href={link(i)}
              key={t.name}
              draggable={false}
              aria-label={t.name + ' — ' + t.price}
              onPointerMove={(e) => {
                if (
                  e.pointerType === 'mouse' &&
                  !motion.current.down &&
                  (e.movementX || e.movementY)
                )
                  setPreview(i)
              }}
              onPointerLeave={(e) => {
                if (e.pointerType === 'mouse') setPreview(-1)
              }}
              onFocus={(e) => {
                if (e.currentTarget.matches(':focus-visible')) {
                  snapTo(i)
                  setPreview(i)
                }
              }}
              onBlur={() => setPreview(-1)}
              onClick={(e) => {
                const m = motion.current
                if (e.detail && m.dragged) {
                  e.preventDefault()
                  return
                }
                if (e.detail && m.touch && preview !== i) {
                  e.preventDefault()
                  snapTo(i)
                  setPreview(i)
                }
              }}
            >
              <img src={photo(i * 2)} alt="" draggable={false} />
              <img src={photo(i * 2 + 1)} alt="" draggable={false} />
              <span className="caption">
                {t.name}
                <small>{t.price} ↗</small>
              </span>
            </a>
          ))}
        </div>
        <div className="transport">
          <button aria-label="Trước" onClick={() => move(-1)}>
            ←
          </button>
          <button
            aria-label={paused ? 'Phát' : 'Tạm dừng'}
            onClick={() => setPaused(!paused)}
          >
            {paused ? '▷' : 'Ⅱ'}
          </button>
          <button aria-label="Sau" onClick={() => move(1)}>
            →
          </button>
        </div>
        <a className="down" href="#looks" aria-label="Xem bộ ảnh">
          ↓
        </a>
      </section>
      <section id="looks">
        {tiers.map((t, i) => (
          <a
            key={t.name}
            href={link(i)}
            className={tile === i ? 'reveal' : ''}
            onPointerDown={(e) => {
              motion.current.touch = e.pointerType !== 'mouse'
            }}
            onClick={(e) => {
              if (e.detail && motion.current.touch && tile !== i) {
                e.preventDefault()
                setTile(i)
              }
            }}
          >
            <img src={photo(i + 6)} alt="" loading="lazy" />
            <span className="caption">
              {t.name}
              <small>{t.price} ↗</small>
            </span>
          </a>
        ))}
      </section>
      <a className="campaign" href={link(2)}>
        <img src="/editorial/leather.webp" alt="" loading="lazy" />
        <span>
          Nocturne<small>Bộ sưu tập ↗</small>
        </span>
      </a>
    </>
  )
}
