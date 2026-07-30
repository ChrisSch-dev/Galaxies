const Command = require('@structures/Command')
const { SlashCommandBuilder } = require('@discordjs/builders');
const i18next = require('i18next')
const { MessageFlags } = require('discord.js')

module.exports = class extends Command {
    constructor(...args) {
        super(...args, {
            name: 'kick',
            description: 'Kicks the specified user',
            category: 'Moderation',
            userPermissions: ['KickMembers'],
            botPermissions: ['KickMembers'],
            type: "slash"
        })
        const builder = new SlashCommandBuilder()
            .setName(this.name)
            .setDescription(this.description)
            .addUserOption(opt => opt.setName('target').setDescription('Select a user!').setRequired(true))
            .addStringOption(opt => opt.setName('reason').setDescription('Reason for issuing this kick').setRequired(false))
            .addBooleanOption(opt => opt.setName('silent').setDescription('Whether to conduct this action silently').setRequired(false))
            
        this.createSlash(builder);
    }
    async execute(interaction, res, t) {
        const user = interaction.options.getMember('target');
        const reason = interaction.options.getString('reason') || "No Reason Specified"

        await interaction.deferReply(interaction.options.getBoolean("silent") ? { flags: MessageFlags.Ephemeral } : {});

        const author = await interaction.guild.members.fetch(interaction.user.id)

        if (!user) return this.client.util.safeReply(interaction, {
            embeds: [this.client.managers.embed.error.cmdError(t('general:uNotFound'), t)],
        })
        if (user.id === interaction.user.id) return this.client.util.safeReply(interaction, {
            embeds: [this.client.managers.embed.error.cmdError(t('commands:moderation.punishSelf'), t)],
        })
        if (user.id === interaction.guild.ownerID) return this.client.util.safeReply(interaction, {
            embeds: [this.client.managers.embed.error.cmdError(t('commands:moderation.punishOwn'), t)],
        })
        if (author.roles.highest.position <= user.roles.highest.position) return this.client.util.safeReply(interaction, {
            embeds: [this.client.managers.embed.error.cmdError(t('commands:moderation.higherAuthority'), t)],
        })
        if (user.id === this.client.user.id) return this.client.util.safeReply(interaction, {
            embeds: [this.client.managers.embed.error.cmdError(t('commands:moderation.punishClient'), t)],
        })
        if (!user.kickable) return this.client.util.safeReply(interaction, {
            embeds: [this.client.managers.embed.error.cmdError(t('commands:moderation.kick.data.unable'), t)],
        })

        const victimLocale = i18next.getFixedT(await (user.user.fetchProfile(true)).locales || 'en-US')

        await user.kick(`${interaction.user.tag} ${reason}`)
        await user.send(victimLocale('commands:moderation.kick.data.dmMsg', { gName: interaction.guild.name, mod: interaction.user.toString(), reason })).catch(() => { })

        const reply = this.client.managers.embed.custom()
            .setAuthor({ name: t('commands:moderation.kick.data.embed.title'), iconURL: interaction.guild.iconURL({ dynamic: true }) })
            .setDescription(t('commands:moderation.kick.data.embed.description', { victim: user.toString(), reason }), interaction.guild.iconURL({
                dynamic: true
            }))
            .setColor(this.client.config.colors.failed)

        await this.client.util.safeReply(interaction, { embeds: [reply] })
    }
}