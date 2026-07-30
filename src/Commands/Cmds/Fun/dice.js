const Command = require("@structures/Command");
const { SlashCommandBuilder } = require("@discordjs/builders");

module.exports = class extends Command {
  constructor(...args) {
    super(...args, {
      name: "dice",
      category: "Fun",
      description: "Roll a dice",
      type: "slash",
    });
    const builder = new SlashCommandBuilder()
      .setName(this.name)
      .setDescription(this.description)
      
    this.createSlash(builder);
  }
  execute(interaction, res, t) {
    const embed = this.client.managers.embed
      .custom()
      .setAuthor({
        name: t("commands:fun.dice.data.title"),
        iconURL: interaction.user.avatarURL({
          dynamic: true,
        }),
      })
      .setDescription(
        t("commands:fun.dice.data.response", {
          author: interaction.user.tag,
          number: String(this.client.util.randomizeNumber(1, 6)),
        }),
      )
      .setColor(this.client.config.colors.default);

    interaction.reply({
      embeds: [embed],
    });
  }
};
