const Command = require("../../../Structures/Command");
const { SlashCommandBuilder } = require("@discordjs/builders");
const getComponents = require("../../../Utils/getComponent");
const { ActionRowBuilder } = require("discord.js");

module.exports = class extends Command {
  constructor(...args) {
    super(...args, {
      name: "reward",
      description: "Manages the leveling rewards",
      category: "Level",
      userPermissions: ["ManageGuild", "ManageRoles"],
      botPermissions: ["ManageRoles"],
      type: "slash",
    });
    const builder = new SlashCommandBuilder()
      .setName(this.name)
      .setDescription(this.description)
      .addSubcommand((cmd) =>
        cmd
          .setName("add")
          .setDescription("Add a level reward")
          .addIntegerOption((opt) =>
            opt
              .setName("level")
              .setDescription("The level required to obtain this role")
              .setMinValue(1)
              .setMaxValue(1000)
              .setRequired(true),
          )
          .addRoleOption((opt) =>
            opt
              .setName("role")
              .setDescription("The role to be obtained")
              .setRequired(true),
          ),
      )
      .addSubcommand((cmd) =>
        cmd
          .setName("remove")
          .setDescription("Remove a level reward")
          .addIntegerOption((opt) =>
            opt
              .setName("level")
              .setDescription("The level reward to remove")
              .setMinValue(1)
              .setMaxValue(1000)
              .setRequired(true),
          ),
      )
      .addSubcommand((cmd) =>
        cmd.setName("list").setDescription("List all level up rewards"),
      );
    this.createSlash(builder);
  }

  /**
   *
   * @param {import('discord.js').ChatInputCommandInteraction} interaction
   * @param {Object} res
   * @param {import('i18next').getFixedT} t
   */
  async execute(interaction, res, t) {
    await interaction.deferReply()
    
    const sub = interaction.options.getSubcommand();
    const level = interaction.options.getInteger("level");
    const role = interaction.options.getRole("role");

    const LevelConfig = res.levels;

    if (!res.levels.status)
      return interaction.editReply({
        embeds: [
          this.client.managers.embed.error.cmdError(
            t("commands:level.systNotEna"),
            t,
          ),
        ],
      });

    if (sub === "add") {
      if (res.levels.rewards[String(level)])
        return interaction.editReply({
          embeds: [
            this.client.managers.embed.error.cmdError(
              this.getLocal("alrdyConfigured"),
              t,
            ),
          ],
        });

      LevelConfig.rewards[String(level)] = role.id;

      await interaction.guild.updateConfig({
        levels: LevelConfig
      })

      await interaction.editReply({
        embeds: [
          this.client.managers.embed
            .embed(interaction)
            .setDescription(this.getLocal("added", { level: String(level) })),
        ],
      });
    } else if (sub === "remove") {
      if (!LevelConfig.rewards?.[String(level)])
        return interaction.editReply({
          embeds: [
            this.client.managers.embed.error.cmdError(
              this.getLocal("notConfigured"),
              t,
            ),
          ],
        });

      delete LevelConfig.rewards[String(level)];

      await interaction.guild.updateConfig({
        levels: LevelConfig
      })

      await interaction.editReply({
        embeds: [
          this.client.managers.embed
            .embed(interaction)
            .setDescription(this.getLocal("removed", { level: String(level) })),
        ],
      });
    } else if (sub === "list") {
      const map = [];
      for (const x of Object.keys(LevelConfig.rewards)) {
        map.push(`Level ${x}: <@&${LevelConfig.rewards[x]}>`);
      }

      const row = new ActionRowBuilder().addComponents(
        getComponents.pagination,
      );
      const { page, pages, results } = this.client.util.page(map, 5, "\n");

      const embed = this.client.managers.embed
        .embed(interaction)
        .setTitle(this.getLocal("title"))
        .setDescription(results[page - 1] || this.getLocal("description"));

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
  }
};
