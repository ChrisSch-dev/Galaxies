const Command = require('@structures/Command')
const { SlashCommandBuilder } = require('@discordjs/builders');

module.exports = class extends Command {
    constructor(...args) {
        super(...args, {
            name: "eco-cooldowns",
            description: "Displays all your Economy Cooldowns",
            category: "Economy",
            type: "slash",
        })
        const builder = new SlashCommandBuilder()
            .setName(this.name)
            .setDescription(this.description)
            
        this.createSlash(builder);
    }
    async execute(interaction, res, t) {
        await interaction.deferReply()

        const ecoProfile = await interaction.member.fetchEcoProfile() || await interaction.member.createEcoProfile();
        const { cooldowns } = ecoProfile
        const embed = this.client.managers.embed.embed(interaction);

        const nowLocal = t('commands:economy.eco-cooldown.data.now')

        const ReadableCooldowns = {
            Daily: cooldowns.dailyCD > Date.now() ? this.client.util.formatDuration(cooldowns.dailyCD - Date.now()) : nowLocal,
            Weekly: cooldowns.weeklyCD > Date.now() ? this.client.util.formatDuration(cooldowns.weeklyCD - Date.now()) : nowLocal,
            Work: cooldowns.workCD > Date.now() ? this.client.util.formatDuration(cooldowns.workCD - Date.now()) : nowLocal,
            Rob: cooldowns.robCD > Date.now() ? this.client.util.formatDuration(cooldowns.robCD - Date.now()) : nowLocal,
        };

        for (const obj of Object.keys(ReadableCooldowns)) embed.addFields({
            name: `${obj} Cooldown`,
            value: t('commands:economy.eco-cooldown.data.clIn', { time: ReadableCooldowns[obj] })
        });

        return interaction.editReply({
            embeds: [embed]
        })
    }
}