const { SlashCommandBuilder } = require("@discordjs/builders");
const Command = require("@structures/Command");
const { MessageFlags } = require('discord.js')

module.exports = class extends Command {
  constructor(...args) {
    super(...args, {
      name: "voicemod",
      description: "Voice Channel Moderation Commands",
      category: "Moderation",
      userPermissions: ["MuteMembers", "DeafenMembers", "KickMembers"],
      botPermissions: ["MuteMembers", "DeafenMembers", "KickMembers"],
      type: "slash",
    });
    const builder = new SlashCommandBuilder()
      .setName(this.name)
      .setDescription(this.description)
      .addSubcommandGroup((opt) =>
        opt
          .setName("deafen")
          .setDescription("Deafens/Undeafens a Member in a voice channel")
          .addSubcommand((opt) =>
            opt
              .setName("deafen")
              .setDescription("Deafens the member")
              .addUserOption((opt) =>
                opt
                  .setName("target")
                  .setDescription("Select a user!")
                  .setRequired(true)
              )
              .addBooleanOption((opt) =>
                opt
                  .setName("silent")
                  .setDescription("Whether to conduct this action silently")
                  .setRequired(false)
              )
          )
          .addSubcommand((opt) =>
            opt
              .setName("undeafen")
              .setDescription("Undeafens the member")
              .addUserOption((opt) =>
                opt
                  .setName("target")
                  .setDescription("Select a user!")
                  .setRequired(true)
              )
              .addBooleanOption((opt) =>
                opt
                  .setName("silent")
                  .setDescription("Whether to conduct this action silently")
                  .setRequired(false)
              )
          )
      )
      .addSubcommandGroup((opt) =>
        opt
          .setName("mute")
          .setDescription("Mutes/Unmutes a Member in a voice channel")
          .addSubcommand((opt) =>
            opt
              .setName("mute")
              .setDescription("Mutes the member")
              .addUserOption((opt) =>
                opt
                  .setName("target")
                  .setDescription("Select a user!")
                  .setRequired(true)
              )
              .addBooleanOption((opt) =>
                opt
                  .setName("silent")
                  .setDescription("Whether to conduct this action silently")
                  .setRequired(false)
              )
          )
          .addSubcommand((opt) =>
            opt
              .setName("unmute")
              .setDescription("Unmutes the member")
              .addUserOption((opt) =>
                opt
                  .setName("target")
                  .setDescription("Select a user!")
                  .setRequired(true)
              )
              .addBooleanOption((opt) =>
                opt
                  .setName("silent")
                  .setDescription("Whether to conduct this action silently")
                  .setRequired(false)
              )
          )
      )
      .addSubcommandGroup((opt) =>
        opt
          .setName("kick")
          .setDescription("Kicks a Member in a voice channel")
          .addSubcommand((opt) =>
            opt
              .setName("kick")
              .setDescription("Kicks the member from the voice channel")
              .addUserOption((opt) =>
                opt
                  .setName("target")
                  .setDescription("Select a user!")
                  .setRequired(true)
              )
              .addBooleanOption((opt) =>
                opt
                  .setName("silent")
                  .setDescription("Whether to conduct this action silently")
                  .setRequired(false)
              )
          )
      );

    this.createSlash(builder);
  }
  async execute(interaction, res, t) {
    const subGroup = interaction.options.getSubcommandGroup();
    const sub = interaction.options.getSubcommand();
    const user = interaction.options.getMember("target");

    await interaction.deferReply(interaction.options.getBoolean("silent") ? { flags: MessageFlags.Ephemeral } : {});

    let text = "";

    if (!user.voice.channel)
      return this.client.util.safeReply(interaction, {
        embeds: [
          this.client.managers.embed.error.cmdError(t("general:uNotInVc"), t),
        ],
      });

    if (subGroup === "deafen") {
      if (sub === "deafen") {
        if (user.voice.serverDeaf)
          return this.client.util.safeReply(interaction, {
            embeds: [
              this.client.managers.embed.error.cmdError(
                t("commands:moderation.voicemod.data.deaf.alrdyDeaf"),
                t
              ),
            ],
          });

        user.voice.setDeaf(true);
        text = t("commands:moderation.voicemod.data.deaf.success");
      } else if (sub === "undeafen") {
        if (!user.voice.serverDeaf)
          return this.client.util.safeReply(interaction, {
            embeds: [
              this.client.managers.embed.error.cmdError(
                t("commands:moderation.voicemod.data.undeaf.alrdyUndeaf"),
                t
              ),
            ],
          });

        user.voice.setDeaf(false);
        text = t("commands:moderation.voicemod.data.undeaf.success");
      }
    } else if (subGroup === "mute") {
      if (sub === "mute") {
        if (user.voice.serverMute)
          return this.client.util.safeReply(interaction, {
            embeds: [
              this.client.managers.embed.error.cmdError(
                t("commands:moderation.voicemod.data.mute.alrdyMuted"),
                t
              ),
            ],
          });

        user.voice.setMute(true);
        text = t("commands:moderation.voicemod.data.mute.success");
      } else if (sub === "unmute") {
        if (!user.voice.serverMute)
          return this.client.util.safeReply(interaction, {
            embeds: [
              this.client.managers.embed.error.cmdError(
                t("commands:moderation.voicemod.data.unmute.alrdyUnmuted"),
                t
              ),
            ],
          });

        user.voice.setMute(false);
        text = t("commands:moderation.voicemod.data.unmute.success");
      }
    } else if (subGroup === "kick") {
      user.voice.disconnect();

      text = t("commands:moderation.voicemod.data.kick.success", {
        user: user.user.toString(),
      });
    }

    return this.client.util.safeReply(interaction, {
      embeds: [
        this.client.managers.embed.embed(interaction).setDescription(text),
      ],
    });
  }
};
