import puppeteer, { Browser } from "puppeteer"

interface InstagramPost {
  id: string
  shortcode: string
  caption: string
  imageUrl: string
  timestamp: string
  likes: number
  comments: number
}

interface InstagramHighlight {
  id: string
  title: string
  coverUrl: string
}

export class InstagramService {
  private browser: Browser | null = null
  private browserPromise: Promise<Browser> | null = null

  private async getBrowser(): Promise<Browser> {
    if (this.browser) return this.browser
    if (!this.browserPromise) {
      this.browserPromise = puppeteer.launch({
        headless: true,
        args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage"],
      })
    }
    this.browser = await this.browserPromise
    return this.browser
  }

  getUserInfo(username: string): { id: string; username: string; fullName: string; profilePicUrl: string } {
    return {
      id: username,
      username,
      fullName: username,
      profilePicUrl: `https://www.instagram.com/${username}/`,
    }
  }

  async getUserPosts(username: string, sinceId?: string): Promise<InstagramPost[]> {
    const browser = await this.getBrowser()
    const page = await browser.newPage()

    try {
      await page.setUserAgent(
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36",
      )

      const responsePromise = page.waitForResponse(
        (res) => res.url().includes("web_profile_info"),
        { timeout: 30000 },
      ).catch(() => null)

      await page.goto(`https://www.instagram.com/${encodeURIComponent(username)}/`, {
        waitUntil: "networkidle2",
        timeout: 45000,
      })

      await this.sleep(3000)

      let posts: InstagramPost[] = []

      const apiResponse = await responsePromise
      if (apiResponse) {
        posts = await this.extractFromApiResponse(apiResponse)
      }

      if (posts.length === 0) {
        posts = await this.extractFromDOM(page)
      }

      if (sinceId) {
        const idx = posts.findIndex((p) => p.id === sinceId)
        if (idx !== -1) {
          return posts.slice(0, idx).slice(0, 5)
        }
      }

      return posts.slice(0, 5)
    } catch (err) {
      console.error("[INSTAGRAM] getUserPosts failed:", String(err))
      return []
    } finally {
      await page.close()
    }
  }

  private async extractFromApiResponse(response: any): Promise<InstagramPost[]> {
    try {
      const json = await response.json()
      const user = json?.data?.user
      if (!user) return []

      const edges = user.edge_owner_to_timeline_media?.edges ?? []

      return edges.map(({ node }: any) => ({
        id: node.id ?? node.shortcode,
        shortcode: node.shortcode,
        caption: node.edge_media_to_caption?.edges?.[0]?.node?.text ?? "",
        imageUrl: node.display_url ?? "",
        timestamp: new Date((node.taken_at_timestamp ?? Date.now()) * 1000).toISOString(),
        likes: node.edge_liked_by?.count ?? node.edge_media_preview_like?.count ?? 0,
        comments: node.edge_media_to_comment?.count ?? 0,
      }))
    } catch {
      return []
    }
  }

  private async extractFromDOM(page: any): Promise<InstagramPost[]> {
    try {
      return await page.evaluate(() => {
        const links = document.querySelectorAll('a[href*="/p/"]')
        const seen = new Set<string>()
        const posts: InstagramPost[] = []

        for (const link of links) {
          const href = (link as HTMLAnchorElement).href
          const match = href.match(/\/p\/([^/?#]+)/)
          if (!match || seen.has(match[1])) continue
          seen.add(match[1])

          const img = link.querySelector("img")
          posts.push({
            id: match[1],
            shortcode: match[1],
            caption: img?.alt ?? "",
            imageUrl: img?.src ?? "",
            timestamp: new Date().toISOString(),
            likes: 0,
            comments: 0,
          })

          if (posts.length >= 5) break
        }

        return posts
      })
    } catch {
      return []
    }
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms))
  }

  async getUserHighlights(username: string): Promise<InstagramHighlight[]> {
    const browser = await this.getBrowser()
    const page = await browser.newPage()

    try {
      await page.setUserAgent(
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36",
      )

      const responsePromise = page.waitForResponse(
        (res) => res.url().includes("web_profile_info"),
        { timeout: 30000 },
      ).catch(() => null)

      await page.goto(`https://www.instagram.com/${encodeURIComponent(username)}/`, {
        waitUntil: "networkidle2",
        timeout: 45000,
      })

      await this.sleep(3000)

      const apiResponse = await responsePromise
      if (apiResponse) {
        const highlights = await this.extractHighlightsFromApiResponse(apiResponse)
        if (highlights.length > 0) return highlights
      }

      return this.extractHighlightsFromDOM(page)
    } catch (err) {
      console.error("[INSTAGRAM] getUserHighlights failed:", String(err))
      return []
    } finally {
      await page.close()
    }
  }

  private async extractHighlightsFromApiResponse(response: any): Promise<InstagramHighlight[]> {
    try {
      const json = await response.json()
      const user = json?.data?.user
      if (!user) return []

      const edges = user.edge_highlight_reels?.edges ?? []

      return edges.map(({ node }: any) => ({
        id: node.id,
        title: node.title ?? "",
        coverUrl: node.cover_media?.cropped_image_version?.url ?? node.cover_media?.thumbnail?.url ?? "",
      }))
    } catch {
      return []
    }
  }

  private async extractHighlightsFromDOM(page: any): Promise<InstagramHighlight[]> {
    try {
      const highlights: InstagramHighlight[] = await page.evaluate(() => {
        const links = document.querySelectorAll('a[href*="/stories/highlights/"]')
        const seen = new Set<string>()
        const result: InstagramHighlight[] = []

        for (const link of links) {
          const href = (link as HTMLAnchorElement).href
          const match = href.match(/\/stories\/highlights\/([^/?#]+)/)
          if (!match || seen.has(match[1])) continue
          seen.add(match[1])

          const img = link.querySelector("img")
          const titleEl = link.querySelector("span, div[role='button'] span, [class*='title']")

          result.push({
            id: match[1],
            title: titleEl?.textContent?.trim() ?? "",
            coverUrl: img?.src ?? "",
          })
        }

        return result
      })

      return highlights
    } catch {
      return []
    }
  }

  async close() {
    if (this.browser) {
      await this.browser.close()
      this.browser = null
      this.browserPromise = null
    }
  }
}
