const Command = require('@structures/Command')
const { SlashCommandBuilder } = require('@discordjs/builders')

module.exports = class extends Command {
    constructor(...args) {
        super(...args, {
            name: "balance",
            description: "Display your balance",
            category: "Economy",
            type: "slash",
        })
        const builder = new SlashCommandBuilder()
            .setName(this.name)
            .setDescription(this.description)
            
        this.createSlash(builder)
    }
    async execute(interaction, res, t) {
        await interaction.deferReply()
        
        const ecoProfile = await interaction.member.fetchEcoProfile() || await interaction.member.createEcoProfile()

        return interaction.editReply({
            embeds: [this.client.managers.embed.embed(interaction).setDescription(`${t('commands:economy.balance.data.bal')}: $${ecoProfile.balance.money}\n${t('commands:economy.balance.data.ba')}: $${ecoProfile.balance.bank}`)]
        })
    }
}