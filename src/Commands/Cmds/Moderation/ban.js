const Command = require("../../../Structures/Command");
const { SlashCommandBuilder } = require("@discordjs/builders");
const i18next = require("i18next");
const { MessageFlags } = require('discord.js')

module.exports = class extends Command {
  constructor(...args) {
    super(...args, {
      name: "ban",
      description: "Bans the specified user",
      category: "Moderation",
      userPermissions: ["BanMembers"],
      botPermissions: ["BanMembers"],
      type: "slash",
    });
    const builder = new SlashCommandBuilder()
      .setName(this.name)
      .setDescription(this.description)
      .addUserOption((opt) =>
        opt.setName("target").setDescription("Select a user!").setRequired(true)
      )
      .addStringOption((opt) =>
        opt
          .setName("reason")
          .setDescription("Reason for issuing the ban")
          .setRequired(false)
      )
      .addBooleanOption((opt) =>
        opt
          .setName("silent")
          .setDescription("Whether to conduct this action anonymously")
          .setRequired(false)
      )
      
    this.createSlash(builder);
  }
  /**
   *
   * @param {import('discord.js').ChatInputCommandInteraction} interaction Interaction
   * @param {Object} res Guild Data
   * @param {import('i18next').getFixedT} t Localization
   */
  async execute(interaction, res, t) {
    const user = interaction.options.getMember("target");
    const reason =
      interaction.options.getString("reason") || "No Reason Specified";

    await interaction.deferReply(interaction.options.getBoolean("silent") ? { flags: MessageFlags.Ephemeral } : {});

    const author = await interaction.guild.members.fetch(interaction.user.id);

    if (!user)
      return this.client.util.safeReply(interaction, {
        embeds: [
          this.client.managers.embed.error.cmdError(t("general:uNotFound"), t),
        ],
      });

    if (user.id === interaction.user.id)
      return this.client.util.safeReply(interaction, {
        embeds: [
          this.client.managers.embed.error.cmdError(
            t("commands:moderation.punishSelf"),
            t
          ),
        ],
      });
    if (user.id === interaction.guild.ownerID)
      return this.client.util.safeReply(interaction, {
        embeds: [
          this.client.managers.embed.error.cmdError(
            t("commands:moderation.punishOwn"),
            t
          ),
        ],
      });
    if (author.roles.highest.position <= user.roles.highest.position)
      return this.client.util.safeReply(interaction, {
        embeds: [
          this.client.managers.embed.error.cmdError(
            t("commands:moderation.higherAuthority"),
            t
          ),
        ],
      });
    if (user.id === this.client.user.id)
      return this.client.util.safeReply(interaction, {
        embeds: [
          this.client.managers.embed.error.cmdError(
            t("commands:moderation.punishClient"),
            t
          ),
        ],
      });
    if (!user.bannable)
      return this.client.util.safeReply(interaction, {
        embeds: [
          this.client.managers.embed.error.cmdError(
            t("commands:moderation.ban.data.unable"),
            t
          ),
        ],
      });

    const victimLocale = i18next.getFixedT(
      (await user.user.fetchProfile(true).locales) || "en-US"
    );

    await interaction.guild.members.ban(user, {
      reason: `${interaction.user.tag}: ${reason}`,
    });
    await user
      .send(
        victimLocale("commands:moderation.ban.data.dmMsg", {
          gName: interaction.guild.name,
          mod: interaction.user.toString(),
          reason,
        })
      )
      .catch(() => {});

    const reply = this.client.managers.embed
      .custom()
      .setAuthor({
        name: t("commands:moderation.ban.data.embed.title"),
        iconURL: interaction.guild.iconURL({ dynamic: true }),
      })
      .setDescription(
        t("commands:moderation.ban.data.embed.description", {
          victim: user.toString(),
          reason,
        }),
        interaction.guild.iconURL({
          dynamic: true,
        })
      )
      .setColor(this.client.config.colors.failed);

    await this.client.util.safeReply(interaction, { embeds: [reply] });
  }
};
