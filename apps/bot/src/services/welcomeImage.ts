import { createCanvas, loadImage } from "@napi-rs/canvas"
import type { WelcomeImageData } from "@feedy/shared"
import { WELCOME_BACKGROUND_WIDTH, WELCOME_BACKGROUND_HEIGHT } from "@feedy/shared"

export async function generateWelcomeImage(data: WelcomeImageData): Promise<Buffer> {
  const canvas = createCanvas(WELCOME_BACKGROUND_WIDTH, WELCOME_BACKGROUND_HEIGHT)
  const ctx = canvas.getContext("2d")

  const gradient = ctx.createLinearGradient(0, 0, WELCOME_BACKGROUND_WIDTH, WELCOME_BACKGROUND_HEIGHT)
  gradient.addColorStop(0, "#5865f2")
  gradient.addColorStop(1, "#4752c4")
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, WELCOME_BACKGROUND_WIDTH, WELCOME_BACKGROUND_HEIGHT)

  const imageSize = 128
  const imageX = (WELCOME_BACKGROUND_WIDTH - imageSize) / 2
  const imageY = 60

  ctx.save()
  ctx.beginPath()
  ctx.arc(imageX + imageSize / 2, imageY + imageSize / 2, imageSize / 2, 0, Math.PI * 2)
  ctx.closePath()
  ctx.clip()

  try {
    const avatar = await loadImage(data.avatarUrl)
    ctx.drawImage(avatar, imageX, imageY, imageSize, imageSize)
  } catch {
    ctx.fillStyle = "#ffffff"
    ctx.fillRect(imageX, imageY, imageSize, imageSize)
  }
  ctx.restore()

  ctx.fillStyle = "#ffffff"
  ctx.font = "bold 36px sans-serif"
  ctx.textAlign = "center"
  ctx.fillText(`Welcome, ${data.username}!`, WELCOME_BACKGROUND_WIDTH / 2, imageY + imageSize + 50)

  ctx.font = "24px sans-serif"
  ctx.fillStyle = "#e0e0e0"
  ctx.fillText(`You're the #${data.memberCount} member of`, WELCOME_BACKGROUND_WIDTH / 2, imageY + imageSize + 90)
  ctx.fillText(data.guildName, WELCOME_BACKGROUND_WIDTH / 2, imageY + imageSize + 125)

  return canvas.toBuffer("image/png")
}
