const moment = require('moment')
const Command = require('@structures/Command')
const { SlashCommandBuilder } = require("@discordjs/builders")

module.exports = class extends Command {
    constructor(...args) {
        super(...args, {
            name: "zodiac",
            description: "Show's your zodiac sign with the given date",
            category: "Utility",
            type: "slash"
        })
        const builder = new SlashCommandBuilder()
            .setName(this.name)
            .setDescription(this.description)
            .addSubcommand(opt =>
                opt.setName('tropical')
                    .setDescription('Uses Tropical astrology to check your Zodiac Sign')
                    .addStringOption(opt => opt.setName('date').setDescription('Date to check').setRequired(true))
            )
            .addSubcommand(opt =>
                opt.setName('sidereal')
                    .setDescription('Uses Sidereal astrology to check your Zodiac Sign')
                    .addStringOption(opt => opt.setName('date').setDescription('Date to check').setRequired(true)),
            )
            
        this.createSlash(builder)
    }
    async execute(interaction, res, t) {
        const opt = interaction.options.getSubcommand();
        const str = interaction.options.getString('date');
        let date;

        const split = str.trim().split("/");
        let [month, day] = split;

        if (!month || !day) return this.client.util.safeReply(interaction, {
            embeds: [this.client.managers.embed.error.cmdError(t('commands:utility.zodiac.data.bdayInputPrompt'), t)]
        })
        if (isNaN(day) || isNaN(month)) return this.client.util.safeReply(interaction, {
            embeds: [this.client.managers.embed.error.cmdError(t('commands:utility.zodiac.data.bdayNum'), t)]
        })

        day = parseInt(day);
        month = parseInt(month);

        if (!day || day > 31 || day < 0) return this.client.util.safeReply(interaction, {
            embeds: [this.client.managers.embed.error.cmdError(t('commands:utility.zodiac.data.lessThan1MoreThan31'), t)]
        })
        if (!month || month > 12 || month < 0) return this.client.util.safeReply(interaction, {
            embeds: [this.client.managers.embed.error.cmdError(t('commands:utility.zodiac.data.lessThan1MoreThan12'), t)]
        })
        if (month === 2 && day > 29) return this.client.util.safeReply(interaction, {
            embeds: [this.client.managers.embed.error.cmdError(t('commands:utility.zodiac.data.febMoreThan29'), t)]
        })

        date = moment(new Date(str))
        if (!date.isValid()) return this.client.util.safeReply(interaction, {
            embeds: [this.client.managers.embed.error.cmdError(t('commands:utility.zodiac.data.invalidDate'), t)]
        })

        let fetchZodiac = await this.getZodiac({
            day: day,
            month: month
        }, opt);

        return interaction.reply({
            embeds: [this.client.managers.embed.embed(interaction).setTitle(`${t('commands:utility.zodiac.data.zodSign')} (${this.client.util.titleCase(opt)})`).setDescription(`${t('commands:utility.zodiac.data.bday')}: ${date.format("Do MMMM")}\n${t('commands:utility.zodiac.data.desc', { zodiac: `${fetchZodiac.symbol} **${fetchZodiac.sign}**`, element: fetchZodiac.element })}`)]
        })
    }
    getDateDetails(day, month, year = 2000) {
        const months = [
            'January', 'February', 'March', 'April',
            'May', 'June', 'July', 'August',
            'September', 'October', 'November', 'December'
        ];

        const date = new Date(year, month - 1, day);
        const monthNum = date.getMonth();
        const monthFull = months.find(month => months.indexOf(month) === monthNum);
        return [monthFull, day];
    }
    getZodiacDates(sign) {
        const [monthMin, dayMin] = sign.from.split(' ');
        const [monthMax, dayMax] = sign.to.split(' ');
        return [monthMin, monthMax, dayMin, dayMax];
    }
    getPossibleZodiacs(signs, birthMonth, getZodiacDates) {
        return signs.filter((sign) => {
            const [monthMin, monthMax] = getZodiacDates(sign);
            return monthMin === birthMonth || monthMax === birthMonth;
        });
    }
    getZodiacSign(signs, { birthMonth, birthDay, getZodiacDates }) {
        return signs.find(sign => {
            const [monthMin, monthMax, dayMin, dayMax] = getZodiacDates(sign);
            return (birthDay >= dayMin && birthMonth === monthMin) || (birthDay <= dayMax && birthMonth === monthMax)
        });
    }
    async getZodiac({ month, day, year }, astrology) {
        const signs = require(astrology === 'tropical' ? '@assets/zodiac/tropical.json' : '@assets/zodiac/sidereal.json')
        const [birthMonth, birthDay] = this.getDateDetails(day, month, year);
        const filteredSigns = this.getPossibleZodiacs(signs, birthMonth, this.getZodiacDates);
        return this.getZodiacSign(filteredSigns, {
            birthMonth,
            birthDay,
            getZodiacDates: this.getZodiacDates
        });
    }
}
