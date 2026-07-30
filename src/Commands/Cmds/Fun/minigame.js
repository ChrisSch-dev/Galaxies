const {
    TwoZeroFourEight, Connect4, RPS, Slots, Trivia, Wordle, Flood, Hangman
} = require('../../../Utils/Handlers')
const Command = require('@structures/Command')
const { SlashCommandBuilder } = require('@discordjs/builders')

module.exports = class extends Command {
    constructor(...args) {
        super(...args, {
            name: "minigame",
            description: 'Minigame Commands',
            category: "Fun",
            type: "slash"
        })
        const builder = new SlashCommandBuilder()
            .setName(this.name)
            .setDescription(this.description)
            .addSubcommand(opt =>
                opt.setName('rps')
                    .setDescription('Rock Paper Scissors')
            )
            .addSubcommand(opt =>
                opt.setName('trivia')
                    .setDescription('Trivia Time')
            )
            .addSubcommand(opt =>
                opt.setName('slots')
                    .setDescription('Creates a Slot Machine')
            )
            .addSubcommand(opt =>
                opt.setName('connect4')
                    .setDescription('Connect4 to play with your friends')
                    .addUserOption(opt => opt.setName('target').setDescription('Select a user!').setRequired(true))
            )
            .addSubcommand(opt =>
                opt.setName('2048')
                    .setDescription('2048 Game')
            )
            .addSubcommand(opt =>
                opt.setName('wordle')
                    .setDescription('Worlde Game')
            )
            .addSubcommand(opt =>
                opt.setName('flood')
                    .setDescription('Flood Game')
            )
            .addSubcommand(opt =>
                opt.setName('hangman')
                    .setDescription('Hangman Game')
                )
            

        this.createSlash(builder);
    }
    async execute(interaction, res, t) {
        const opt = interaction.options.getSubcommand();

        if (opt === 'rps') {
            const init = new RPS(interaction, this.client);
            await init.startGame()
        } else if (opt === 'trivia') {
            const init = new Trivia(interaction, this.client)
            await init.startGame()
        } else if (opt === 'slots') {
            const init = new Slots(interaction, this.client);
            await init.startGame()
        } else if (opt === "connect4") {
            const target = interaction.options.getUser('target')

            if (!target) return this.client.util.safeReply(interaction, {
                embeds: [this.client.managers.embed.error.cmdError(t('general:uNotFound'), t)]
            })

            new Connect4(this.client, interaction, target).startGame()
        } else if (opt === '2048') {
            new TwoZeroFourEight({
                interaction: interaction
            }).startGame();
        } else if (opt === 'wordle') {
            let e = new Wordle(this.client, interaction);
            await e.startGame()
        } else if (opt === 'flood') {
            let e = new Flood({
                interaction: interaction,
                client: this.client
            })
            e.startGame();
        } else if (opt === 'hangman') {
            let e = new Hangman(this.client, interaction);

            e.startGame();
        }
    }
}
