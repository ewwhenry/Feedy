import { Client, EmbedBuilder } from "discord.js"
import { env } from "@feedy/shared"
import { getDb } from "@feedy/database"
import { log } from "../utils/logger.js"

interface GitHubEvent {
  id: string
  type: string
  actor: { login: string; avatar_url: string; url: string }
  repo: { name: string; url: string }
  payload: Record<string, any>
  created_at: string
}

const EVENT_LABELS: Record<string, string> = {
  PushEvent: "Pushed commits",
  WatchEvent: "Starred a repository",
  IssuesEvent: "Issue",
  IssueCommentEvent: "Issue comment",
  PullRequestEvent: "Pull request",
  PullRequestReviewEvent: "PR review",
  PullRequestReviewCommentEvent: "PR review comment",
  CreateEvent: "Created",
  DeleteEvent: "Deleted",
  ForkEvent: "Forked a repository",
  ReleaseEvent: "Released",
  PublicEvent: "Made repository public",
  MemberEvent: "Member",
  GollumEvent: "Wiki updated",
}

function safeUrl(url: string | undefined | null): string {
  return url?.startsWith("http") ? url : ""
}

const EVENT_COLORS: Record<string, number> = {
  PushEvent: 0x2ea043,
  WatchEvent: 0xe3b341,
  IssuesEvent: 0x1f8834,
  IssueCommentEvent: 0x8b5cf6,
  PullRequestEvent: 0x8250df,
  PullRequestReviewEvent: 0x8250df,
  PullRequestReviewCommentEvent: 0x8250df,
  CreateEvent: 0x2ea043,
  DeleteEvent: 0xcf222e,
  ForkEvent: 0x2ea043,
  ReleaseEvent: 0x0969da,
  PublicEvent: 0x2ea043,
  GollumEvent: 0x2ea043,
}

export class GitHubService {
  private client: Client
  private intervalId: ReturnType<typeof setInterval> | null = null

  constructor(client: Client) {
    this.client = client
  }

  start() {
    this.poll()
    this.intervalId = setInterval(() => this.poll(), 5 * 60 * 1000)
    log("info", "GitHub polling started (interval: 5 min)")
  }

  stop() {
    if (this.intervalId) {
      clearInterval(this.intervalId)
      this.intervalId = null
    }
  }

  private headers(): Record<string, string> {
    const h: Record<string, string> = {
      Accept: "application/vnd.github+json",
    }
    if (env.GITHUB_TOKEN) {
      h.Authorization = `Bearer ${env.GITHUB_TOKEN}`
    }
    return h
  }

  private async fetchEvents(username: string): Promise<GitHubEvent[]> {
    const resp = await fetch(
      `https://api.github.com/users/${encodeURIComponent(username)}/events/public?per_page=30`,
      { headers: this.headers() },
    )

    if (!resp.ok) {
      const body = await resp.text().catch(() => "")
      log("warn", `GitHub API for @${username} returned ${resp.status}`, { body: body.slice(0, 200) })
      return []
    }

    const data = await resp.json()
    if (!Array.isArray(data)) {
      log("warn", `GitHub API for @${username} returned non-array response`, { body: JSON.stringify(data).slice(0, 200) })
      return []
    }

    return data as GitHubEvent[]
  }

  async poll() {
    try {
      const db = getDb()
      const trackers = await db.gitHubTracker.findMany()

      if (trackers.length === 0) return

      const usernames = [...new Set(trackers.map((t) => t.username.toLowerCase()))]

      for (const username of usernames) {
        try {
          const events = await this.fetchEvents(username)
          if (events.length === 0) continue

          const relevant = trackers.filter((t) => t.username.toLowerCase() === username)

          for (const tracker of relevant) {
            await this.processEvents(tracker, events)
          }
        } catch (err) {
          log("error", `GitHub poll error for @${username}`, { error: String(err) })
        }
      }
    } catch (err) {
      log("error", "GitHub poll failed", { error: String(err) })
    }
  }

  private async processEvents(
    tracker: { id: string; username: string; channelId: string; eventTypes: string[]; message: string | null; lastEventId: string | null },
    events: GitHubEvent[],
  ) {
    const allowedTypes = tracker.eventTypes.length > 0
      ? new Set(tracker.eventTypes)
      : null

    const newEvents = events.filter((e) => {
      if (allowedTypes && !allowedTypes.has(e.type)) return false
      if (tracker.lastEventId && e.id <= tracker.lastEventId) return false
      return true
    })

    if (newEvents.length === 0) return

    const channel = this.client.channels.cache.get(tracker.channelId)
    if (!channel?.isTextBased() || channel.isDMBased()) return

    newEvents.reverse()

    for (const event of newEvents) {
      try {
        const embed = this.buildEmbed(event, tracker.message)
        if (!embed) continue
        await channel.send({ embeds: [embed] })
      } catch (err) {
        log("error", `Failed to send GitHub event ${event.type} for @${event.actor.login}`, {
          error: String(err),
          repo: event.repo?.name,
          eventId: event.id,
        })
      }
    }

    const db = getDb()
    await db.gitHubTracker.update({
      where: { id: tracker.id },
      data: { lastEventId: events[0].id, lastCheckedAt: new Date() },
    })

    log("info", `Posted ${newEvents.length} GitHub events for @${tracker.username}`)
  }

