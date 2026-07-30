const Command = require('@structures/Command')
const { SlashCommandBuilder } = require('@discordjs/builders')

module.exports = class extends Command {
    constructor(...args) {
        super(...args, {
            name: "bank",
            description: "Deposit or withdraw money from your bank",
            category: "Economy",
            type: "slash",
        })
        const builder = new SlashCommandBuilder()
            .setName(this.name)
            .setDescription(this.description)
            .addSubcommand(opt =>
                opt.setName('deposit').setDescription('Deposit money into your bank')
                    .addNumberOption(opt => opt.setName('amount').setDescription('Amount to deposit').setRequired(true))
            )
            .addSubcommand(opt =>
                opt.setName('withdraw').setDescription('Withdraw money from your bank')
                    .addNumberOption(opt => opt.setName('amount').setDescription('Amount to withdraw').setRequired(true))
            )
            
        this.createSlash(builder)
    }
    async execute(interaction, res, t) {
        await interaction.deferReply()
        
        const ecoProfile = await interaction.member.fetchEcoProfile() || await interaction.member.createEcoProfile()
        const sub = interaction.options.getSubcommand()
        const amount = interaction.options.getNumber('amount')
        let text = "";

        if (sub === 'deposit') {
            if (amount > ecoProfile.balance.money) return interaction.editReply({
                embeds: [this.client.managers.embed.error.cmdError(t('commands:economy.bank.data.insufficientSelf'), t)]
            });

            ecoProfile.balance.money = ecoProfile.balance.money -= amount;
            ecoProfile.balance.bank = ecoProfile.balance.bank += amount;

            text = t('commands:economy.bank.data.depositSuccess', { amount: String(amount) })
        } else if (sub === 'withdraw') {
            if (amount > ecoProfile.balance.bank) return interaction.editReply({
                embeds: [this.client.managers.embed.error.cmdError(t('commands:economy.bank.data.insufficientBank'), t)]
            });

            ecoProfile.balance.money = ecoProfile.balance.money += amount;
            ecoProfile.balance.bank = ecoProfile.balance.bank -= amount;

            text = t('commands:economy.bank.data.withdraw', { amount: String(amount) })
        }

        await interaction.member.updateEcoProfile({ balance: ecoProfile.balance })

        return interaction.editReply({
            embeds: [this.client.managers.embed.embed(interaction).setDescription(text)]
        })
    }
}