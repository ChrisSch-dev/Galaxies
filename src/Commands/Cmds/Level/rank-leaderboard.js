const Command = require("../../../Structures/Command");
const { SlashCommandBuilder } = require("@discordjs/builders");
const getComponents = require("../../../Utils/getComponent");
const { ActionRowBuilder } = require("discord.js");

module.exports = class extends Command {
  constructor(...args) {
    super(...args, {
      name: "rank-leaderboard",
      description: "Display the server's leaderboard",
      category: "Level",
      type: "slash",
    });
    const builder = new SlashCommandBuilder()
      .setName(this.name)
      .setDescription(this.description);

    this.createSlash(builder);
  }

  /**
   *
   * @param {import('discord.js').ChatInputCommandInteraction} interaction
   * @param {Object} res
   * @param {import('i18next').getFixedT} t
   */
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


    const CustomQuery = await this.client.managers.database.models.levelprofile.model.findAll({
      where: {
        guildid: interaction.guild.id
      },
      order: [["xp", "DESC"]]
    })

    if (!CustomQuery.length)
      return interaction.editReply({
        embeds: [
          this.client.managers.embed.error.cmdError(this.getLocal("noRank"), t),
        ],
      });

    const Result = CustomQuery.map(
      (c, index) =>
        `${++index}) <@${c.userid}> | Level: ${Math.floor(0.1 * Math.sqrt(c.xp || 0))} | XP: ${c.xp}`,
    );

    const Mapping = this.client.util.page(Result, 5, "\n");
    const { page, pages, results } = Mapping;
    const row = new ActionRowBuilder();

    const embed = this.client.managers.embed
      .embed(interaction)
      .setDescription(results[page - 1] || this.getLocal("nRankOnThisPage"))
      .setTitle(this.getLocal("title", { name: interaction.guild.name }));

    row.addComponents(getComponents.pagination);

    const msg = await interaction.editReply({
      embeds: [embed],
      components: [row],
    });

    await this.client.util.ButtonInteraction(
      interaction,
      msg,
      embed,
      results,
      page,
      pages,
    );
  }
};
