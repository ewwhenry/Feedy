"use client"

import { useEffect, useRef, useCallback, useState } from "react"

const W = 800
const H = 400

export interface WelcomeElement {
  id: string
  type: "text" | "avatar" | "shape"
  x: number
  y: number
  text?: string
  fontSize?: number
  color?: string
  align?: "left" | "center" | "right"
  bold?: boolean
  size?: number
  borderRadius?: number
  shapeType?: "rect" | "circle"
  width?: number
  height?: number
  bgColor?: string
}

export interface WelcomeLayoutData {
  background: {
    type: "gradient" | "solid" | "image"
    color?: string
    colorEnd?: string
    imageUrl?: string
  }
  elements: WelcomeElement[]
}

export function resolveTemplate(text: string, username: string, guildName: string, memberCount: number): string {
  return text
    .replace(/{username}/g, username)
    .replace(/{guildName}/g, guildName)
    .replace(/{memberCount}/g, String(memberCount))
}

const imageCache = new Map<string, HTMLImageElement>()

function loadImageCached(src: string): Promise<HTMLImageElement> {
  const cached = imageCache.get(src)
  if (cached && cached.complete) return Promise.resolve(cached)
  return new Promise((resolve) => {
    const img = new Image()
    img.crossOrigin = "anonymous"
    img.onload = () => { imageCache.set(src, img); resolve(img) }
    img.onerror = () => resolve(img)
    img.src = src
  })
}

export async function drawWelcomePreview(
  ctx: CanvasRenderingContext2D,
  layout: WelcomeLayoutData,
  avatarUrl: string,
  username: string,
  guildName: string,
  memberCount: number,
) {
  ctx.clearRect(0, 0, W, H)

  const bg = layout.background
  if (bg.type === "solid") {
    ctx.fillStyle = bg.color ?? "#5865f2"
    ctx.fillRect(0, 0, W, H)
  } else if (bg.type === "image" && bg.imageUrl) {
    try {
      const img = await loadImageCached(bg.imageUrl)
      if (img.complete) ctx.drawImage(img, 0, 0, W, H)
      else fallbackGradient(ctx, bg.color, bg.colorEnd)
    } catch {
      fallbackGradient(ctx, bg.color, bg.colorEnd)
    }
  } else {
    fallbackGradient(ctx, bg.color, bg.colorEnd)
  }

  let avatarImg: HTMLImageElement | null = null
  try {
    avatarImg = await loadImageCached(avatarUrl)
  } catch {}

  for (const el of layout.elements) {
    const px = (el.x / 100) * W
    const py = (el.y / 100) * H

    if (el.type === "text") {
      const text = resolveTemplate(el.text ?? "", username, guildName, memberCount)
      const fontSize = el.fontSize ?? 24
      const bold = el.bold ? "bold" : "normal"
      ctx.font = `${bold} ${fontSize}px sans-serif`
      ctx.textAlign = el.align ?? "center"
      ctx.fillStyle = el.color ?? "#ffffff"

      let x = px
      if (el.align === "left") x = 0
      else if (el.align === "right") x = W

      ctx.fillText(text, x, py)
    } else if (el.type === "avatar") {
      const size = el.size ?? 100
      const radius = el.borderRadius ?? size / 2
      const x = px - size / 2
      const y = py - size / 2

      ctx.save()
      ctx.beginPath()
      ctx.arc(x + size / 2, y + size / 2, radius, 0, Math.PI * 2)
      ctx.clip()

      if (avatarImg?.complete) {
        ctx.drawImage(avatarImg, x, y, size, size)
      } else {
        ctx.fillStyle = "#ffffff"
        ctx.fillRect(x, y, size, size)
      }
      ctx.restore()
    } else if (el.type === "shape") {
      const w = el.width ?? 100
      const h = el.height ?? 100
      ctx.fillStyle = el.bgColor ?? "#ffffff"
      if (el.shapeType === "circle") {
        ctx.beginPath()
        ctx.arc(px, py, w / 2, 0, Math.PI * 2)
        ctx.fill()
      } else {
        ctx.fillRect(px, py, w, h)
      }
    }
  }
}

