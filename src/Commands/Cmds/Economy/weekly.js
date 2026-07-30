const Command = require('@structures/Command')
const { SlashCommandBuilder } = require('@discordjs/builders')

module.exports = class extends Command {
    constructor(...args) {
        super(...args, {
            name: "weekly",
            description: "Claim your weekly rewards",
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

        const isInCooldown = ecoProfile.cooldowns.weeklyCD;

        if (isInCooldown && isInCooldown > Date.now()) return interaction.editReply({
            embeds: [this.client.managers.embed.error.cmdError(t("commands:economy.weekly.data.onCooldown", { remaining: this.client.util.formatDuration(isInCooldown - Date.now()) }), t)]
        });

        ecoProfile.cooldowns.weeklyCD = Date.now() + 604800000;
        ecoProfile.balance.money += 1000;

        await interaction.member.updateEcoProfile({ cooldowns: ecoProfile.cooldowns, balance: ecoProfile.balance })

        return interaction.editReply({
            embeds: [this.client.managers.embed.embed(interaction).setDescription(t('commands:economy.weekly.data.success'))]
        })
    }
}