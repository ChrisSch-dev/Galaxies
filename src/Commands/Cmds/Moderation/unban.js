const Command = require('@structures/Command')
const { SlashCommandBuilder } = require('@discordjs/builders')
const { MessageFlags } = require('discord.js')

module.exports = class extends Command {
    constructor(...args) {
        super(...args, {
            name: "unban",
            description: "Unbans the specified user",
            category: "Moderation",
            userPermissions: ['BanMembers'],
            botPermissions: ['BanMembers'],
            type: "slash"
        })
        const builder = new SlashCommandBuilder()
            .setName(this.name)
            .setDescription(this.description)
            .addStringOption(opt => opt.setName('target').setDescription('User ID').setRequired(true))
            .addBooleanOption(opt => opt.setName('silent').setDescription('Whether to conduct this action silently').setRequired(false))
            
        this.createSlash(builder);
    }
    async execute(interaction, res, t) {
        const str = interaction.options.getString('target')

        await interaction.deferReply(interaction.options.getBoolean("silent") ? { flags: MessageFlags.Ephemeral } : {});

        if (isNaN(str)) return this.client.util.safeReply(interaction, {
            embeds: [this.client.managers.embed.error.cmdError(t('commands:moderation.unban.data.inputNotNum'), t)],
        })

        await this.client.users.fetch(str).catch(() => {
            return this.client.util.safeReply(interaction, {
                embeds: [this.client.managers.embed.error.cmdError(t('general:uNotFound'), t)],
            })
        })

        const banned = await interaction.guild.bans.fetch({ user: str, cache: false }).catch(() => { })
        if (!banned) return this.client.util.safeReply(interaction, {
            embeds: [this.client.managers.embed.error.cmdError(t('commands:moderation.unban.data.notbanned'), t)],
        })

        await interaction.guild.members.unban(str)
        const reply = this.client.managers.embed.custom()
            .setAuthor({ name: t('commands:moderation.unban.data.unban.title'), iconURL: interaction.guild.iconURL({ dynamic: true }) })
            .setDescription(t('commands:moderation.unban.data.unban.description', { user: banned.user.tag }), interaction.guild.iconURL({
                dynamic: true
            }))
            .setColor(this.client.config.colors.failed)

        await this.client.util.safeReply(interaction, { embeds: [reply] })
    }
}