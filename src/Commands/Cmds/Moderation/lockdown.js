const Command = require('@structures/Command')
const { SlashCommandBuilder } = require('@discordjs/builders')
const { ChannelType } = require('discord-api-types/v10')
const { MessageFlags } = require("discord.js")

module.exports = class extends Command {
    constructor(...args) {
        super(...args, {
            name: "lockdown",
            description: "Lock or unlocks the specified channel",
            category: "Moderation",
            userPermissions: ['ManageChannels'],
            botPermissions: ['ManageChannels'],
            type: "slash"
        })
        const builder = new SlashCommandBuilder()
            .setName(this.name)
            .setDescription(this.description)
            .addSubcommand(opt =>
                opt.setName('lock')
                    .setDescription('Locks down the specific channel')
                    .addChannelOption(opt => opt.setName('channel').setDescription('Select a channel').setRequired(true).addChannelTypes(...[ChannelType.GuildText]))
                    .addBooleanOption(opt => opt.setName('silent').setDescription('Whether to conduct this action silently').setRequired(false))
            )
            .addSubcommand(opt =>
                opt.setName('unlock')
                    .setDescription('Unlocks the specific channel')
                    .addChannelOption(opt => opt.setName('channel').setDescription('Select a channel').setRequired(true).addChannelTypes(...[ChannelType.GuildText]))
                    .addBooleanOption(opt => opt.setName('silent').setDescription('Whether to conduct this action silently').setRequired(false))
            )
            
        this.createSlash(builder)
    }
    async execute(interaction, res, t) {
        const opt = interaction.options.getSubcommand();
        const str = interaction.options.getChannel('channel');

        await interaction.deferReply(interaction.options.getBoolean("silent") ? { flags: MessageFlags.Ephemeral } : {});

        if (!str) return this.client.util.safeReply(interaction, {
            embeds: [this.client.managers.embed.error.cmdError(t('general:cNotFound'), t)],
        })

        if (opt === "lock") {
            await str.permissionOverwrites.edit(interaction.guild.id, {
                SendMessages: false
            })

            const reply = this.client.managers.embed.custom()
                .setAuthor({ name: t('commands:moderation.lockdown.data.lock.title'), iconURL: interaction.guild.iconURL({ dynamic: true }) })
                .setDescription(t('commands:moderation.lockdown.data.lock.description', { channel: str.toString(), user: interaction.user.toString() }), interaction.guild.iconURL({
                    dynamic: true
                }))
                .setColor(this.client.config.colors.default)

            this.client.util.safeReply(interaction, {
                embeds: [reply]
            })
        } else if (opt === 'unlock') {
            await str.permissionOverwrites.edit(interaction.guild.id, {
                SendMessages: null
            })

            const reply = this.client.managers.embed.custom()
                .setAuthor({ name: t('commands:moderation.lockdown.data.unlock.title'), iconURL: interaction.guild.iconURL({ dynamic: true }) })
                .setDescription(t('commands:moderation.lockdown.data.unlock.description', { channel: str.toString(), user: interaction.user.toString() }), interaction.guild.iconURL({
                    dynamic: true
                }))
                .setColor(this.client.config.colors.default)

            this.client.util.safeReply(interaction, {
                embeds: [reply]
            })
        }
    }
}