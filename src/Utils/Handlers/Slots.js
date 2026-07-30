const i18next = require('i18next')

module.exports = class Slots {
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
        const slots = ['🍎', '🍊', '🍇']

        const slotOne = slots[Math.floor(Math.random() * slots.length)];
        const slotTwo = slots[Math.floor(Math.random() * slots.length)];
        const slotThree = slots[Math.floor(Math.random() * slots.length)];

        if (slotOne === slotTwo && slotOne === slotThree) {
            this.interaction.reply({
                embeds: [this.client.managers.embed.custom()
                    .setAuthor({ name: this.interaction.user.tag, iconURL: this.interaction.user.avatarURL({ dynamic: true }) })
                    .addFields([
                        {
                            name: await (this.t('interactions:slots.title')),
                            value: `\`\`\`\n${slotOne} | ${slotTwo} | ${slotThree}\n\`\`\``
                        },
                        {
                            name: await (this.t('interactions:slots.ss')),
                            value: await (this.t('interactions:slots.win'))
                        }
                    ])
                    .setColor(this.client.config.colors.default)
                    .setTimestamp()
                    .setFooter({ text: `Requested by: ${this.interaction.user.tag}`, iconURL: this.interaction.user.avatarURL({ dynamic: true }) })
                ]
            })
        } else {
            this.interaction.reply({
                embeds: [this.client.managers.embed.custom()
                    .setAuthor({ name: this.interaction.user.tag, iconURL: this.interaction.user.avatarURL({ dynamic: true }) })
                    .addFields([
                        {
                            name: await (this.t('interactions:slots.title')),
                            value: `\`\`\`\n${slotOne} | ${slotTwo} | ${slotThree}\n\`\`\``
                        },
                        {
                            name: await (this.t('interactions:slots.ss')),
                            value: await (this.t('interactions:slots.lose')),
                        }
                    ])
                    .setColor(this.client.config.colors.failed)
                    .setTimestamp()
                ]
            })
        }
    }
}