const { parse } = require('twemoji-parser')
const Command = require('@structures/Command')
const { SlashCommandBuilder } = require('@discordjs/builders')

module.exports = class extends Command {
    constructor(...args) {
        super(...args, {
            name: 'emoji',
            category: 'Utility',
            description: 'Emoji Related Emoji (View / Server / Enlarge)',
            type: "slash"
        })
        const builder = new SlashCommandBuilder()
            .setName(this.name)
            .setDescription(this.description)
            .addSubcommand(opt =>
                opt.setName('view')
                    .setDescription('Displays the specified emoji details')
                    .addStringOption(opt => opt.setName('emoji').setDescription('Insert Emoji').setRequired(true)),
            )
            .addSubcommand(opt =>
                opt.setName('server')
                    .setDescription('Views the server emoji statistic')
            )
            .addSubcommand(opt =>
                opt.setName('enlarge')
                    .setDescription('Enlarge a emoji to a gif or a image')
                    .addStringOption(opt => opt.setName('query').setDescription('Emoji to enlarge').setRequired(true))
            )
            .addSubcommand(opt =>
                opt.setName('steal')
                    .setDescription('Steals an Emoji from another server and adds it to this server')
                    .addStringOption(opt => opt.setName('emoji').setDescription('Emoji to steal').setRequired(true))
                )
            
        this.createSlash(builder)

    }
    async execute(interaction, res, t) {
        await interaction.guild.emojis.fetch();
        const opt = interaction.options.getSubcommand();

        if (opt === 'view') {
            let text = '';
            const input = interaction.options.getString('emoji');
            const inputs = input.match(/<a?:[a-zA-Z0-9_-]+:[0-9]+>/g) || [];

            if (inputs.length > 5) return this.client.util.safeReply(interaction, {
                embeds: [this.client.managers.embed.error.cmdError(t('commands:utility.emoji.data.inputExceed'), t)]
            })

            for (const str of inputs) {
                const custom = this.client.util.parseEmoji(str);
                if (!custom.id) continue;

                text += `**${t('commands:utility.emoji.data.eName')}:** ${custom.name}\n**${t('commands:utility.emoji.data.eId')}:** ${custom.id}\n**${t('commands:utility.emoji.data.animated')}:** ${custom.animated ? "Yes" : "No"}\n**${t('commands:utility.emoji.data.link')}:** [${t('general:cm')}](https://cdn.discordapp.com/emojis/${custom.id}.${custom.animated ? 'gif' : 'png'})\n\n`
            }
            const embed = this.client.managers.embed.custom()

            if (!text.length) return this.client.util.safeReply(interaction, {
                embeds: [this.client.managers.embed.error.cmdError(t('commands:utility.emoji.data.noCe'), t)]
            })

            embed
                .setDescription(text)
                .setColor(this.client.config.colors.default)
                .setAuthor({ name: interaction.user.tag, iconURL: interaction.user.avatarURL({ dynamic: true }) })
                .setFooter({ text: this.client.user.tag, iconURL: this.client.user.avatarURL({ dynmaic: true }) })
                .setTimestamp()

            interaction.reply({
                embeds: [embed]
            })
        } else if (opt === 'server') {
            const emo = interaction.guild.premiumTier === 0 ? 100 :
                interaction.guild.premiumTier === 1 ? 200 :
                    interaction.guild.premiumTier === 2 ? 300 :
                        interaction.guild.premiumTier === 3 ? 500 :
                            0

            const server = interaction.guild;
            const embed = this.client.managers.embed.custom()
                .setColor(this.client.config.colors.default)
                .setTimestamp()
                .setThumbnail(server.iconURL({ dynamic: true }))
                .addFields([
                    {
                        name: `• ${t('commands:utility.emoji.data.sEmojis')}`,
                        value: `**${interaction.guild.emojis.cache.filter(e => !e.animated).size} / ${emo / 2}** (${emo / 2 - interaction.guild.emojis.cache.filter(e => !e.animated).size} ${t('commands:utility.emoji.data.sLeft')})`
                    },
                    {
                        name: `• ${t('commands:utility.emoji.data.aEmojis')}`,
                        value: `**${interaction.guild.emojis.cache.filter(e => e.animated).size} / ${emo / 2}** (${emo / 2 - interaction.guild.emojis.cache.filter(e => e.animated).size} ${t('commands:utility.emoji.data.sLeft')})`
                    },
                    {
                        name: `• ${t('commands:utility.emoji.data.tEmojis')}`,
                        value: `**${interaction.guild.emojis.cache.size} / ${emo}** (${emo - interaction.guild.emojis.cache.size} ${t('commands:utility.emoji.data.sLeft')})`
                    }
                ])
                .setAuthor({ name: interaction.user.tag, iconURL: interaction.user.avatarURL({ dynamic: true }) })
                .setTitle(t('commands:utility.emoji.data.title'))

            return interaction.reply({
                embeds: [embed]
            })
        } else if (opt === "enlarge") {
            const str = interaction.options.getString('query')
            const custom = this.client.util.parseEmoji(str);

            const embed = this.client.managers.embed.custom()
                .setTitle(`${t('commands:utility.emoji.data.emoji')} → ${custom.animated ? t('commands:utility.emoji.data.gif') : t('commands:utility.emoji.data.img')}`)
                .setColor(this.client.config.colors.default)

            if (custom.id) {
                embed.setImage(`https://cdn.discordapp.com/emojis/${custom.id}.${custom.animated ? "gif" : "png"}`)
                return interaction.reply({
                    embeds: [embed]
                })
            } else {
                const parsed = parse(str, { assetType: "png" });
                if (!parsed[0]) return this.client.util.safeReply(interaction, {
                    embeds: [this.client.managers.embed.error.cmdError(t('commands:utility.emoji.data.invalid'), t)]
                })

                embed.setImage(parsed[0].url);
                return interaction.reply({
                    embeds: [embed]
                })
            }
        } else if (opt === 'steal') {
            await interaction.deferReply();

            const emoji = interaction.options.getString('emoji')
            const inputs = emoji.match(/<a?:[a-zA-Z0-9_-]+:[0-9]+>/g) || [];

            if (!inputs.length || inputs.length > 5) return this.client.util.safeReply(interaction, {
                embeds: [this.client.managers.embed.error.cmdError(t('commands:utility.emoji.data.invalidInput'), t)]
            });

            let err = false;
            for (const text of inputs) {
                const parse = this.client.util.parseEmoji(text);

                if (!parse?.id) continue;

                const extension = parse.animated ? '.gif' : '.png';
                const url = `https://cdn.discordapp.com/emojis/${parse.id + extension}`;

                try {
                    await interaction.guild.emojis.create({ attachment: url, name: parse.name });
                } catch (_) {
                    err = true;

                    break;
                }
            }

            if (err) return this.client.util.safeReply(interaction, {
                embeds: [this.client.managers.embed.error.cmdError(t('commands:utility.emoji.data.maxSlot'), t)]
            })


            this.client.util.safeReply(interaction, {
                embeds: [this.client.managers.embed.embed(interaction).setDescription(t('commands:utility.emoji.data.success'))]
            })
        }
    }
}