  private buildEmbed(event: GitHubEvent, customMessage: string | null): EmbedBuilder | null {
    if (!event.actor?.login || !event.repo?.name) return null

    const embed = new EmbedBuilder()
      .setColor(EVENT_COLORS[event.type] ?? 0x6e7681)
      .setAuthor({
        name: event.actor.login,
        url: safeUrl(`https://github.com/${event.actor.login}`),
        iconURL: event.actor.avatar_url,
      })
      .setFooter({ text: event.type })
      .setTimestamp(new Date(event.created_at))

    const repoUrl = `https://github.com/${event.repo.name}`

    switch (event.type) {
      case "PushEvent": {
        const commits = event.payload.commits ?? []
        const branch = (event.payload.ref ?? "").replace("refs/heads/", "")
        const lines = commits.slice(0, 5).map(
          (c: any) => `[\`${c.sha.slice(0, 7)}\`](https://github.com/${event.repo.name}/commit/${c.sha}) ${c.message.split("\n")[0]}`,
        )
        if (commits.length > 5) {
          lines.push(`… and ${commits.length - 5} more commits`)
        }
        embed
          .setTitle(`[${event.repo.name}] ${commits.length} commit${commits.length !== 1 ? "s" : ""} to ${branch}`)
          .setURL(`${repoUrl}/tree/${branch}`)
          .setDescription(lines.join("\n"))
        break
      }

      case "WatchEvent":
        embed
          .setTitle(`⭐ Starred ${event.repo.name}`)
          .setURL(repoUrl)
          .setDescription(`[${event.repo.name}](${repoUrl}) — ${event.payload.action ?? "starred"}`)
        break

      case "IssuesEvent": {
        const issue = event.payload.issue
        if (!issue) return null
        embed
          .setTitle(`${event.payload.action === "closed" ? "✅" : "🐛"} ${issue.title ?? ""}`)
          .setURL(safeUrl(issue.html_url))
          .setDescription(`Issue in [${event.repo.name}](${repoUrl})\n\n${(issue.body ?? "").slice(0, 300)}`)
        break
      }

      case "IssueCommentEvent": {
        const comment = event.payload.comment
        const issue = event.payload.issue
        if (!comment) return null
        embed
          .setTitle(`💬 Comment on ${issue?.title ?? "issue"}`)
          .setURL(safeUrl(comment.html_url))
          .setDescription(`In [${event.repo.name}](${repoUrl})\n\n${(comment.body ?? "").slice(0, 300)}`)
        break
      }

      case "PullRequestEvent": {
        const pr = event.payload.pull_request
        if (!pr) return null
        const action = event.payload.action ?? "opened"
        embed
          .setTitle(action === "closed" && pr.merged ? `✅ Merged PR #${pr.number}` : `📋 ${action} PR #${pr.number}`)
          .setURL(safeUrl(pr.html_url))
          .setDescription(`[${pr.title ?? ""}](${pr.html_url ?? repoUrl}) in [${event.repo.name}](${repoUrl})`)
        break
      }

      case "PullRequestReviewEvent": {
        const review = event.payload.review
        const pr = event.payload.pull_request
        if (!review || !pr) return null
        embed
          .setTitle(`👁 Reviewed PR #${pr.number}`)
          .setURL(safeUrl(review.html_url))
          .setDescription(`[${pr.title ?? ""}](${review.html_url ?? repoUrl}) in [${event.repo.name}](${repoUrl})`)
        break
      }

      case "CreateEvent":
        embed
          .setTitle(`📦 Created ${event.payload.ref_type}${event.payload.ref ? ` ${event.payload.ref}` : ""}`)
          .setURL(repoUrl)
          .setDescription(`In [${event.repo.name}](${repoUrl})`)
        break

      case "DeleteEvent":
        embed
          .setTitle(`🗑️ Deleted ${event.payload.ref_type} ${event.payload.ref}`)
          .setURL(repoUrl)
          .setDescription(`In [${event.repo.name}](${repoUrl})`)
        break

      case "ForkEvent":
        embed
          .setTitle(`🍴 Forked ${event.repo.name}`)
          .setURL(safeUrl(event.payload.forkee?.html_url) || repoUrl)
          .setDescription(`Forked to [${event.payload.forkee?.full_name}](${event.payload.forkee?.html_url})`)
        break

      case "ReleaseEvent": {
        const release = event.payload.release
        embed
          .setTitle(`🚀 ${release.name ?? release.tag_name}`)
          .setURL(safeUrl(release?.html_url))
          .setDescription(`Release in [${event.repo.name}](${repoUrl})\n\n${(release.body ?? "").slice(0, 300)}`)
        break
      }

      case "PublicEvent":
        embed
          .setTitle(`🌍 ${event.repo.name} is now public!`)
          .setURL(repoUrl)
        break

      default:
        embed
          .setTitle(`[${event.repo.name}] ${EVENT_LABELS[event.type] ?? event.type}`)
          .setURL(repoUrl)
        break
    }

    if (customMessage) {
      const vars: Record<string, string> = {
        user: event.actor.login,
        repo: event.repo.name,
        repoUrl,
        type: event.type,
      }
      let content = customMessage
      for (const [key, val] of Object.entries(vars)) {
        content = content.replaceAll(`{${key}}`, val)
      }
      embed.setDescription(`${content}\n\n${embed.data.description ?? ""}`)
    }

    return embed
  }
}
