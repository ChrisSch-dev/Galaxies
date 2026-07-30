const Command = require("@structures/Command");
const { SlashCommandBuilder } = require("@discordjs/builders");

module.exports = class extends Command {
  constructor(...args) {
    super(...args, {
      name: "ship",
      description: "Finds out the love score of the 2 specified person",
      category: "Fun",
      type: "slash",
    });
    const builder = new SlashCommandBuilder()
      .setName(this.name)
      .setDescription(this.description)
      .addStringOption((opt) =>
        opt
          .setName("target1")
          .setDescription("Select a user!")
          .setRequired(true),
      )
      .addStringOption((opt) =>
        opt
          .setName("target2")
          .setDescription("Select a user!")
          .setRequired(true),
      )
      
    this.createSlash(builder);
  }
  execute(interaction, res, t) {
    const target1 = interaction.options.getString("target1");
    const target2 = interaction.options.getString("target2");

    if (target1.length > 100 || target2.length > 100)
      return this.client.util.safeReply(interaction, {
        embeds: [
          this.client.managers.embed.error.cmdError(
            t("commands:fun.ship.data.inputExceed"),
            t,
          ),
        ],
      });

    const shipEmbed = this.client.managers.embed
      .custom()
      .setTitle(`💗 | ${t("commands:fun.ship.data.match")} | 💗`)
      .setDescription(
        `
        🔻 | ${target1} \n🔺 | ${target2}
        `,
      )
      .setColor(this.client.config.colors.default)
      .addFields([
        {
          name: t("commands:fun.ship.data.result"),
          value: t("commands:fun.ship.data.ls", {
            percentage: Math.floor(Math.random() * 100).toString(),
          }),
        },
      ])
      .setFooter({
        text: this.client.user.tag,
        iconURL: this.client.user.avatarURL({ dynamic: true }),
      });

    interaction.reply({
      embeds: [shipEmbed],
    });
  }
};
