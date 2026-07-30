const Command = require('@structures/Command');
const { SlashCommandBuilder } = require('@discordjs/builders');
const { MessageFlags } = require("discord.js")

module.exports = class extends Command {
    constructor(...args) {
        super(...args, {
            name: "afk",
            description: "Set you as AFK",
            category: "Utility",
            type: "slash"
        })
        const slash = new SlashCommandBuilder()
            .setName(this.name)
            .setDescription(this.description)
            .addStringOption(opt => opt.setName('reason').setDescription('Reason for AFK'))
            
        this.createSlash(slash);
    }
    async execute(interaction, res, t) {
        const string = interaction.options.getString('reason') || t('commands:utility.afk.data.afkDefault')

        const check = await interaction.member.getAFK();
        if (check) return this.client.util.safeReply(interaction, {
            content: t('commands:utility.afk.data.alrdyAFK'),
            flags: MessageFlags.Ephemeral
        });

        await interaction.member.createAFK(Date.now(), string).catch(err => {
            this.client.logger.error(err);

            return this.client.util.safeReply(interaction, {
                content: t('general:dbErr'),
                flags: MessageFlags.Ephemeral
            })
        })

        interaction.reply({
            content: t('commands:utility.afk.data.success', { string })
        })
    }
}