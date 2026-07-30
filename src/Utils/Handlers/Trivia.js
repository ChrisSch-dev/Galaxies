const { ButtonStyle, ActionRowBuilder, ButtonBuilder } = require('discord.js')
const { decode } = require('html-entities')
const i18next = require('i18next');

module.exports = class Trivia {
    /**
     * 
     * @param {import('discord.js').CommandInteraction} interaction 
     * @param {import('../../../Structures/Client')} client 
     */
    constructor(interaction, client) {
        this.interaction = interaction;
        this.client = client;

        this.t = async(string, args = {}) => {
            const a = await interaction.user.fetchProfile();

            const locale = i18next.getFixedT(a?.locales || "en-US")

            return locale(string, args)
        }
    }
    async startGame() {
        await this.interaction.deferReply();

        const res = await this.client.util.request("https://opentdb.com/api.php?amount=1&type=boolean")

        const truth = new ButtonBuilder().setLabel('True').setStyle(ButtonStyle.Success).setCustomId('true')
        const lie = new ButtonBuilder().setLabel('False').setStyle(ButtonStyle.Danger).setCustomId('false')
        const row = new ActionRowBuilder().addComponents([truth, lie]);
        const msg = await this.interaction.editReply({
            embeds: [this.client.managers.embed.embed(this.interaction).setTitle(await (this.t('interactions:trivia.title'))).setDescription(await (this.t('interactions:trivia.description', { question: decode(res.results[0].question), category: res.results[0].category, diff: res.results[0].difficulty })))],
            components: [row],
        })

        const collector = msg.createMessageComponentCollector({
            time: 60000,
        })

        collector.on('collect', async (btn) => {
            await btn.deferUpdate();

            if (btn.user.id !== this.interaction.user.id) return;

            switch (btn.customId) {
                case 'true':
                    if (res.results[0].correct_answer === 'True') {
                        msg.edit({
                            embeds: [this.client.managers.embed.embed(this.interaction).setDescription(`${this.client.config.emotes.success} ${await (this.t('interactions:trivia.guessCorrect'))}`)],
                            components: []
                        })
                    } else {
                        msg.edit({
                            embeds: [this.client.managers.embed.embed(this.interaction).setDescription(`${this.client.config.emotes.error} ${await (this.t('interactions:trivia.guessIncorrect'))}`)],
                            components: []
                        })
                    }
                    collector.stop('Option Picked')
                    break;
                case 'false':
                    if (res.results[0].correct_answer === 'False') {
                        msg.edit({
                            embeds: [this.client.managers.embed.embed(this.interaction).setDescription(`${this.client.config.emotes.success} ${await (this.t('interactions:trivia.guessCorrect'))}`)],
                            components: []
                        })
                    } else {
                        msg.edit({
                            embeds: [this.client.managers.embed.embed(this.interaction).setDescription(`${this.client.config.emotes.error} ${await (this.t('interactions:trivia.guessIncorrect'))}`)],
                            components: []
                        })
                    }
                    collector.stop('Option Picked')
                    break;
            }
        })

        collector.on('end', async (collected, reason) => {
            if (reason === 'time') return msg.edit({
                embeds: [this.client.managers.embed.custom().setTitle(`${await (this.t('interactions:trivia.title'))}`).setAuthor({
                    name: this.interaction.user.tag, iconURL: this.interaction.user.avatarURL({
                        dynamic: true
                    })
                }).setDescription(`${await (this.t('general:timeout'))}`)],
                components: []
            }).catch(() => { })
        })
    }
}