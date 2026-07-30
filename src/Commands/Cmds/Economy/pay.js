const Command = require('@structures/Command')
const { SlashCommandBuilder } = require('@discordjs/builders')

module.exports = class extends Command {
    constructor(...args) {
        super(...args, {
            name :"pay",
            description: "Pay money to another user",
            category: "Economy",
            type: "slash"
        })
        const builder = new SlashCommandBuilder()
            .setName(this.name)
            .setDescription(this.description)
            .addUserOption(opt => opt.setName('user').setDescription('The user to receive this payment').setRequired(true))
            .addNumberOption(opt => opt.setName('number').setDescription('Amount to pay the user').setRequired(true))
            
        this.createSlash(builder)
    }
    async execute(interaction, res, t) {
        await interaction.deferReply()
        
        const member = interaction.options.getMember('user');
        const amount = interaction.options.getNumber('number');

        if (!member) return interaction.editReply({
            embeds: [this.client.managers.embed.error.cmdError(t('general:uNotFound'), t)]
        });

        const receiverProfile = await member.fetchEcoProfile();
        const payerProfile = await interaction.member.fetchEcoProfile() || await interaction.member.createEcoProfile();

        if (!receiverProfile) return interaction.editReply({
            embeds: [this.client.managers.embed.error.cmdError(t('commands:economy.pay.data.rNoEp'), t)]
        })

        if (payerProfile.balance.money < amount) return interaction.editReply({
            embeds: [this.client.managers.embed.error.cmdError(t('commands:economy.pay.data.insufficient'), t)]
        })
        
        payerProfile.balance.money = payerProfile.balance.money -= amount;
        receiverProfile.balance.money = receiverProfile.balance.money += amount;

        await interaction.member.updateEcoProfile({ balance: payerProfile.balance })
        await member.updateEcoProfile({ balance: receiverProfile.balance })

        return interaction.editReply({
            embeds: [this.client.managers.embed.embed(interaction).setDescription(t('commands:economy.pay.data.success'))]
        })
    }
}