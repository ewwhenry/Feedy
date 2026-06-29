import { createCanvas, loadImage } from "@napi-rs/canvas"

const GRID_SIZE = 800
const CELL_SIZE = GRID_SIZE / 2

export async function createPostGrid(imageUrls: string[]): Promise<Buffer | null> {
  const urls = imageUrls.slice(0, 4)

  const canvas = createCanvas(GRID_SIZE, GRID_SIZE)
  const ctx = canvas.getContext("2d")

  for (let i = 0; i < urls.length; i++) {
    try {
      const response = await fetch(urls[i])
      if (!response.ok) continue

      const buf = Buffer.from(await response.arrayBuffer())
      const img = await loadImage(buf)

      const col = i % 2
      const row = Math.floor(i / 2)
      ctx.drawImage(img, col * CELL_SIZE, row * CELL_SIZE, CELL_SIZE, CELL_SIZE)
    } catch (err) {
      console.error(`[GRID] Failed to load image ${i}:`, String(err))
      const col = i % 2
      const row = Math.floor(i / 2)
      ctx.fillStyle = "#333333"
      ctx.fillRect(col * CELL_SIZE, row * CELL_SIZE, CELL_SIZE, CELL_SIZE)
      ctx.fillStyle = "#666666"
      ctx.font = "24px sans-serif"
      ctx.textAlign = "center"
      ctx.fillText("Failed to load", col * CELL_SIZE + CELL_SIZE / 2, row * CELL_SIZE + CELL_SIZE / 2)
    }
  }

  return canvas.toBuffer("image/png")
}
