const Command = require('@structures/Command')
const { SlashCommandBuilder } = require("@discordjs/builders")

module.exports = class extends Command {
    constructor(...args) {
        super(...args, {
            name: 'echo',
            category: 'Utility',
            description: 'Send a message with the specified text',
            type: "slash"
        })
        const builder = new SlashCommandBuilder()
            .setName(this.name)
            .setDescription(this.description)
            .addStringOption(option => option.setName('input').setDescription('Message to sent').setRequired(true))
            
        this.createSlash(builder)
    }
    async execute(interaction, res, t) {
        const string = interaction.options.getString('input');

        if (string.length > 900) return this.client.util.safeReply(interaction, {
            embeds: [this.client.managers.embed.error.cmdError(t('commands:utility.echo.data.inputExceed'), t)]
        })

        interaction.reply(`${string}\n\n- ${interaction.user.tag}`)
    }
}