const Command = require('@structures/Command')
const { SlashCommandBuilder } = require('@discordjs/builders')

module.exports = class extends Command {
    constructor(...args) {
        super(...args, {
            name: "daily",
            description: "Claim your daily rewards",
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

        const isInCooldown = ecoProfile.cooldowns.dailyCD;

        if (isInCooldown && isInCooldown > Date.now()) return interaction.editReply({
            embeds: [this.client.managers.embed.error.cmdError(t('commands:economy.daily.data.onCooldown', { remaining: this.client.util.formatDuration(isInCooldown - Date.now()) }), t)]
        });

        ecoProfile.cooldowns.dailyCD = Date.now() + 86400000;
        ecoProfile.balance.money += 500;

        await interaction.member.updateEcoProfile({
            cooldowns: ecoProfile.cooldowns,
            balance: ecoProfile.balance
        })

        return interaction.editReply({
            embeds: [this.client.managers.embed.embed(interaction).setDescription(t('commands:economy.daily.data.success'))]
        })
    }
}