import { ChatInputCommandInteraction } from "discord.js"

export abstract class Command {
  abstract builder: { name: string; toJSON(): unknown }

  abstract execute(interaction: ChatInputCommandInteraction): Promise<void>

  get name(): string {
    return this.builder.name
  }
}
