const Command = require("../../../Structures/Command");
const { SlashCommandBuilder } = require("@discordjs/builders");

module.exports = class extends Command {
  constructor(...args) {
    super(...args, {
      name: "reset-xp",
      description: "Reset the server's XP system",
      category: "Level",
      userPermissions: ["Administrator"],
      type: "slash",
    });
    const builder = new SlashCommandBuilder()
      .setName(this.name)
      .setDescription(this.description);
    this.createSlash(builder);
  }
  async execute(interaction, res, t) {
    await interaction.deferReply();

    if (!res.levels.status)
      return interaction.editReply({
        embeds: [
          this.client.managers.embed.error.cmdError(
            t("commands:level.systNotEna"),
            t,
          ),
        ],
      });

    await this.client.managers.database.models.levelprofile.model.destroy({
      where: {
        guildid: interaction.guild.id
      },
      force: true
    })

    return interaction.editReply({
      embeds: [
        this.client.managers.embed
          .embed(interaction)
          .setDescription(this.getLocal("wiped")),
      ],
    });
  }
};
