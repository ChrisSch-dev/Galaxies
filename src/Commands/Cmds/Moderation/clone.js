const Command = require("@structures/Command");
const { SlashCommandBuilder } = require("@discordjs/builders");
const { ChannelType } = require("discord-api-types/v10");
const { MessageFlags } = require('discord.js')

module.exports = class extends Command {
  constructor(...args) {
    super(...args, {
      name: "clone",
      description: "Deletes a channel and clone it",
      category: "Moderation",
      userPermissions: ["ManageChannels"],
      botPermissions: ["ManageChannels"],
      type: "slash",
    });
    const slash = new SlashCommandBuilder()
      .setName(this.name)
      .setDescription(this.description)
      .addChannelOption((opt) =>
        opt
          .setName("channel")
          .setDescription("Channel to clone")
          .addChannelTypes(...[ChannelType.GuildText])
          .setRequired(true),
      )
      
    this.createSlash(slash);
  }
  async execute(interaction, res, t) {
    const channel = interaction.options.getChannel("channel");

    if (
      [
        interaction.guild.systemChannelId,
        interaction.guild.rulesChannelId,
        interaction.guild.publicUpdatesChannelId,
      ].includes(channel.id)
    )
      return this.client.util.safeReply(interaction, {
        content: `${this.client.config.emotes.error} ${t("commands:moderation.clone.data.cloneInvalidChannel")}`,
      });

    const msg = await interaction.reply({
      content: `${this.client.config.emotes.loading} | ${t("commands:moderation.clone.data.cloneWait", { channel: channel.toString() })}`,
    });

    const data = await channel.delete().catch(() => {});
    if (!data)
      return this.client.util.safeReply(interaction, {
        content: `${this.client.config.emotes.error} ${t("commands:moderation.clone.data.errOnClone")}`,
        flags: MessageFlags.Ephemeral,
      });
    const perms = await data.permissionOverwrites.cache;

    const newChannel = await interaction.guild.channels.create({
      name: `${data.name}`,
      type: data.type,
      position: data.rawPosition ?? data.position,
      topic: data.topic ?? null,
      nsfw: data.nsfw ?? null,
      bitrate: data.bitrate ?? null,
      userLimit: data.userLimit ?? null,
      parent: (await interaction.guild.channels.fetch(data.parentId))
        ? data.parentId
        : null,
      permissionOverwrites: perms ?? [],
      rateLimitPerUser: data.rateLimitPerUser ?? null,
      defaultAutoArchiveDuration: data.defaultAutoArchiveDuration ?? null,
      rtcRegion: data.rtcRegion ?? null,
      videoQualityMode: data.videoQualityMode ?? null,
      reason: `${interaction.user.tag}: Channel Cloning`,
    });

    if (interaction.guild.channels.cache.get(msg.interaction.channelId))
      await interaction.deleteReply();

    newChannel.send({
      embeds: [
        this.client.managers.embed
          .embed(interaction)
          .setTitle(t("commands:moderation.clone.data.successTitle"))
          .setDescription(
            `${this.client.config.emotes.success} ${t("commands:moderation.clone.data.successDesc")}!`,
          )
          .addFields([
            {
              name: t("commands:moderation.clone.data.reqBy"),
              value: `${interaction.user.tag}`,
            },
          ]),
      ],
    });
  }
};
