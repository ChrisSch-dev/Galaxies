const Command = require('@structures/Command')
const { SlashCommandBuilder } = require('@discordjs/builders')

module.exports = class extends Command {
    constructor(...args) {
        super(...args, {
            name: 'onthisday',
            category: 'Fun',
            description: 'Get a random fact on the current day',
            type: "slash"
        })
        const builder = new SlashCommandBuilder()
            .setName(this.name)
            .setDescription(this.description)
            
        this.createSlash(builder)
    }
    async execute(interaction, res, t) {
        await interaction.deferReply();

        const getDate = this.client.util.getTime(new Date)
        const split = getDate.date.trim().split('/')
        // eslint-disable-next-line no-unused-vars
        const [month, day, _] = split;
        let request;

        try {
            request = await this.client.util.request(`https://history.muffinlabs.com/date/${month}/${day}`);
        // eslint-disable-next-line no-unused-vars
        } catch (err) {
            interaction.editReply({
                embeds: [this.client.managers.embed.error.cmdError(t('commands:fun.onthisday.nthReturn'), t)]
            })

            return;
        }

        if (!request) return this.client.util.safeReply(interaction, {
            embeds: [this.client.managers.embed.error.cmdError(t('commands:fun.onthisday.data.nthReturn'), t)]
        });

        const randomizer = this.client.util.randomizeNumber(0, request.data.Events.length);
        const rawData = request?.data?.Events?.[randomizer]
        if (!rawData) return interaction.editReply({
            embeds: [this.client.managers.embed.error.cmdError(this.getLocal("nthReturn"))]
        })
        const { text, year } = rawData

        return interaction.editReply({
            embeds: [this.client.managers.embed.embed(interaction).setTitle(`${t('commands:fun.onthisday.data.title')} (${request.date}, ${year})`).setDescription(text)]
        })
    }
}