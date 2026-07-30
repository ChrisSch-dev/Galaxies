const Command = require('@structures/Command')
const {ContextMenuCommandBuilder, ApplicationCommandType} = require('discord.js')
const {
  ActionRowBuilder,
  ModalBuilder,
  TextInputStyle,
  TextInputBuilder,
} = require("discord.js");

module.exports = class extends Command {
  constructor(...args) {
    super(...args, {
      name: "Eval",
      description: "Evaluates Javascript Code",
      category: "Owner",
      devOnly: true,
      requiredDevTags: ['eval_auth'],
      type: "context"
    });
    const builder = new ContextMenuCommandBuilder()
      .setName(this.name)
      .setType(ApplicationCommandType.Message)
    this.createSlash(builder)
  }
  async execute(interaction) {

    const modal = new ModalBuilder()
      .setTitle("Eval Authentication")
      .setCustomId("eeval")
      .addComponents(
        new ActionRowBuilder().addComponents(
          new TextInputBuilder()
            .setCustomId("sshkey")
            .setLabel("Authentication Key")
            .setPlaceholder("Enter your SSH Key metadata...")
            .setStyle(TextInputStyle.Paragraph)
            .setRequired(true),
        ),
      );

    await interaction.showModal(modal);
  }
}