import { SlashCommandBuilder, ChatInputCommandInteraction, MessageFlags, AttachmentBuilder } from "discord.js"
import { InstagramService } from "../services/instagram.js"
import { createPostGrid } from "../services/gridImage.js"
import { Command } from "./command.js"

export class RecentPostsCommand extends Command {
  builder = new SlashCommandBuilder()
    .setName("recentposts")
    .setDescription("Fetch recent posts from a social media account")
    .addStringOption((opt) =>
      opt
        .setName("platform")
        .setDescription("Platform")
        .setRequired(true)
        .addChoices(
          { name: "Instagram", value: "instagram" },
        )
    )
    .addStringOption((opt) =>
      opt.setName("handle").setDescription("Username (without @)").setRequired(true)
    )
    .addStringOption((opt) =>
      opt
        .setName("type")
        .setDescription("Type of content to fetch")
        .addChoices(
          { name: "Posts", value: "posts" },
          { name: "Highlights", value: "highlights" },
        )
    )

  async execute(interaction: ChatInputCommandInteraction) {
    const platform = interaction.options.getString("platform", true)
    const handle = interaction.options.getString("handle", true)
    const type = interaction.options.getString("type") ?? "posts"

    await interaction.deferReply({ flags: MessageFlags.Ephemeral })

    try {
      if (platform === "instagram") {
        const ig = new InstagramService()

        if (type === "highlights") {
          const highlights = await ig.getUserHighlights(handle)

          if (highlights.length === 0) {
            await interaction.editReply({ content: `No highlights found for @${handle}.` })
            return
          }

          const items = highlights.slice(0, 4)
          const urls = items.map((h) => h.coverUrl)
          const grid = await createPostGrid(urls)

          if (grid) {
            const attachment = new AttachmentBuilder(grid, { name: "highlights.png" })
            const links = items.map((h, i) => `[${h.title || `Highlight ${i + 1}`}](https://www.instagram.com/stories/highlights/${h.id}/)`)
            const embed = {
              color: 0xe4405f,
              author: { name: `@${handle} — Highlights`, url: `https://www.instagram.com/${handle}/` },
              description: links.join(" · "),
              image: { url: "attachment://highlights.png" },
            }
            await interaction.editReply({ embeds: [embed], files: [attachment] })
          } else {
            await interaction.editReply({ content: `Found ${highlights.length} highlights for @${handle} but couldn't generate grid.` })
          }

          return
        }

        const posts = await ig.getUserPosts(handle)

        if (posts.length === 0) {
          await interaction.editReply({ content: `No posts found for @${handle} on Instagram.` })
          return
        }

        const urls = posts.slice(0, 4).map((p) => p.imageUrl)
        const grid = await createPostGrid(urls)

        if (grid) {
          const attachment = new AttachmentBuilder(grid, { name: "posts.png" })
          const links = posts.slice(0, 4).map((p, i) => `[Post ${i + 1}](https://www.instagram.com/p/${p.shortcode}/)`)
          const caption = posts.find((p) => p.caption)?.caption ?? ""
          const desc = caption.length > 200 ? caption.slice(0, 200) + "…" : caption

          const embed = {
            color: 0xe4405f,
            author: { name: `@${handle} — Recent Posts`, url: `https://www.instagram.com/${handle}/` },
            description: `${links.join(" · ")}\n\n${desc}`,
            image: { url: "attachment://posts.png" },
            footer: { text: `❤ ${posts.reduce((s, p) => s + p.likes, 0)} total likes · ${posts.reduce((s, p) => s + p.comments, 0)} total comments` },
          }
          await interaction.editReply({ embeds: [embed], files: [attachment] })
        } else {
          await interaction.editReply({ content: `Found ${posts.length} posts for @${handle} but couldn't generate grid.` })
        }
      }
    } catch (err) {
      await interaction.editReply({ content: `Failed to fetch ${type}: ${err}` })
    }
  }
}
