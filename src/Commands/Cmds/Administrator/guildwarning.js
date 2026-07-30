/* eslint-disable no-unused-vars */
const Command = require('../../../Structures/Command')
const { SlashCommandBuilder } = require('@discordjs/builders')
const { loadImage, createCanvas, GlobalFonts, Path2D, FillType } = require('@napi-rs/canvas');
GlobalFonts.registerFromPath('src/assets/fonts/ggsansNormal.ttf', 'ggsans normal');
GlobalFonts.registerFromPath('src/assets/fonts/ggsansBold.ttf', 'ggsans bold');
const { AttachmentBuilder, CommandInteraction } = require('discord.js')

module.exports = class extends Command {
    constructor(...args) {
        super(...args, {
            name: "guildwarning",
            description: "Review the current guild Galaxies's Warnings.",
            category: "Administrator",
            userPermissions: ['ManageGuild'],
            type: "slash"
        })
        const builder = new SlashCommandBuilder()
            .setName(this.name)
            .setDescription(this.description)
        this.createSlash(builder)
    }
    /**
     * 
     * @param {CommandInteraction} interaction 
     * @param {Object} res 
     * @param {*} t 
     */
    async execute(interaction, res, t) {
        await interaction.deferReply()

        const GuildProfile = await interaction.guild.fetchConfig(true);

        const map = GuildProfile.blacklist.map(c => `**${c.id}**\n${this.getLocal('isOn')}: <t:${Math.round(c.start_date / 1000)}:F>\n${this.getLocal('weight')}: ${c.level}\n${this.getLocal('reason')}: ${c.reason}`);

        const { page, results } = this.client.util.page(map, 8);

        const banner = await this.getAccountStatus(this.client.util.getCurrentOffenseLevel(GuildProfile), interaction.guild.iconURL());
        const attachment = new AttachmentBuilder(banner, { name: 'status.png' });

        const embed = this.client.managers.embed.custom()
            .setTitle(this.getLocal('wh', { guild: interaction.guild.name }))
            .setDescription(results[page - 1] || this.getLocal('nw'))
            .setColor(this.client.config.colors.default)
            .setImage('attachment://status.png')
            .setFooter(this.getLocal('privacy'), this.client.user.avatarURL())
            .setThumbnail(interaction.guild.iconURL())

        await interaction.editReply({
            embeds: [embed],
            files: [attachment]
        })
    }
    /**
* 
* @param {0|1|2|3|4} statusCode code
* @param {string} profilePicture status
*/
    async getAccountStatus(statusCode, profilePicture) {
        profilePicture ||= 'https://cdn.discordapp.com/embed/avatars/1.png';

        const avatarBuffer = await loadImage(profilePicture).catch(e => 'INVALID_AVATAR');
        if (avatarBuffer === 'INVALID_AVATAR') return avatarBuffer;

        // Base
        const canvas = createCanvas(800, 230);
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#1C1D26';

        ctx.beginPath();
        ctx.roundRect(0, 0, 800, 230, 20);
        ctx.fill();

        ctx.fillStyle = '#121319';
        ctx.fillRect(152, 140, 610, 5);

        this.drawCircles(ctx, '#1C1D26', 14);
        this.drawCircles(ctx, '#121319', 9);

        ctx.beginPath();
        ctx.fillStyle = '#2F313B';
        ctx.arc(81, 81, 51, 0, 2 * Math.PI);
        ctx.fill();

        // Text
        ctx.fillStyle = '#FFFFFF'
        ctx.font = '23px ggsans normal';
        ctx.fillText('This server is', 152, 50);

        ctx.font = '16px ggsans normal';
        ctx.fillText('All good!', 152, 183);
        ctx.fillText('Limited!', 284, 183);
        ctx.fillText('Very Limited!', 410, 183);
        ctx.fillText('At Risk!', 578, 183);
        ctx.fillText('Suspended!', 683, 183);

        ctx.fillText(this.descriptions[statusCode][0], 152, 79, 612);
        ctx.fillText(this.descriptions[statusCode][1], 152, 100, 612);

        ctx.font = '23px ggsans bold';
        ctx.fillStyle = this.styleColor[statusCode];
        ctx.fillText(this.title[statusCode], 287, 50);

        // Icon
        const path = new Path2D(this.paths[statusCode]);
        ctx.setTransform(1, 0, 0, 1, 152 + (statusCode * 146), 128);
        path.setFillType(FillType.EvenOdd);
        ctx.fill(path.asWinding());
        ctx.resetTransform();

        // Avatar
        ctx.beginPath();
        ctx.fillStyle = '#2F313B';
        ctx.arc(81, 81, 51, 0, 2 * Math.PI);

        ctx.fill();
        ctx.beginPath();
        ctx.arc(81, 81, 45, 0, 2 * Math.PI);

        ctx.clip();
        ctx.drawImage(avatarBuffer, 36, 36, 90, 90);
        return canvas.toBuffer('image/png');
    }
    drawCircles(ctx, fillStyle, radius) {
        ctx.fillStyle = fillStyle;
        ctx.beginPath();
        for (let x = 166; x < 760; x += 146) {
            ctx.arc(x, 142, radius, 0, 2 * Math.PI);
        }
        ctx.fill();
    }

    get styleColor() {
        return [
            '#26B968',
            '#FF7A00',
            '#FF7A00',
            '#EF4148',
            '#EF4148',
        ]
    }

    get title() {
        return [
            'all good',
            'limited',
            'very limited',
            'at risk',
            'suspended',
        ]
    }

    get descriptions() {
        return [
            ['This server has no active violations and has access to all the features. Thanks for upholding', 'Galaxies Terms of Service and Guidelines.'],
            ['This server has an active violation because of an offence against Galaxies ToS and Guidelines.', 'Please review our ToS and Guidelines with the given link.'],
            ['This server has one or more active violation because of an offence against Galaxies ToS and', 'Guidelines. Please review our ToS and Guidelines with the given link.'],
            ['This server has one or more active violation because of an offence against Galaxies ToS and', 'Guidelines. Any further violations may result in a permanent suspension.'],
            ['Due to multiple violations, this server is permanently suspended from Galaxies Service.', 'A server representative may submit an appeal request with the link given below by opening a ticket.'],
        ]
    }

    get paths() {
        return [
            'M14 28C21.7318 28 28 21.7318 28 14C28 6.26818 21.7318 0 14 0C6.26818 0 0 6.26818 0 14C0 21.7318 6.26818 28 14 28ZM21.2635 11.0816C21.4953 10.8416 21.6236 10.5201 21.6207 10.1864C21.6178 9.85269 21.4839 9.53348 21.2479 9.2975C21.012 9.06153 20.6928 8.92768 20.3591 8.92478C20.0254 8.92188 19.7039 9.05016 19.4638 9.282L11.4545 17.2913L8.53618 14.3729C8.29614 14.1411 7.97465 14.0128 7.64094 14.0157C7.30724 14.0186 6.98802 14.1524 6.75205 14.3884C6.51608 14.6244 6.38222 14.9436 6.37932 15.2773C6.37642 15.611 6.50471 15.9325 6.73655 16.1725L10.5547 19.9907C10.7934 20.2293 11.1171 20.3634 11.4545 20.3634C11.792 20.3634 12.1157 20.2293 12.3544 19.9907L21.2635 11.0816Z',
            'M14 28C21.732 28 28 21.732 28 14C28 6.26801 21.732 0 14 0C6.26801 0 0 6.26801 0 14C0 21.732 6.26801 28 14 28ZM12.3549 7.28648C12.32 6.3542 13.0221 5.55824 13.9515 5.47644C14.0499 5.46777 14.1497 5.46752 14.2482 5.47555C15.2489 5.55719 16.0159 6.41502 15.9742 7.41813L15.6324 15.651C15.5994 16.4458 14.9454 17.0732 14.1499 17.0732C13.352 17.0732 12.697 16.4422 12.6672 15.6448L12.3549 7.28648ZM15.7073 20.8354C15.7073 21.7784 14.9429 22.5428 14 22.5428C13.0571 22.5428 12.2927 21.7784 12.2927 20.8354C12.2927 19.8925 13.0571 19.1281 14 19.1281C14.9429 19.1281 15.7073 19.8925 15.7073 20.8354Z',
            'M14 28C21.732 28 28 21.732 28 14C28 6.26801 21.732 0 14 0C6.26801 0 0 6.26801 0 14C0 21.732 6.26801 28 14 28ZM12.3549 7.28648C12.32 6.3542 13.0221 5.55824 13.9515 5.47644C14.0499 5.46777 14.1497 5.46752 14.2482 5.47555C15.2489 5.55719 16.0159 6.41502 15.9742 7.41813L15.6324 15.651C15.5994 16.4458 14.9454 17.0732 14.1499 17.0732C13.352 17.0732 12.697 16.4422 12.6672 15.6448L12.3549 7.28648ZM15.7073 20.8354C15.7073 21.7784 14.9429 22.5428 14 22.5428C13.0571 22.5428 12.2927 21.7784 12.2927 20.8354C12.2927 19.8925 13.0571 19.1281 14 19.1281C14.9429 19.1281 15.7073 19.8925 15.7073 20.8354Z',
            'M14 28C21.732 28 28 21.732 28 14C28 6.26801 21.732 0 14 0C6.26801 0 0 6.26801 0 14C0 21.732 6.26801 28 14 28ZM12.3549 7.28648C12.32 6.3542 13.0221 5.55824 13.9515 5.47644C14.0499 5.46777 14.1497 5.46752 14.2482 5.47555C15.2489 5.55719 16.0159 6.41502 15.9742 7.41813L15.6324 15.651C15.5994 16.4458 14.9454 17.0732 14.1499 17.0732C13.352 17.0732 12.697 16.4422 12.6672 15.6448L12.3549 7.28648ZM15.7073 20.8354C15.7073 21.7784 14.9429 22.5428 14 22.5428C13.0571 22.5428 12.2927 21.7784 12.2927 20.8354C12.2927 19.8925 13.0571 19.1281 14 19.1281C14.9429 19.1281 15.7073 19.8925 15.7073 20.8354Z',
            'M14 28C17.713 28 21.274 26.525 23.8995 23.8995C26.525 21.274 28 17.713 28 14C28 10.287 26.525 6.72601 23.8995 4.10051C21.274 1.475 17.713 0 14 0C10.287 0 6.72601 1.475 4.10051 4.10051C1.475 6.72601 0 10.287 0 14C0 17.713 1.475 21.274 4.10051 23.8995C6.72601 26.525 10.287 28 14 28ZM19.9818 8.01818C19.7439 7.78498 19.424 7.65436 19.0909 7.65436C18.7578 7.65436 18.4379 7.78498 18.2 8.01818L14 12.1927L9.8 7.99273C9.55507 7.78583 9.24107 7.679 8.92077 7.69359C8.60048 7.70819 8.29749 7.84313 8.07239 8.07145C7.84729 8.29977 7.71665 8.60464 7.7066 8.9251C7.69655 9.24557 7.80783 9.55802 8.01818 9.8L12.1927 14L7.99273 18.2C7.86037 18.3151 7.75322 18.4562 7.67801 18.6147C7.60279 18.7731 7.56112 18.9453 7.55563 19.1206C7.55013 19.2959 7.58092 19.4705 7.64606 19.6333C7.7112 19.7961 7.80929 19.9437 7.93418 20.0668C8.05906 20.19 8.20805 20.286 8.37178 20.3488C8.53552 20.4116 8.71047 20.4399 8.88566 20.4319C9.06086 20.4239 9.23251 20.3798 9.38985 20.3024C9.54719 20.2249 9.68683 20.1158 9.8 19.9818L14 15.8073L18.2 20.0073C18.4449 20.2142 18.7589 20.321 19.0792 20.3064C19.3995 20.2918 19.7025 20.1569 19.9276 19.9285C20.1527 19.7002 20.2833 19.3954 20.2934 19.0749C20.3034 18.7544 20.1922 18.442 19.9818 18.2L15.8073 14L20.0073 9.8C20.2405 9.56209 20.3711 9.24223 20.3711 8.90909C20.3711 8.57595 20.2405 8.25609 20.0073 8.01818H19.9818Z',
        ]
    }
}