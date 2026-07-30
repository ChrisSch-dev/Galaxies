const Command = require('@structures/Command');
const { SlashCommandBuilder } = require('@discordjs/builders')

module.exports = class extends Command {
    constructor(...args) {
        super(...args, {
            name: "eco-manage",
            description: "Manage the Economy System in this server",
            category: 'Economy',
            userPermissions: ['ManageGuild'],
            type: "slash"
        })
        const builder = new SlashCommandBuilder()
            .setName(this.name)
            .setDescription(this.description)
            .addSubcommandGroup(opt =>
                opt.setName('user').setDescription('Manage Users')
                    .addSubcommand(opt => opt.setName('set').setDescription('Set the balance of the specified user')
                        .addUserOption(opt => opt.setName('user').setDescription('Select a user').setRequired(true))
                        .addNumberOption(opt => opt.setName('balance').setDescription('New balance of the user').setRequired(true))
                        .addStringOption(opt => opt.setName('source').setDescription('Add the new balance to...').setRequired(true).addChoices(...[
                            { name: "Bank", value: 'bank' },
                            { name: "Balance", value: 'money' },
                        ]))
                    )
                    .addSubcommand(opt => opt.setName('add').setDescription('Adds a specified amount of balance to the specified user')
                        .addUserOption(opt => opt.setName('user').setDescription('Select a user').setRequired(true))
                        .addNumberOption(opt => opt.setName('balance').setDescription('Amount to add').setRequired(true))
                        .addStringOption(opt => opt.setName('source').setDescription('Remove the balance from...').setRequired(true).addChoices(...[
                            { name: "Bank", value: 'bank' },
                            { name: "Balance", value: 'money' },
                        ]))
                    )
                    .addSubcommand(opt => opt.setName('remove').setDescription('Removes a specified amount of balance from the specified user')
                        .addUserOption(opt => opt.setName('user').setDescription('Select a user').setRequired(true))
                        .addNumberOption(opt => opt.setName('balance').setDescription('Amount to remove').setRequired(true))
                        .addStringOption(opt => opt.setName('source').setDescription('Set the new balance to...').setRequired(true).addChoices(...[
                            { name: "Bank", value: 'bank' },
                            { name: "Balance", value: 'money' },
                        ]))
                    )
            )
            .addSubcommandGroup(opt =>
                opt.setName('server').setDescription('Manage Guild')
                    .addSubcommand(opt => opt.setName('reset').setDescription('Reset the entire server\'s economy (This will reset Balance and Cooldowns)'))
                    .addSubcommand(opt => opt.setName('economy').setDescription('Displays the entire server\'s economy'))
            )
            
        this.createSlash(builder)
    }
    async execute(interaction, res, t) {
        await interaction.deferReply()
        
        const subGroup = interaction.options.getSubcommandGroup()
        const group = interaction.options.getSubcommand()

        if (subGroup === 'user') {
            const user = interaction.options.getMember('user');
            const amount = interaction.options.getNumber('balance')
            const source = interaction.options.getString('source');
            let text = "";

            if (!user) return interaction.editReply({
                embeds: [this.client.managers.embed.error.cmdError(t('general:uNotFound'), t)]
            });

            const ecoProfile = await user.fetchEcoProfile();
            if (!ecoProfile) return interaction.editReply({
                embeds: [this.client.managers.embed.error.cmdError(t('commands:economy.eco-manage.data.epNotFound'), t)]
            })

            if (group === 'add') {
                ecoProfile.balance[source] += amount;

                text = t('commands:economy.eco-manage.data.balAdd', { amount: amount.toString(), user: user.toString(), location: source.replace('money', 'balance') })
            } else if (group === 'remove') {
                if (amount > ecoProfile.balance[source]) {
                    interaction.editReply({
                        embeds: [this.client.managers.embed.error.cmdError(t('commands:economy.eco-manage.data.insufficient', { location: source.replace('money', 'balance') }), t)]
                    })

                    return;
                }
                ecoProfile.balance[source] -= amount;

                text = t('commands:economy.eco-manage.data.balRemove', { amount, user: user.toString(), location: source.replace('money', 'balance') })
            } else if (group === 'set') {
                ecoProfile.balance[source] = amount;

                text = t('commands:economy.eco-manage.data.balSet', { user: user.toString(), location: source.replace('money', 'balance'), amount: String(amount) })
            }

            await user.updateEcoProfile({
                balance: ecoProfile.balance
            })

            return interaction.editReply({
                embeds: [this.client.managers.embed.embed(interaction).setDescription(text)]
            })
        } else if (subGroup === 'server') {
            if (group === 'reset') {
                const msg = await interaction.editReply({
                    embeds: [this.client.managers.embed.embed(interaction).setDescription(t('commands:economy.eco-manage.data.sReset'))]
                });

                const query = await this.client.managers.database.models.economyprofile.model.findAll({ where: { guildid: interaction.guild.id } })

                if (!query.length) return msg.edit({
                    embeds: [this.client.managers.embed.error.cmdError(t('commands:economy.eco-manage.data.noEpInGuild'), t)]
                })

                await this.client.managers.database.models.economyprofile.model.destroy({ where: { guildid: interaction.guild.id }, force: true })

                return interaction.editReply({
                    embeds: [this.client.managers.embed.embed(interaction).setDescription(t('commands:economy.eco-manage.data.resetSuccess'))]
                })
            } else if (group === 'economy') {
                const query = await this.client.managers.database.models.economyprofile.model.findAll({ where: { guildid: interaction.guild.id } })

                if (!query.length) return interaction.editReply({
                    embeds: [this.client.managers.embed.error.cmdError(t('commands:economy.eco-manage.data.ecoNotFound'), t)]
                });

                await interaction.editReply({
                    embeds: [this.client.managers.embed.embed(interaction).setDescription(t('commands:economy.eco-manage.data.calTotalGuildAmt'))]
                });

                let totalBankValue = 0,
                    totalMoneyValue = 0

                for (const ecoProf of query) {
                    totalMoneyValue += ecoProf.balance.money;
                    totalBankValue += ecoProf.balance.bank;
                }

                interaction.editReply({
                    embeds: [this.client.managers.embed.embed(interaction).setDescription(`*${t('commands:economy.eco-manage.data.accVal')}*\n\n${t('commands:economy.eco-manage.data.monVal')}: $${totalMoneyValue}\n${t('commands:economy.eco-manage.data.bankVal')}: $${totalBankValue}\n${t('commands:economy.eco-manage.data.totalBal')}: $${totalMoneyValue += totalBankValue}`)]
                })
            }
        }
    }
}