function fallbackGradient(ctx: CanvasRenderingContext2D, c1?: string, c2?: string) {
  const gradient = ctx.createLinearGradient(0, 0, W, H)
  gradient.addColorStop(0, c1 ?? "#5865f2")
  gradient.addColorStop(1, c2 ?? "#4752c4")
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, W, H)
}

interface Props {
  layout: WelcomeLayoutData
  avatarUrl: string
  username: string
  guildName: string
  memberCount: number
  onChange: (layout: WelcomeLayoutData) => void
}

export function WelcomeEditor({ layout, avatarUrl, username, guildName, memberCount, onChange }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return
    drawWelcomePreview(ctx, layout, avatarUrl, username, guildName, memberCount)
  }, [layout, avatarUrl, username, guildName, memberCount])

  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [dragIdx, setDragIdx] = useState<number | null>(null)

  const updateBg = useCallback((patch: Partial<WelcomeLayoutData["background"]>) => {
    onChange({ ...layout, background: { ...layout.background, ...patch } })
  }, [layout, onChange])

  const updateElement = useCallback((id: string, patch: Partial<WelcomeElement>) => {
    onChange({
      ...layout,
      elements: layout.elements.map((e) => (e.id === id ? { ...e, ...patch } : e)),
    })
  }, [layout, onChange])

  const removeElement = useCallback((id: string) => {
    onChange({ ...layout, elements: layout.elements.filter((e) => e.id !== id) })
  }, [layout, onChange])

  const moveElement = useCallback((fromIdx: number, toIdx: number) => {
    const els = [...layout.elements]
    const [moved] = els.splice(fromIdx, 1)
    els.splice(toIdx, 0, moved)
    onChange({ ...layout, elements: els })
  }, [layout, onChange])

  const addElement = useCallback((type: "text" | "avatar" | "shape") => {
    const newEl: WelcomeElement = {
      id: `${type}_${Date.now()}`,
      type,
      x: 50,
      y: 50,
      text: type === "text" ? "New Text" : undefined,
      fontSize: type === "text" ? 24 : undefined,
      color: "#ffffff",
      align: "center",
      size: type === "avatar" ? 80 : undefined,
      borderRadius: type === "avatar" ? 40 : undefined,
      shapeType: type === "shape" ? "rect" : undefined,
      width: type === "shape" ? 200 : undefined,
      height: type === "shape" ? 40 : undefined,
      bgColor: type === "shape" ? "rgba(255,255,255,0.2)" : undefined,
    }
    onChange({ ...layout, elements: [...layout.elements, newEl] })
  }, [layout, onChange])

  const selected = layout.elements.find((e) => e.id === selectedId)

  return (
    <div style={{ display: "flex", gap: "1.5rem", flexWrap: "wrap" }}>
      <div>
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          style={{ width: 400, height: 200, borderRadius: 8, border: "1px solid #3a3a44", cursor: "crosshair" }}
          onClick={(e) => {
            const rect = canvasRef.current!.getBoundingClientRect()
            const mx = ((e.clientX - rect.left) / rect.width) * 100
            const my = ((e.clientY - rect.top) / rect.height) * 100
            const clicked = [...layout.elements].reverse().find((el) => {
              const ex = (el.x / 100) * 100
              const ey = (el.y / 100) * 100
              return Math.abs(mx - ex) < 10 && Math.abs(my - ey) < 10
            })
            setSelectedId(clicked?.id ?? null)
          }}
        />
        <div style={{ display: "flex", gap: "0.5rem", marginTop: "0.5rem" }}>
          <button onClick={() => addElement("text")} style={smallBtn}>+ Text</button>
          <button onClick={() => addElement("avatar")} style={smallBtn}>+ Avatar</button>
          <button onClick={() => addElement("shape")} style={smallBtn}>+ Shape</button>
        </div>
      </div>

      <div style={{ flex: 1, minWidth: 280 }}>
        <h3 style={{ color: "#e0e0e0", fontSize: "0.9rem", margin: "0 0 0.75rem 0" }}>Background</h3>
        <select
          value={layout.background.type}
          onChange={(e) => updateBg({ type: e.target.value as any })}
          style={selectStyle}
        >
          <option value="gradient">Gradient</option>
          <option value="solid">Solid</option>
          <option value="image">Image URL</option>
        </select>

        {layout.background.type === "gradient" && (
          <div style={{ display: "flex", gap: "0.75rem", marginTop: "0.5rem" }}>
            <ColorInput label="Start" value={layout.background.color ?? "#5865f2"} onChange={(v) => updateBg({ color: v })} />
            <ColorInput label="End" value={layout.background.colorEnd ?? "#4752c4"} onChange={(v) => updateBg({ colorEnd: v })} />
          </div>
        )}
        {layout.background.type === "solid" && (
          <div style={{ marginTop: "0.5rem" }}>
            <ColorInput label="Color" value={layout.background.color ?? "#5865f2"} onChange={(v) => updateBg({ color: v })} />
          </div>
        )}
        {layout.background.type === "image" && (
          <input
            style={{ ...inputStyle, marginTop: "0.5rem", width: "100%" }}
            value={layout.background.imageUrl ?? ""}
            onChange={(e) => updateBg({ imageUrl: e.target.value || undefined })}
            placeholder="https://example.com/bg.jpg"
          />
        )}

        <h3 style={{ color: "#e0e0e0", fontSize: "0.9rem", margin: "1rem 0 0.5rem 0" }}>
          Elements <span style={{ color: "#a0a0b0", fontWeight: 400, fontSize: "0.8rem" }}>(drag to reorder)</span>
        </h3>
        <div style={{ display: "flex", flexDirection: "column", gap: "0.35rem" }}>
          {layout.elements.map((el, idx) => (
            <div
              key={el.id}
              draggable
              onClick={() => setSelectedId(el.id)}
              onDragStart={() => setDragIdx(idx)}
              onDragOver={(e) => {
                e.preventDefault()
                if (dragIdx === null || dragIdx === idx) return
                moveElement(dragIdx, idx)
                setDragIdx(idx)
              }}
              onDragEnd={() => setDragIdx(null)}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "0.4rem 0.6rem",
                borderRadius: 6,
                cursor: "grab",
                background: selectedId === el.id ? "#313338" : "#2b2d31",
                border: selectedId === el.id ? "1px solid #5865f2" : "1px solid transparent",
                opacity: dragIdx === idx ? 0.4 : 1,
                transition: "opacity 0.15s",
              }}
            >
              <span style={{ color: "#e0e0e0", fontSize: "0.85rem", display: "flex", alignItems: "center", gap: "0.4rem" }}>
                <span style={{ color: "#5865f2", fontSize: "0.7rem" }}>⠿</span>
                <span style={{ color: "#5865f2" }}>{el.type === "text" ? "T" : el.type === "avatar" ? "◎" : "▬"}</span>
                {el.text ?? el.type}
              </span>
              <button
                onClick={(e) => { e.stopPropagation(); removeElement(el.id) }}
                style={{ background: "none", border: "none", color: "#ed4245", cursor: "pointer", fontSize: "0.8rem" }}
              >
                ✕
              </button>
            </div>
          ))}
        </div>

        {selected && (
          <div style={{ marginTop: "1rem", padding: "0.75rem", background: "#2b2d31", borderRadius: 8, border: "1px solid #3a3a44" }}>
            <h4 style={{ color: "#e0e0e0", fontSize: "0.85rem", margin: "0 0 0.5rem 0" }}>
              {selected.type === "text" ? "Text" : selected.type === "avatar" ? "Avatar" : "Shape"}
            </h4>

            <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
              <SliderInput label="X %" value={selected.x} min={0} max={100} onChange={(v) => updateElement(selected.id, { x: v })} />
              <SliderInput label="Y %" value={selected.y} min={0} max={100} onChange={(v) => updateElement(selected.id, { y: v })} />
            </div>

            {selected.type === "text" && (
              <>
                <div style={{ marginTop: "0.5rem" }}>
                  <label style={labelStyle}>Text</label>
                  <input style={inputStyle} value={selected.text ?? ""} onChange={(e) => updateElement(selected.id, { text: e.target.value })} placeholder='Use {username}, {guildName}, {memberCount}' />
                </div>
                <div style={{ display: "flex", gap: "0.75rem", marginTop: "0.5rem", flexWrap: "wrap" }}>
                  <SliderInput label="Size" value={selected.fontSize ?? 24} min={8} max={72} onChange={(v) => updateElement(selected.id, { fontSize: v })} />
                  <ColorInput label="Color" value={selected.color ?? "#ffffff"} onChange={(v) => updateElement(selected.id, { color: v })} />
                </div>
                <div style={{ display: "flex", gap: "0.5rem", marginTop: "0.5rem", alignItems: "center" }}>
                  <select value={selected.align ?? "center"} onChange={(e) => updateElement(selected.id, { align: e.target.value as any })} style={selectStyle}>
                    <option value="left">Left</option>
                    <option value="center">Center</option>
                    <option value="right">Right</option>
                  </select>
                  <label style={{ ...labelStyle, display: "flex", alignItems: "center", gap: "0.3rem" }}>
                    <input type="checkbox" checked={selected.bold ?? false} onChange={(e) => updateElement(selected.id, { bold: e.target.checked })} />
                    Bold
                  </label>
                </div>
              </>
            )}

            {selected.type === "avatar" && (
              <div style={{ display: "flex", gap: "0.75rem", marginTop: "0.5rem", flexWrap: "wrap" }}>
                <SliderInput label="Size" value={selected.size ?? 80} min={20} max={200} onChange={(v) => updateElement(selected.id, { size: v })} />
                <SliderInput label="Radius" value={selected.borderRadius ?? 40} min={0} max={100} onChange={(v) => updateElement(selected.id, { borderRadius: v })} />
              </div>
            )}

            {selected.type === "shape" && (
              <div style={{ display: "flex", gap: "0.75rem", marginTop: "0.5rem", flexWrap: "wrap" }}>
                <SliderInput label="Width" value={selected.width ?? 100} min={10} max={400} onChange={(v) => updateElement(selected.id, { width: v })} />
                <SliderInput label="Height" value={selected.height ?? 40} min={10} max={200} onChange={(v) => updateElement(selected.id, { height: v })} />
                <ColorInput label="Color" value={selected.bgColor ?? "#ffffff"} onChange={(v) => updateElement(selected.id, { bgColor: v })} />
                <select value={selected.shapeType ?? "rect"} onChange={(e) => updateElement(selected.id, { shapeType: e.target.value as any })} style={selectStyle}>
                  <option value="rect">Rectangle</option>
                  <option value="circle">Circle</option>
                </select>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

function SliderInput({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (v: number) => void }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "0.15rem" }}>
      <label style={labelStyle}>{label}</label>
      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
        <input type="range" min={min} max={max} value={value} onChange={(e) => onChange(Number(e.target.value))} style={{ width: 100 }} />
        <span style={{ color: "#a0a0b0", fontSize: "0.8rem", width: 30, textAlign: "right" }}>{value}</span>
      </div>
    </div>
  )
}

function ColorInput({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "0.15rem" }}>
      <label style={labelStyle}>{label}</label>
      <div style={{ display: "flex", gap: "0.3rem", alignItems: "center" }}>
        <input type="color" value={value} onChange={(e) => onChange(e.target.value)} style={{ width: 32, height: 32, padding: 0, border: "2px solid #3a3a44", borderRadius: 4, cursor: "pointer", background: "none" }} />
        <input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          style={{ ...inputStyle, width: 90, fontFamily: "monospace", fontSize: "0.8rem" }}
        />
      </div>
    </div>
  )
}

const labelStyle: React.CSSProperties = { color: "#a0a0b0", fontSize: "0.8rem", fontWeight: 500 }
const inputStyle: React.CSSProperties = { padding: "0.4rem 0.5rem", border: "1px solid #3a3a44", borderRadius: 6, background: "#1e1e2e", color: "#e0e0e0", fontSize: "0.85rem", outline: "none" }
const selectStyle: React.CSSProperties = { ...inputStyle, cursor: "pointer" }
const smallBtn: React.CSSProperties = { padding: "0.3rem 0.6rem", background: "#2b2d31", color: "#e0e0e0", border: "1px solid #3a3a44", borderRadius: 6, cursor: "pointer", fontSize: "0.8rem" }
