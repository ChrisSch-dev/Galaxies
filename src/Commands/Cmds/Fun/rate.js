const Command = require("@structures/Command");
const { SlashCommandBuilder } = require("@discordjs/builders");

module.exports = class extends Command {
  constructor(...args) {
    super(...args, {
      name: "rate",
      category: "Fun",
      description: "Shows the specified user gayrate",
      type: "slash",
    });
    const builder = new SlashCommandBuilder()
      .setName(this.name)
      .setDescription(this.description)
      .addSubcommand((opt) =>
        opt
          .setName("gay")
          .setDescription("Shows the specifed user gay rate")
          .addUserOption((option) =>
            option
              .setName("target")
              .setDescription("Select a user!")
              .setRequired(true),
          ),
      )
      .addSubcommand((opt) =>
        opt
          .setName("furry")
          .setDescription("Shows the specifed user furry rate")
          .addUserOption((option) =>
            option
              .setName("target")
              .setDescription("Select a user!")
              .setRequired(true),
          ),
      )
      .addSubcommand((opt) =>
        opt
          .setName("simp")
          .setDescription("Shows the specifed user simp rate")
          .addUserOption((option) =>
            option
              .setName("target")
              .setDescription("Select a user!")
              .setRequired(true),
          ),
      )
      
    this.createSlash(builder);
  }
  execute(interaction, res, t) {
    const sub = interaction.options.getSubcommand();
    const user = interaction.options.getUser("target");
    const num = Math.floor(Math.random() * 100);

    if (!user)
      return this.client.util.safeReply(interaction, {
        embeds: [
          this.client.managers.embed.error.cmdError(t("general:uNotFound"), t),
        ],
      });

    const embed = this.client.managers.embed
      .embed(interaction)
      .setTitle(
        `${this.client.util.titleCase(sub.toString())} ${t("commands:fun.rate.data.rate")}`,
      )
      .setDescription(
        `**${user.tag}** ${t("commands:fun.rate.data.is")} ${num}% ${t(`commands:fun.rate.data.${sub}`)}`,
      );

    interaction.reply({
      embeds: [embed],
    });
  }
};
