const Command = require('@structures/Command')
const { SlashCommandBuilder } = require('@discordjs/builders')

module.exports = class extends Command {
    constructor(...args) {
        super(...args, {
            name: "text",
            description: 'Shows all the text commands',
            category: 'Fun',
            type: "slash"
        })
        const builder = new SlashCommandBuilder()
            .setName(this.name)
            .setDescription(this.description)
            .addSubcommand(opt =>
                opt.setName('emojify')
                    .setDescription('Emojify the specified text')
                    .addStringOption(opt => opt.setName('input').setDescription('Text to convert').setRequired(true))
            )
            .addSubcommand(opt =>
                opt.setName('vaporwave')
                    .setDescription('Turns your text into vaporwave style')
                    .addStringOption(opt => opt.setName('input').setDescription('Text to convert').setRequired(true))
            )
            .addSubcommand(opt =>
                opt.setName('binary')
                    .setDescription('Converts your text to Binary')
                    .addStringOption(opt => opt.setName('input').setDescription('Text to convert').setRequired(true))
            )
            .addSubcommand(opt =>
                opt.setName('mock')
                    .setDescription('Converts your text to mock')
                    .addStringOption(opt => opt.setName('input').setDescription('Text to convert').setRequired(true))
            )
            .addSubcommand(opt =>
                opt.setName('revtext')
                    .setDescription('Reverse your Text')
                    .addStringOption(opt => opt.setName('input').setDescription('Text to convert').setRequired(true))
            )
            
        this.createSlash(builder);
    }
    async execute(interaction, res, t) {
        const opt = interaction.options.getSubcommand();
        const str = interaction.options.getString('input');

        if (str.length > 1000) return this.client.util.safeReply(interaction, {
            embeds: [this.client.managers.embed.error.cmdError(t('commands:fun.text.data.inputExceed'), t)]
        })

        if (opt === 'emojify') {
            let words = " ";

            try {
                str.toLowerCase().split('').forEach((char) => {
                    words += char ? this.emojify(char) : " "
                })
            // eslint-disable-next-line no-unused-vars
            } catch (err) {
                return this.client.util.safeReply(interaction, {
                    content: t('commands:fun.text.data.err')
                })
            }
            interaction.reply(`${words}`)
        } else if (opt === "vaporwave") {
            const vaporwavefied = str.split('').map(char => {
                const code = char.charCodeAt(0)
                return code >= 33 && code <= 126 ? String.fromCharCode((code - 33) + 65281) : char
            }).join('');

            return interaction.reply(vaporwavefied)
        } else if (opt === 'binary') {
            const convertion = str.split("").map(c => c.charCodeAt(0).toString(2)).join(" ");

            interaction.reply({
                embeds: [this.client.managers.embed.embed(interaction).setTitle(t('commands:fun.text.data.binary')).setDescription(`${convertion}`)]
            });
        } else if (opt === 'mock') {
            let text = "";
            await str.split('').forEach(char => {
                const randomizeNumber = this.client.util.randomizeNumber(0, 3)
                let cases = randomizeNumber === 0 || randomizeNumber === 1 ? char.toUpperCase() : char.toLowerCase()

                text += cases;
            })

            interaction.reply(text)
        } else if (opt === 'revtext') {
            const split = str.split("");
            const rev = split.reverse();

            interaction.reply({
                content: `${rev.join('')}`
            })
        }
    }
    emojify(input) {
        if (("abcdefghijklmnopqrstuvwxyz").includes(input)) {
            return ':regional_indicator_' + input + ":";
        } else {
            switch (input) {
                case "0":
                    return ':zero:'
                case "1":
                    return ':one:'
                case "2":
                    return ':two:'
                case "3":
                    return ':three:'
                case "4":
                    return ':four:'
                case "5":
                    return ':five:'
                case "6":
                    return ':six:'
                case "7":
                    return ':seven:'
                case "8":
                    return ':eight:'
                case "9":
                    return ':nine:'
                case "!":
                    return ':grey_exclamation:'
                case "<":
                    return ':arrow_backward:'
                case ">":
                    return ':arrow_forward:'
                case ",":
                    return ','
                case ".":
                    return '.'
                case "@":
                    return '@'
                case "?":
                    return ':question:'
                case "#":
                    return ':hash:';
                default:
                    return input
            }
        }
    }
}