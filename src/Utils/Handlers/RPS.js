const { ButtonBuilder, ButtonStyle, ActionRowBuilder } = require('discord.js')
const i18next = require('i18next')

module.exports = class RPS {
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

            const locale = i18next.getFixedT(a?.locales || 'en-US')

            return locale(string, args);
        }
    }
    async startGame() {
        let rock = new ButtonBuilder().setLabel('🌑').setStyle(ButtonStyle.Success).setCustomId('rock')
        let paper = new ButtonBuilder().setLabel('📃').setStyle(ButtonStyle.Success).setCustomId('paper')
        let scissors = new ButtonBuilder().setLabel('✂️').setStyle(ButtonStyle.Success).setCustomId('scissors')
        let row = new ActionRowBuilder().addComponents([rock, paper, scissors]);

        let embed = this.client.managers.embed.custom().setTitle(await (this.t('interactions:rps.title'))).setAuthor({
            name: this.interaction.user.tag, iconURL: this.interaction.user.avatarURL({
                dynamic: true
            })
        }).setColor(this.client.config.colors.default);

        embed.setDescription(await (this.t('interactions:rps.desc2')))

        let msg = await this.interaction.reply({
            embeds: [embed],
            components: [row],
        });

        let rpcEmotes = ["🌑", "📃", "✂️"];

        const collector = msg.createMessageComponentCollector({
            time: 60000,
        });

        collector.on('collect', async (btn) => {
            await btn.deferUpdate();

            if (btn.user.id !== this.interaction.user.id) return

            let res;
            let ran = this.client.util.randomizeNumber(1, 3);

            if (ran === 1) res = rpcEmotes[0]
            if (ran === 2) res = rpcEmotes[1]
            if (ran === 3) res = rpcEmotes[2]

            if (btn.customId === 'rock') {
                if (res === rpcEmotes[2]) {
                    msg.edit({
                        components: [],
                        embeds: [embed.setDescription(await (this.t('interactions:rps.rock.win', { option: res }))).setColor(this.client.config.colors.green)]
                    })
                } else if (res === rpcEmotes[0]) {
                    msg.edit({
                        components: [],
                        embeds: [embed.setDescription(await (this.t('interactions:rps.rock.tied', { option: res })))]
                    })
                } else if (res === rpcEmotes[1]) {
                    msg.edit({
                        components: [],
                        embeds: [embed.setDescription(await (this.t('interactions:rps.rock.lose', { option: res }))).setColor(this.client.config.colors.failed)]
                    })
                }
                collector.stop('Rock Chosen')
            } else if (btn.customId === 'paper') {
                if (res === rpcEmotes[1]) {
                    msg.edit({
                        components: [],
                        embeds: [embed.setDescription(await (this.t('interactions:rps.paper.tied', { option: res })))]
                    })
                } else if (res === rpcEmotes[2]) {
                    msg.edit({
                        components: [],
                        embeds: [embed.setDescription(await (this.t('interactions:rps.paper.lose', { option: res }))).setColor(this.client.config.colors.failed)]
                    })
                } else if (res === rpcEmotes[0]) {
                    msg.edit({
                        components: [],
                        embeds: [embed.setDescription(await (this.t('interactions:rps.paper.win', { option: res }))).setColor(this.client.config.colors.green)]
                    })
                }
                collector.stop('Paper Chosen')
            } else if (btn.customId === 'scissors') {
                if (res === rpcEmotes[2]) {
                    msg.edit({
                        components: [],
                        embeds: [embed.setDescription(await (this.t('interactions:rps.scissors.tied', { option: res })))]
                    })
                } else if (res === rpcEmotes[0]) {
                    msg.edit({
                        components: [],
                        embeds: [embed.setDescription(await (this.t('interactions:rps.scissors.lose', { option: res }))).setColor(this.client.config.colors.failed)]
                    })
                } else if (res === rpcEmotes[1]) {
                    msg.edit({
                        components: [],
                        embeds: [embed.setDescription(await (this.t('interactions:rps.scissors.win', { option: res }))).setColor(this.client.config.colors.green)]
                    })
                }
                collector.stop('Scissors Chosen')
            }
        })

        collector.on('end', async (collected, reason) => {
            if (reason === 'time') return msg.edit({
                components: [],
                embeds: [embed.setDescription(await (this.t('interactons:rps.timeout'))).setColor(this.client.config.colors.failed)]
            }).catch(() => { })
        })
    }
}