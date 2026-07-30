const { ButtonStyle, ButtonBuilder, ActionRowBuilder } = require('discord.js')
const Command = require('@structures/Command')
const { SlashCommandBuilder } = require("@discordjs/builders")

module.exports = class extends Command {
    constructor(...args) {
        super(...args, {
            name: 'coinflip',
            category: 'Fun',
            description: 'Flip a coin!',
            type: "slash",
        })
        const builder = new SlashCommandBuilder()
            .setName(this.name)
            .setDescription(this.description)
            
        this.createSlash(builder)
    }
    async execute(interaction, res, t) {
        const heads = new ButtonBuilder().setStyle(ButtonStyle.Secondary).setLabel(t('commands:fun.coinflip.data.heads')).setCustomId('Heads')
        const tails = new ButtonBuilder().setStyle(ButtonStyle.Secondary).setLabel(t('commands:fun.coinflip.data.tails')).setCustomId('Tails')
        const row = new ActionRowBuilder().addComponents([heads, tails]);

        const msg = await interaction.reply({
            embeds: [this.client.managers.embed.embed(interaction).setTitle(t('commands:fun.coinflip.data.title')).setDescription(t('commands:fun.coinflip.data.description'))],
            components: [row],
        });

        const option = [t('commands:fun.coinflip.data.heads'), t('commands:fun.coinflip.data.tails')][Math.floor(Math.random() * 2)];

        const collector = msg.createMessageComponentCollector({
            time: 30000
        });

        collector.on("collect", async (i) => {
            await i.deferUpdate();

            if (i.user.id !== interaction.user.id) return;

            await collector.stop("clicked")
            if (i.customId === option) {
                return msg.edit({
                    embeds: [this.client.managers.embed.embed(interaction).setTitle(t('commands:fun.coinflip.data.title')).setDescription(t('commands:fun.coinflip.data.win', { author: interaction.user.tag, choice: i.customId, result: option }))],
                    components: []
                })
            } else {
                return msg.edit({
                    embeds: [this.client.managers.embed.embed(interaction).setTitle(t('commands:fun.coinflip.data.title')).setDescription(t('commands:fun.coinflip.data.lost', { author: interaction.user.tag, choice: i.customId, result: option }))],
                    components: []
                })
            }
        })
        collector.on("end", async (_, reason) => {
            if (reason !== 'clicked') {
                await msg.edit({
                    embeds: [this.client.managers.embed.embed(interaction).setTitle(t('commands:fun.coinflip.data.title')).setDescription(t('commands:fun.coinflip.data.timeout'))],
                    components: []
                }).catch(() => { })
            }
        })
    }
}