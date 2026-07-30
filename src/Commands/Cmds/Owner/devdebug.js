/* eslint-disable no-undef */
const Command = require("../../../Structures/Command");
const humanizeDuration = require("humanize-duration");
const {
  AttachmentBuilder
} = require("discord.js");
const { stripIndent } = require("common-tags");
const StrToolkit = require("../../../Utils/String-Toolkit");

module.exports = class extends Command {
  constructor(...args) {
    super(...args, {
      name: "devdebug",
      description: "Debugs a Server or a User",
      category: "Owner",
      devOnly: true,
      type: "text",
      requiredDevTags: ["info_auth"],
      usage: ["devdebug <guild/user> <guildid/userid> --mode <data/overview>"]
    });
  }

  async runLegacy({ message, args, t }) {
    const Toolkit = new StrToolkit();
    const type = args[0];
    if (!type || !["guild", "user"].includes(type)) return message.reply({
      embeds: [this.client.managers.embed.error.missingArgs(this.usage, this.commandPrefix, t)]
    });

    /**
     *
     * @type {import("discord.js").Guild|import("discord.js").User} Source
     */
    const Source = args[1] ? type === "guild" ? await this.client.util.getGuild(args[1]) : message.mentions.members.first()?.user ?? this.client.users.cache.get(args[1]) ?? (await this.client.users.fetch(args[1]).catch(() => {
    })) : undefined;

    if (!Source) return message.reply({
      embeds: [this.client.managers.embed.error.missingArgs(this.usage, this.commandPrefix, t)]
    });

    const ModeOptions = args[2] ? Toolkit.parseOptions(args.slice(2).join(' ').split(" ")) : undefined;
    if (!ModeOptions || !Object.keys(ModeOptions?.options).length || !ModeOptions?.options?.mode) return message.reply({
      embeds: [this.client.managers.embed.error.missingArgs(this.usage, this.commandPrefix, t)]
    });
    
    const Mode = ModeOptions.options.mode;
    
    if (!["data", "overview"].includes(Mode.toLowerCase()) || !Mode) return message.reply({
      embeds: [this.client.managers.embed.error.missingArgs(this.usage, this.commandPrefix, t)]
    });

    if (type === "guild") {
      const GuildData = await this.client.managers.database.models.guilds.get(Source.id);

      if (!GuildData) return message.reply({
        content: "This guild does not have a config registered."
      });

      if (Mode === "data") return this.client.managers.webhook.sendWebhook(
        this.client.config.webhook.data,
        {
          files: [
            new AttachmentBuilder(Buffer.from(JSON.stringify(GuildData, null, 2)), { name: `guildconfig_${Source.id}.json` })
          ]
        }
      );

      const generalInfo = this.client.managers.embed
        .embed(message)
        .setTitle(`${Source.name} (${Source.id})`)
        .setDescription(Source.description || "No Guild Description")
        .addFields([{
          name: "Guild Owner", value: `<@${Source.ownerId}>`, inline: true
        }, {
          name: "Guild Members", value: `${Source.memberCount}`, inline: true
        }, {
          name: "Bot Joined On", value: `<t:${Math.round(Source.joinedTimestamp / 1000)}:F>`, inline: true
        }, {
          name: "Cluster/Shards",
          value: `Cluster ${(Source.shardId / 4).toFixed(0)}, Shard ${Source.shardId}`,
          inline: true
        }, {
          name: "Warning System", value: stripIndent(`
                    **Status:** ${this.client.util.getCurrentOffenseLevel(GuildData) === 4 ? "Blacklisted" : "Whitelisted"}
                    **Current Level:** ${this.client.util.getCurrentOffenseLevel(GuildData)}
                    `), inline: true
        }, {
          name: "Premium Config", value: stripIndent(`
                    **Status:** ${GuildData.premium.status ? "Active" : "Inactive"}
                    **Granted On:** ${GuildData.premium.status ? `<t:${Math.round(GuildData.premium.durations.date / 1000)}:F>` : "No Premium"} 
                    **Granted For:** ${GuildData.premium.status ? (GuildData.premium.durations.time ? humanizeDuration(GuildData.premium.durations.time) : "Permanent") : "No Premium"}
                    `), inline: true
        }]);

      message.reply({ embeds: [generalInfo] });
    } else if (type === "user") {
      const UserData = await this.client.managers.database.models.profiles.get(Source.id);

      if (!UserData) return message.reply({
        content: "This user does not have a profile registered."
      });


      if (Mode === "data") return this.client.managers.webhook.sendWebhook(this.client.config.webhook.data, {
        files: [new AttachmentBuilder(Buffer.from(JSON.stringify(UserData, null, 2)), { name: `profileconfig_${Source.id}.json` })]
      });


      const info = this.client.managers.embed
        .embed(message)
        .setTitle(`${Source.username} (${Source.id})`)
        .addFields([{
          name: "Username", value: Source.username, inline: true
        }, {
          name: "User ID", value: Source.id, inline: true
        }, {
          name: "Is Bot Owner?", value: this.client.config.owners.includes(Source.id) ? "Yes" : "No", inline: true
        }, {
          name: "Blacklist Config", value: stripIndent(`
                    **Status:** ${this.client.util.getCurrentOffenseLevel(UserData) === 4 ? "Blacklisted" : "Whitelisted"}
                    **Current Level:** ${this.client.util.getCurrentOffenseLevel(UserData)}
                    `), inline: true
        }, {
          name: "Badges List", value: UserData.badges.join(" | ") || "No Badges", inline: true
        }, {
          name: "Preferred Locale", value: UserData.locales || "Unknown Locale", inline: true
        }, {
          name: "Permission Tags", value: UserData.tags.map((c) => `\`${c}\``).join(" | ") || "No Tags"
        }]);

      message.reply({ embeds: [info] });
    }
  }
};
