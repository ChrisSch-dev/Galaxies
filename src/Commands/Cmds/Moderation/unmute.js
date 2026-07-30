const Command = require("../../../Structures/Command");
const { SlashCommandBuilder } = require("@discordjs/builders");
const i18next = require("i18next");
const { MessageFlags } = require('discord.js')

module.exports = class extends Command {
  constructor(...args) {
    super(...args, {
      name: "unmute",
      description: "Unmuted the specified user",
      category: "Moderation",
      userPermissions: ["ManageMessages"],
      botPermissions: ["ManageRoles"],
      type: "slash",
    });
    const builder = new SlashCommandBuilder()
      .setName(this.name)
      .setDescription(this.description)
      .addUserOption((opt) =>
        opt.setName("target").setDescription("Select a user").setRequired(true),
      )
      .addBooleanOption((opt) =>
        opt
          .setName("silent")
          .setDescription("Whether to conduct this action silently")
          .setRequired(false),
      )
      
    this.createSlash(builder);
  }
  async execute(interaction, res, t) {
    const user = interaction.options.getMember("target");

    await interaction.deferReply(interaction.options.getBoolean("silent") ? { flags: MessageFlags.Ephemeral } : {});

    const isMuted = async () => {
      const db = await this.client.managers.database.models.infractions.model.findAll({
        where: {
          userid: user.id,
          guildid: interaction.guild.id,
          infractionactive: true
        }
      })

      return {
        status: !!db.length,
        infractions: db,
      };
    };

    const data = await isMuted();

    if (!user)
      return this.client.util.safeReply(interaction, {
        embeds: [
          this.client.managers.embed.error.cmdError(t("general:uNotFound"), t),
        ],
      });
    if (!res.muterole)
      return this.client.util.safeReply(interaction, {
        embeds: [
          this.client.managers.embed.error.cmdError(
            t("commands:moderation.mute.data.nMrSet"),
            t,
          ),
        ],
      });
    if (!interaction.guild.roles.cache.get(res.muterole))
      return this.client.util.safeReply(interaction, {
        embeds: [
          this.client.managers.embed.error.cmdError(
            t("commands:moderation.mute.data.pMrNotFound"),
            t,
          ),
        ],
      });
    if (!data.status)
      return this.client.util.safeReply(interaction, {
        embeds: [
          this.client.managers.embed.error.cmdError(
            t("commands:moderation.unmute.data.notMuted"),
            t,
          ),
        ],
      });

    await Promise.all([
      this.client.managers.guild.updateInfractionActivity(
        data.infractions[0].caseid,
        interaction.guild.id,
        user.id,
        false,
      ),
      user.roles.remove(res.muterole),
    ]).catch((err) => {
      console.log(err);

      return this.client.util.safeReply(interaction, {
        embeds: [
          this.client.managers.embed.cmdError(t("general:uNotFound"), t),
        ],
      });
    });

    const victimLocale = i18next.getFixedT(
      (await user.user.fetchProfile().locales) || "en-US",
    );

    await user
      .send({
        content: victimLocale("commands:moderation.unmute.data.dmMsg", {
          gName: interaction.guild.name,
          mod: interaction.user.toString(),
        }),
      })
      .catch(() => {});

    const reply = this.client.managers.embed
      .custom()
      .setAuthor({
        name: t("commands:moderation.unmute.data.embed.title"),
        iconURL: interaction.guild.iconURL({ dynamic: true }),
      })
      .setDescription(
        t("commands:moderation.unmute.data.embed.description", {
          user: user.toString(),
        }),
        interaction.guild.iconURL({
          dynamic: true,
        }),
      )
      .setColor(this.client.config.colors.failed);

    await this.client.util.safeReply(interaction, { embeds: [reply] });
  }
};
