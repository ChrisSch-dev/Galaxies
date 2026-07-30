const Command = require('@structures/Command');
const { SlashCommandBuilder } = require('@discordjs/builders')

module.exports = class extends Command {
    constructor(...args) {
        super(...args, {
            name: "rob",
            description: "Robs a user",
            category: "Economy",
            type: "slash",
        })
        const builder = new SlashCommandBuilder()
            .setName(this.name)
            .setDescription(this.description)
            .addUserOption(opt => opt.setName('user').setDescription('User to rob').setRequired(true))
            
        this.createSlash(builder)
    }
    async execute(interaction, res, t) {
        await interaction.deferReply()
        
        const user = interaction.options.getMember('user');

        if (!user) return interaction.editReply({
            embeds: [this.client.managers.embed.error.cmdError(t('general:uNotFound'), t)]
        })

        const victimProfile = await user.fetchEcoProfile()
        const actorProfile = await user.fetchEcoProfile() || await user.createEcoProfile();

        const isInCooldown = actorProfile.cooldowns.robCD;
        if (isInCooldown && isInCooldown > Date.now()) return interaction.editReply({
            embeds: [this.client.managers.embed.error.cmdError(t('commands:economy.rob.data.onCooldown', { remaining: this.client.util.formatDuration(isInCooldown - Date.now()) }), t)]
        })

        if (!victimProfile) return interaction.editReply({
            embeds: [this.client.managers.embed.error.cmdError(t('commands:economy.rob.data.vNoEp'), t)]
        })

        if (victimProfile.balance.money < 150) return interaction.editReply({
            embeds: [this.client.managers.embed.error.cmdError(t('commands:economy.rob.data.belowStandard'), t)]
        })

        const succession = this.client.util.randomizeNumber(1, 100) <= 50 ? 'success' : 'failed' // less than 50 = success, more = failed
        const stolenBal = this.client.util.randomizeNumber(100, victimProfile.balance.money / 2);
        // temporary method to get stolen balance, hopefully will be changed to scale from x in the future.

        actorProfile.cooldowns.robCD = Date.now() + 7200000;

        if (succession === 'failed') {
            const fine = this.client.util.randomizeNumber(100, actorProfile.balance.money / 2)
            actorProfile.balance.money =- fine;

            await interaction.member.updateEcoProfile({ balance: actorProfile.balance, cooldowns: actorProfile.cooldowns })

            return interaction.editReply({
                embeds: [this.client.managers.embed.custom().setDescription(t('commands:economy.rob.data.caught', { amount: String(fine) }))]
            });
        } else if (succession === 'success') {
            victimProfile.balance.money =- stolenBal;
            actorProfile.balance.money += stolenBal;

            await interaction.member.updateEcoProfile({ balance: actorProfile.balance, cooldowns: actorProfile.cooldowns })
            await user.updateEcoProfile({ balance: victimProfile.balance })

            return interaction.editReply({
                embeds: [this.client.managers.embed.embed(interaction).setDescription(t('commands:economy.rob.data.success', { bal: String(stolenBal), user: user.toString() }))]
            })
        }
    }
}