const Command = require("../../../Structures/Command");
const { SlashCommandBuilder } = require("@discordjs/builders");
const { MessageFlags } = require('discord.js')

module.exports = class extends Command {
  constructor(...args) {
    super(...args, {
      name: "premium",
      description: "Configures your premium settings of this Guild",
      category: "Administrator",
      userPermissions: ["ManageGuild"],
      type: "slash",
    });
    const slash = new SlashCommandBuilder()
      .setName(this.name)
      .setDescription(this.description)
      .addSubcommand((cmd) =>
        cmd.setName("introduction").setDescription("What is Galaxies Premium?"),
      )
      .addSubcommand((cmd) =>
        cmd
          .setName("status")
          .setDescription("Current status of Premium in the current guild."),
      );

    this.createSlash(slash);
  }
  async execute(interaction, res, t) {
    const option = interaction.options.getSubcommand();

    if (option === "introduction") {
      const embed = this.client.managers.embed
        .embed(interaction)
        .setDescription(
          `# ${t("commands:admin.premium.data.disclaimer")}\n\n${t("commands:admin.premium.data.disclaimerDescription")}`,
        )
        .addFields([
          {
            name: t("commands:admin.premium.data.egPerksTitle"),
            value: t("commands:admin.premium.data.egPerks")
              .map(
                (i) =>
                  `- **${i.title}**\n${i.perk.map((x) => ` - ${x}`).join("\n ")}`,
              )
              .join("\n"),
          },
          {
            name: t("commands:admin.premium.data.osPerksTile"),
            value: `${t("commands:admin.premium.data.osPerksDescription")}\n${t(
              "commands:admin.premium.data.osPerks",
            )
              .map((c) => `- ${c}`)
              .join("\n")}`,
          },
          {
            name: t("commands:admin.premium.data.mirppTitle"),
            value: `${t("commands:admin.premium.data.mirppDescription")}\n\n${t("commands:admin.premium.data.mirppDescription2")}\n${t(
              "commands:admin.premium.data.abuse",
            )
              .map((c, i) => `${++i}. ${c}`)
              .join("\n")}`,
          },
          {
            name: "\u200b",
            value: `**${t("commands:admin.premium.data.purchaseTitle")}**`,
          },
        ]);

      return interaction.reply({embeds: [embed], flags: MessageFlags.Ephemeral});
    } else {
      const {premium} = res;

      const embed = this.client.managers.embed
        .embed(interaction)
        .setTitle(t("commands:admin.premium.data.premConfig"))
        .addFields([
          {
            name: t("commands:admin.premium.data.hasPrem"),
            value: `${premium.status ? t("general:yes") : t("general:no")}`,
            inline: true,
          }
        ]);

      return interaction.reply({
        embeds: [embed],
      });
    }
  }
};
