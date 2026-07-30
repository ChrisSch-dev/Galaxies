const Command = require('@structures/Command')
const { SlashCommandBuilder } = require('@discordjs/builders')
const { ChannelType } = require('discord.js')

module.exports = class extends Command {
    constructor(...args) {
        super(...args, {
            name: "managechannel",
            description: "Creates/Deletes a channel",
            category: "Moderation",
            userPermissions: ['ManageRoles'],
            botPermissions: ['ManageRoles'],
            type: "slash"
        })
        const builder = new SlashCommandBuilder()
            .setName(this.name)
            .setDescription(this.description)
            .addSubcommand(opt =>
                opt.setName('create')
                    .setDescription('Creates a channel')
                    .addStringOption(opt => opt.setName('name').setDescription('The channel name').setRequired(true))
                    .addStringOption(opt => opt.setName('type').setDescription('The channel type').setRequired(true)
                        .addChoices(...[
                            { name: "Text", value: 'text' },
                            { name: "Voice", value: 'voice' },
                        ])
                    )
            )
            .addSubcommand(opt =>
                opt.setName('delete')
                    .setDescription('Deletes a channel')
                    .addChannelOption(opt => opt.setName('channel').setDescription('Select a channel to delete').setRequired(true))
            )
            
        this.createSlash(builder)
    }
    async execute(interaction, res, t) {
        const sub = interaction.options.getSubcommand()

        if (sub === "create") {
            const name = interaction.options.getString('name')
            const type = interaction.options.getString('type')

            if (name.length > 100) return this.client.util.safeReply(interaction, {
                embeds: [this.client.managers.embed.error.cmdError(t('commands:moderation.managechannel.data.inputExceed'), t)],
            })

            const channel = await interaction.guild.channels.create({
                name: name,
                type: type === 'text' ? ChannelType.GuildText : ChannelType.GuildVoice,
                reason: t('commands:moderation.managechannel.data.createReason', { user: interaction.user.username, name })
            })

            return interaction.reply({
                embeds: [this.client.managers.embed.embed(interaction).setDescription(t('commands:moderation.managechannel.data.create.description', { channel: channel.toString() }))]
            })
        } else if (sub === 'delete') {
            const channel = interaction.options.getChannel('channel');

            if ([interaction.guild.systemChannelId, interaction.guild.rulesChannelId, interaction.guild.publicUpdatesChannelId].includes(channel.id)) return this.client.util.safeReply(interaction, {
                content: `${this.client.config.emotes.error} ${t('commands:moderation.managechannel.data.delInvalidChan')}`,
            })

            await interaction.guild.channels.delete(channel.id, t('commands:moderation.managechannel.data.deleteReason', { user: interaction.user.username, name: channel.name }))

            return interaction.reply({
                embeds: [this.client.managers.embed.embed(interaction).setDescription(t('commands:moderation.managechannel.data.delete.description', { channel: channel.name }))]
            })
        }
    }
}