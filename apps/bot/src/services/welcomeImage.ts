import { createCanvas, loadImage } from "@napi-rs/canvas"
import type { WelcomeLayout, WelcomeImageData } from "@feedy/shared"
import { resolveLayoutTemplate } from "@feedy/shared"
import { WELCOME_BACKGROUND_WIDTH, WELCOME_BACKGROUND_HEIGHT } from "@feedy/shared"

export async function generateWelcomeImage(data: WelcomeImageData): Promise<Buffer> {
  const canvas = createCanvas(WELCOME_BACKGROUND_WIDTH, WELCOME_BACKGROUND_HEIGHT)
  const ctx = canvas.getContext("2d")

  const layout = data.layout

  await renderBackground(ctx, layout)

  for (const el of layout.elements) {
    const px = (el.x / 100) * WELCOME_BACKGROUND_WIDTH
    const py = (el.y / 100) * WELCOME_BACKGROUND_HEIGHT

    if (el.type === "text") {
      renderText(ctx, el, px, py, data)
    } else if (el.type === "avatar") {
      await renderAvatar(ctx, el, px, py, data.avatarUrl)
    } else if (el.type === "shape") {
      renderShape(ctx, el, px, py)
    }
  }

  return canvas.toBuffer("image/png")
}

async function renderBackground(ctx: any, layout: WelcomeLayout) {
  const bg = layout.background

  if (bg.type === "solid") {
    ctx.fillStyle = bg.color ?? "#5865f2"
    ctx.fillRect(0, 0, WELCOME_BACKGROUND_WIDTH, WELCOME_BACKGROUND_HEIGHT)
  } else if (bg.type === "image" && bg.imageUrl) {
    try {
      const img = await loadImage(bg.imageUrl)
      ctx.drawImage(img, 0, 0, WELCOME_BACKGROUND_WIDTH, WELCOME_BACKGROUND_HEIGHT)
    } catch {
      fallbackGradient(ctx, bg)
    }
  } else {
    fallbackGradient(ctx, bg)
  }
}

function fallbackGradient(ctx: any, bg: { color?: string; colorEnd?: string }) {
  const gradient = ctx.createLinearGradient(0, 0, WELCOME_BACKGROUND_WIDTH, WELCOME_BACKGROUND_HEIGHT)
  gradient.addColorStop(0, bg.color ?? "#5865f2")
  gradient.addColorStop(1, bg.colorEnd ?? "#4752c4")
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, WELCOME_BACKGROUND_WIDTH, WELCOME_BACKGROUND_HEIGHT)
}

function renderText(ctx: any, el: any, px: number, py: number, data: WelcomeImageData) {
  const text = resolveLayoutTemplate(el.text ?? "", data)
  const fontSize = el.fontSize ?? 24
  const color = el.color ?? "#ffffff"
  const align = el.align ?? "center"
  const bold = el.bold ? "bold" : "normal"

  ctx.font = `${bold} ${fontSize}px sans-serif`
  ctx.textAlign = align
  ctx.fillStyle = color

  let x = px
  if (align === "center") x = px
  else if (align === "left") x = 0
  else x = WELCOME_BACKGROUND_WIDTH

  ctx.fillText(text, x, py)
}

async function renderAvatar(ctx: any, el: any, px: number, py: number, avatarUrl: string) {
  const size = el.size ?? 100
  const radius = el.borderRadius ?? size / 2
  const x = px - size / 2
  const y = py - size / 2

  ctx.save()
  ctx.beginPath()
  ctx.arc(x + size / 2, y + size / 2, radius, 0, Math.PI * 2)
  ctx.closePath()
  ctx.clip()

  try {
    const avatar = await loadImage(avatarUrl)
    ctx.drawImage(avatar, x, y, size, size)
  } catch {
    ctx.fillStyle = "#ffffff"
    ctx.fillRect(x, y, size, size)
  }
  ctx.restore()
}

function renderShape(ctx: any, el: any, px: number, py: number) {
  const w = el.width ?? 100
  const h = el.height ?? 100
  const color = el.bgColor ?? "#ffffff"
  const radius = el.borderRadius ?? 0

  ctx.fillStyle = color

  if (el.shapeType === "circle") {
    ctx.beginPath()
    ctx.arc(px, py, w / 2, 0, Math.PI * 2)
    ctx.fill()
  } else {
    if (radius > 0) {
      ctx.beginPath()
      ctx.moveTo(px + radius, py)
      ctx.lineTo(px + w - radius, py)
      ctx.quadraticCurveTo(px + w, py, px + w, py + radius)
      ctx.lineTo(px + w, py + h - radius)
      ctx.quadraticCurveTo(px + w, py + h, px + w - radius, py + h)
      ctx.lineTo(px + radius, py + h)
      ctx.quadraticCurveTo(px, py + h, px, py + h - radius)
      ctx.lineTo(px, py + radius)
      ctx.quadraticCurveTo(px, py, px + radius, py)
      ctx.closePath()
      ctx.fill()
    } else {
      ctx.fillRect(px, py, w, h)
    }
  }
}
