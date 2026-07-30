const Command = require('@structures/Command');
const { SlashCommandBuilder } = require('@discordjs/builders');

module.exports = class extends Command {
    constructor(...args) {
        super(...args, {
            name: "pauseinvites",
            description: "Pause/Resume invites for the current server",
            category: "Administrator",
            userPermissions: ['ManageGuild'],
            botPermissions: ['ManageGuild'],
            type: "slash"
        })
        const builder = new SlashCommandBuilder()
            .setName(this.name)
            .setDescription(this.description)
            .addBooleanOption(opt => opt.setName('status').setDescription('Pause invites or Resume invites').setRequired(true))
            
        this.createSlash(builder)
    }
    async execute(interaction, res, t) {
        await interaction.deferReply()

        const boolean = interaction.options.getBoolean('status');

        await interaction.guild.disableInvites(boolean);

        return interaction.editReply({
            embeds: [this.client.managers.embed.embed(interaction).setDescription(t('commands:admin.pauseinvites.data.msg', { status: `${boolean ? "paused" : "resumed"}` }))]
        })
    }
}