const Command = require('@structures/Command')
const { SlashCommandBuilder } = require('@discordjs/builders')
const jobs = ['Full-Stack Developer', 'Back-End Developer', 'Front-End Developer', 'Doctor', 'Teacher', 'Technician', 'Baker'];

module.exports = class extends Command {
    constructor(...args) {
        super(...args, {
            name: "work",
            description: "Work so that you can get money!",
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

        const isInCooldown = ecoProfile.cooldowns.workCD;

        if (isInCooldown && isInCooldown > Date.now()) return interaction.editReply({
            embeds: [this.client.managers.embed.error.cmdError(t('commands:economy.work.data.onCooldown', { remaining: this.client.util.formatDuration(isInCooldown - Date.now()) }), t)]
        });

        ecoProfile.cooldowns.workCD = Date.now() + 300000;
        const salary = this.client.util.randomizeNumber(150, 300);
        ecoProfile.balance.money += salary;

        await interaction.member.updateEcoProfile({ cooldowns: ecoProfile.cooldowns, balance: ecoProfile.balance })

        return interaction.editReply({
            embeds: [this.client.managers.embed.embed(interaction).setDescription(t('commands:economy.work.data.success', { job: jobs[Math.floor(Math.random() * jobs.length)], salary: String(salary) }))]
        })
    }
}