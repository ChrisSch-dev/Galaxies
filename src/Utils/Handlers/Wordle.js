/* eslint-disable no-unused-vars */
const { EmbedBuilder, AttachmentBuilder, ButtonBuilder, ActionRowBuilder, ButtonStyle } = require('discord.js');
const Canvas = require('canvas');
const words = require('@assets/wordle.json')
const i18next = require('i18next')

module.exports = class Wordle {
    /**
     * 
     * @param {import('../../../Structures/Client')} client 
     * @param {import('discord.js').CommandInteraction} interaction 
     */
    constructor(client, interaction) {
        this.client = client;
        this.interaction = interaction
        this.word = words[Math.floor(Math.random() * words.length)]
        this.guessed = [];

        this.t = async (string, args = {}) => {
            const a = await interaction.user.fetchProfile();

            const locale = i18next.getFixedT(a?.locales || 'en-US')

            return locale(string, args)
        }
    }
    async startGame() {
        await this.interaction.deferReply();

        const button = new ButtonBuilder().setLabel(await (this.t('interactions:wordle.stop'))).setCustomId('stop').setStyle(ButtonStyle.Danger);
        const row = new ActionRowBuilder().addComponents([button]);

        const embed = new EmbedBuilder()
            .setTitle(await (this.t('interactions:wordle.title')))
            .setColor(this.client.config.colors.default)
            .setImage('attachment://wordle.png')
            .setFooter({ text: await (this.t('interactions:wordle.gip')), iconURL: this.interaction.user.displayAvatarURL() });

        const attachment = new AttachmentBuilder(this.getBoard(), { name: 'wordle.png' });
        const msg = await this.interaction.editReply({ embeds: [embed], files: [attachment], components: [row] });

        await this.client.managers.webhook.sendWebhook(this.client.config.webhook.eval, {
            embeds: [this.client.managers.embed.custom().setDescription(`[Wordle Answer] ${this.word}`)]
        })

        const filter = (m) => m.author.id === this.interaction.user.id && m.content.length === 5 && !m.content.match(/\W+/g) && !m.content.match(/\d/g);
        const msgCollector = this.interaction.channel.createMessageCollector({ filter: filter });
        const btnCollector = msg.createMessageComponentCollector()

        msgCollector.on('collect', async (m) => {
            const guess = m.content.toLowerCase();
            if (m.deletable) await m.delete().catch(e => { });

            this.guessed.push(guess);
            if (this.word === guess || this.guessed.length >= 6) return await Promise.all([
                msgCollector.stop(),
                btnCollector.stop()
            ])

            const attachment2 = new AttachmentBuilder(this.getBoard(), { name: 'wordle.png' });
            await msg.edit({ embeds: [embed], files: [attachment2], components: [row] }).catch(() => { })
        })

        msgCollector.on('end', async (_, r) => {
            if (this.guessed.includes(this.word)) {
                embed
                    .addFields([{ name: await (this.t('interactions:wordle.won.title')), value: await (this.t('interactions:wordle.won.desc', { word: this.word })) }])
                    .setFooter({ text: await (this.t('interactions:wordle.won.title')), iconURL: this.interaction.user.displayAvatarURL() })
                    .setColor(this.client.config.colors.green)
            } else {
                embed
                    .addFields([{ name: await (this.t('interactions:wordle.lost.title')), value: await (this.t('interactions:wordle.lost.desc', { word: this.word })) }])
                    .setFooter({ text: await (this.t('interactions:wordle.lost.title')), iconURL: this.interaction.user.displayAvatarURL() })
                    .setColor(this.client.config.colors.failed)
            }
            const attachment2 = new AttachmentBuilder(this.getBoard(), { name: 'wordle.png' });
            await msg.edit({ embeds: [embed], files: [attachment2], components: [] }).catch(() => { })
        })

        btnCollector.on('collect', async (btn) => {
            await btn.deferUpdate();
            if (btn.user.id !== this.interaction.user.id) return;

            await Promise.all([
                msgCollector.stop(),
                btnCollector.stop()
            ])
        })
    }
    getBoard() {
        const word = this.word;
        const guess = this.guessed.slice();
        if (guess.length < 6) guess.push(...Array(6 - guess.length).fill(''));

        const canvas = Canvas.createCanvas(350, 415);
        const ctx = canvas.getContext('2d');

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';


        for (let row = 0; row < 6; row++) {
            const correctWord = word.split('').map((w, i) => (guess[row][i] === w) ? null : w);

            for (let col = 0; col < 5; col++) {
                const x = (15 + 65 * (col % 5));
                const y = (15 + 65 * (row % 6));
                const letter = guess[row][col];

                ctx.fillStyle = '#cbced6';
                this.roundRect(ctx, x, y, 60, 60, 5);
                ctx.fillStyle = '#fbfcff';
                this.roundRect(ctx, x + 2, y + 2, 56, 56, 5);

                if (letter) {
                    let color = (word[col] === letter) ? '#79b851' : '#a4aec4';
                    if (correctWord.includes(letter) && (word[col] !== letter)) {
                        correctWord[correctWord.indexOf(letter)] = null;
                        color = '#f3c237';
                    }


                    ctx.fillStyle = color;
                    this.roundRect(ctx, x, y, 60, 60, 5);

                    ctx.fillStyle = '#ffffff';
                    ctx.font = '25px Clear-Sans';
                    ctx.fillText(letter.toUpperCase(), x + 30, y + 30);
                }
            }
        }
        return canvas.toBuffer();
    }
    roundRect(ctx, x, y, w, h, r) {
        if (w < 2 * r) {
            r = w / 2;
        }
        if (h < 2 * r) {
            r = h / 2;
        }

        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.arcTo(x + w, y, x + w, y + h, r);
        ctx.arcTo(x + w, y + h, x, y + h, r);
        ctx.arcTo(x, y + h, x, y, r);
        ctx.arcTo(x, y, x + w, y, r);
        ctx.closePath();

        return ctx.fill();
    }
}
