const { ActionRowBuilder } = require('discord.js')
const { TypeError, ErrorCodes } = require('@utils/Error')
const getComponents = require('@utils/getComponent');

module.exports = class Pagination {
    /**
     * 
     * @param {import('../../../Structures/Client')} client 
     */
    constructor(client) {
        this.client = client;
    }
    async run(interaction, pages = [], timeout = 120000) {
        await interaction.guild.channels.fetch()

        let currentPage = 0;
        const interactive = new ActionRowBuilder().addComponents(getComponents.pagination)

        if (!interaction.deferred) throw new TypeError(ErrorCodes.DeferError)

        const e = await interaction.editReply({
            components: [interactive],
            embeds: [pages[0].setFooter({
                // eslint-disable-next-line no-irregular-whitespace
                text: `Requested By: ${interaction.user.tag} • Page ${currentPage + 1} of ${pages.length}`, iconURL: interaction.user.avatarURL({
                    dynamic: true
                })
            })],
        });

        const collector = e.createMessageComponentCollector({
            time: timeout
        })

        collector.on('collect', async (btn) => {
            await btn.deferUpdate();

            if (btn.user.id !== interaction.user.id) return;

            switch (btn.customId) {
                case 'back':
                    currentPage === 0 ? currentPage : currentPage--;
                    break;
                case 'del':
                    return collector.stop('delete');
                case 'next':
                    currentPage === pages.length - 1 ? currentPage : currentPage++;
                    break;
                case 'first':
                    currentPage = 0;
                    break;
                case 'last':
                    currentPage = pages.length - 1
                    break;
            }
            e.edit({
                embeds: [pages[currentPage].setFooter({
                    // eslint-disable-next-line no-irregular-whitespace
                    text: `Requested By: ${interaction.user.tag} • Page ${currentPage + 1} of ${pages.length}`, iconURL: interaction.user.avatarURL({
                        dynamic: true
                    })
                })],
            })
        })

        collector.on('end', async (collected, reason) => {
            if (reason === 'delete') {
                return interaction.deleteReply().catch(() => { })
            } else if (e) {
                await e.edit({
                    components: []
                }).catch(() => { })
            }
        })
    }
}