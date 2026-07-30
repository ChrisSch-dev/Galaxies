const {ChannelType} = require("discord.js");
const {TypeError, ErrorCodes} = require("@utils/Error");
const {glob} = require("glob");
const humanizeDuration = require("humanize-duration");
const path = require("path");
const fetch = require("node-fetch");
const Color = require("@assets/js/color");
const Command = require("./Command");
const Event = require("./Event");
const Interactions = require("@utils/Handlers");
const getTime = require("@utils/getTime");
const StrToolkit = require("../Utils/String-Toolkit");
const {Snowflake} = require("@sapphire/snowflake");
const Modal = require("./Modal.js");
const { InteractionContextType } = require('discord.js')

module.exports = class Utils {
  /**
   * Client Property
   * @param {import('./Client')} client
   */
  constructor(client) {
    this.client = client;

    this.formatDuration = humanizeDuration;
    this.getTime = getTime;
    this.strkit = new StrToolkit();
    this.pagination = new Interactions.Pagination(this.client).run;
  }

  get directory() {
    return `${path.dirname(require.main.filename)}${path.sep}`;
  }

  /**
   *
   * @param {String} directory
   * @returns {Promise<string[]>}
   */
  loadFiles(directory) {
    return glob(directory, {
      absolute: true
    });
  }

  /**
   *
   * @param {Number} min
   * @returns {number}
   */
  minToMs(min) {
    return min * 60 * 1000;
  }

  /**
   *
   * @param {Number} min
   * @param {Number} max
   * @returns {number}
   */
  randomizeNumber(min, max) {
    const actualMin = min > max ? max : min;
    const actualMax = max < min ? min : max;

    return Math.floor(Math.random() * (actualMax - actualMin + 1) + actualMin);
  }

  /**
   *
   * @param {String} str
   * @returns {string}
   */
  titleCase(str) {
    return str
      .toLowerCase()
      .replace(/_/g, " ")
      .split(" ")
      .map((word) => `${word.charAt(0).toUpperCase()}${word.slice(1)}`)
      .join(" ");
  }

  /**
   *
   * @param {Number} length
   * @param {Boolean} upperCase
   * @returns {string}
   */
  getRandomString(length, upperCase = false) {
    const randomChars =
      "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    let result = "";
    for (let i = 0; i < length; i++) {
      result += randomChars.charAt(
        Math.floor(Math.random() * randomChars.length),
      );
    }
    if (upperCase === true) return result.toUpperCase();
    else return result;
  }

  randomHex() {
    const rand = "000000".replace(/0/g, () => {
      return (~~(Math.random() * 16)).toString(16);
    });
    return rand.toUpperCase();
  }

  /**
   *
   * @param {String} str
   * @returns {string}
   */
  upperCase(str) {
    return str.toUpperCase().replace(/_/g, " ").split(" ").join(" ");
  }

  /**
   *
   * @param {String} str
   * @returns {*}
   */
  insertSpace(str) {
    str = str.replace(/([a-z])([A-Z])/g, "$1 $2");
    str = str.replace(/([A-Z])([A-Z][a-z])/g, "$1 $2");
    return str;
  }

  LoadCommands() {
    glob(path.join(this.directory, "Commands", "Cmds", "**", "*.js"))
      .then((slashFile) => {
        for (const cmds of slashFile) {
          delete require.cache[cmds];

          const File = require(cmds);

          const command = new File(this.client);
          if (!(command instanceof Command))
            throw new TypeError(
              ErrorCodes.UnexpectedFile,
              command.name,
              "Commands",
            );

          this.client.commands.set(command.name, command);
        }
      })
      .catch((err) => {
        this.client.logger.error(err.stack);
      });
  }

  LoadEvents() {
    glob(path.join(this.directory, "Events", "**", "*.js"))
      .then((eventFile) => {
        for (const event of eventFile) {
          delete require.cache[event];

          const File = require(event);

          const events = new File(this.client);
          if (events.disabled) continue;
          if (!(events instanceof Event))
            throw new TypeError(
              ErrorCodes.UnexpectedFile,
              events.name,
              "Events",
            );

          this.client.events.set(events.name, events);

          events.type === "client"
            ? this.client[events.trigger](events.name, (...args) =>
              events.callback(...args),
            )
            : events.type === "process"
              ? // eslint-disable-next-line no-undef
              process[events.trigger](events.name, (...args) =>
                events.callback(...args),
              )
              : null;
        }
      })
      .catch((err) => {
        this.client.logger.error(err.stack);
      });
  }

  LoadModals() {
    glob(path.join(this.directory, "Commands", "Modals", "**", "*.js"))
      .then((modalFile) => {
        for (const modal of modalFile) {
          delete require.cache[modal];
          const File = require(modal);

          const modals = new File(this.client);
          if (modals.disabled) continue;

          if (!(modals instanceof Modal))
            throw new TypeError(
              ErrorCodes.UnexpectedFile,
              modals.name,
              "Modals",
            );

          this.client.modals.set(modals.name, modals);
        }
      })
      .catch((err) => {
        this.client.logger.error(err.stack);
      });
  }

  async RegisterSlash() {
    this.client.logger.log("Utils", "Updating client slash commands.");

    const commands = [...this.client.commands.values()];
    const filter = commands.filter((c) => c.type === "slash" || c.type === 'context');
    const cmds = filter.map((cmd) => cmd.builder.setContexts(...[InteractionContextType.Guild]).toJSON());

    try {
      await this.client.application.commands.set(cmds);
    } catch (e) {
      this.client.logger.error(e.stack);

      return e.stack;
    }

    this.client.logger.log(
      "Utils",
      "Successfully updated client slash commands",
    );
  }

  /**
   *
   * @param {import('discord.js').CommandInteraction} interaction
   * @returns {string}
   */
  replyOrEdit(interaction) {
    let type = "reply";
    if (interaction.deferred || interaction.replied) type = "editReply";

    return type;
  }

  /**
   *
   * @param {Array|Map} map
   * @param {Number} limit
   * @param {String} joinStyle
   * @returns {{page: number, pages: (number|number), results: *[]}}
   */
  page(map, limit, joinStyle = "\n\n") {
    const pages = Math.ceil(map.length / limit) || 1;
    const results = [];

    for (let index = 0; index < pages; index++) {
      const index2 = index + 1;
      const start = index2 * limit - limit;
      const end = index2 * limit;
      results.push(map.slice(start, end).join(joinStyle));
    }
    const page = 1;

    return {
      page,
      pages,
      results,
    };
  }

  /**
   *
   * @param {Number} length
   * @returns {string}
   */
  uuid(length = 4) {
    return Array.from({length}, (_, i) =>
      [...Array(length * length)]
        // eslint-disable-next-line no-unused-vars
        .map((_) => (~~(Math.random() * 36)).toString(36).toUpperCase())
        .slice(i * length, i * length + length)
        .join(""),
    ).join("-");
  }

  /**
   *
   * @param {Array} arr
   * @returns {any[]}
   */
  removeDuplicates(arr) {
    return [...new Set(arr)];
  }

  /**
   *
   * @param {Array} arr
   * @returns {*}
   */
  getUniqueValues(arr) {
    // eslint-disable-next-line no-unused-vars
    return arr.filter((v, _) => {
      return arr.indexOf(v) === arr.lastIndexOf(v);
    });
  }

  /**
   *
   * @param {Array} arr
   * @returns {*}
   */
  shuffleArray(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  /**
   *
   * @param {Array} arr
   * @param {Number} maxLen
   * @returns {*}
   */
  trimArray(arr, maxLen = 10) {
    if (arr.length > maxLen) {
      const len = arr.length - maxLen;
      arr = arr.slice(0, maxLen);
      arr.push(` and ${len} more items...`);
    }
    return arr;
  }

  /**
   *
   * @param {import('discord.js').Message} message
   * @param {import('discord.js').User} user
   * @returns {Promise<unknown>}
   */
  awaitResponse(message, user) {
    return new Promise((resolve, reject) => {
      const collector = message.channel.createMessageCollector({
        filter: (msg) =>
          msg.author.id === user.id && (msg.content || "").length,
        time: 60000,
        max: 1,
      });

      collector.on("collect", (msg) => {
        resolve(msg.content);

        msg.delete().catch(() => {
        });
      });

      collector.on("end", (_e, reason) => {
        if (reason === "time") reject();
      });
    });
  }

  /**
   *
   * @param {Number} bytes
   * @returns {string}
   */
  formatBytes(bytes) {
    if (bytes === 0) return "0 Bytes";
    const sizes = ["Bytes", "KB", "MB", "GB", "TB", "PB", "EB", "ZB", "YB"];
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return `${parseFloat((bytes / Math.pow(1024, i)).toFixed(2))} ${sizes[i]}`;
  }

  /**
   *
   * @param {String|Object} url
   * @returns {Promise<*>}
   */
  async request(...url) {
    let response;
    await fetch(...url)
      .then((res) => res.json())
      .then((json) => (response = json));
    return response;
  }

  /**
   *
   * @param {import('discord.js').CommandInteraction} interaction
   * @param {import('discord.js').MessageCreateOptions} sendContent
   */
  safeReply(interaction, sendContent = {}) {
    interaction[this.replyOrEdit(interaction)](sendContent);
  }

  /**
   *
   * @param {String} color
   * @returns {number|*|number}
   */
  resolveColor(color) {
    if (typeof color === "string") {
      if (color === "Random") return Math.floor(Math.random() * (0xffffff + 1));
      if (color === "Default") return 0;
      color = Color[color] ?? parseInt(color.replace("#", ""), 16);
    } else if (Array.isArray(color)) {
      color = (color[0] << 16) + (color[1] << 8) + color[2];
    }

    if (color < 0 || color > 0xffffff) throw new RangeError("Invalid color");
    else if (Number.isNaN(color)) throw new TypeError("Invalid number");

    return color;
  }

  /**
   *
   * @param {String} str
   * @param {import('discord.js').TextChannel} channel
   * @returns {string}
   */
  cleanContent(str, channel) {
    return str.replaceAll(/<(@[!&]?|#)(\d{17,19})>/g, (match, type, id) => {
      switch (type) {
        case "@":
        case "@!": {
          const member = channel.guild?.members.cache.get(id);
          if (member) {
            return `@${member.displayName}`;
          }

          const user = channel.client.users.cache.get(id);
          return user ? `@${user.username}` : match;
        }
        case "@&": {
          if (channel.type === ChannelType.DM) return match;
          const role = channel.guild.roles.cache.get(id);
          return role ? `@${role.name}` : match;
        }
        case "#": {
          const mentionedChannel = channel.client.channels.cache.get(id);
          return mentionedChannel ? `#${mentionedChannel.name}` : match;
        }
        default: {
          return match;
        }
      }
    });
  }

  /**
   *
   * @param {String} text
   * @returns {{animated: boolean, name: string, id: undefined}|{animated: boolean, name: string, id: string}}
   */
  parseEmoji(text) {
    if (text.includes("%")) text = decodeURIComponent(text);
    if (!text.includes(":"))
      return {animated: false, name: text, id: undefined};
    const match = text.match(/<?(?:(a):)?(\w{2,32}):(\d{17,19})?>?/);
    return (
      match && {animated: Boolean(match[1]), name: match[2], id: match[3]}
    );
  }

  /**
   *
   * @param {Object} def
   * @param {Object} given
   * @returns {*}
   */
  mergeDefault(def, given) {
    if (!given) return def;
    for (const key in def) {
      if (!Object.hasOwn(given, key) || given[key] === undefined) {
        given[key] = def[key];
      } else if (given[key] === Object(given[key])) {
        given[key] = this.mergeDefault(def[key], given[key]);
      }
    }

    return given;
  }

  /**
   *
   * @param {Number} x
   * @returns {boolean}
   */
  isOdd(x) {
    return !!(x & 1);
  }

  /**
   *
   * @param {import('discord.js').CommandInteraction} interaction
   * @param {import('discord.js').Message} msg
   * @param {import('discord.js').EmbedBuilder|import('../Utils/Embed/CustomEmbed')} embed
   * @param {Array} results
   * @param {Number} page
   * @param {Number} pages
   * @constructor
   */
  ButtonInteraction(interaction, msg, embed, results, page, pages) {
    const collector = msg.createMessageComponentCollector({
      time: 60000,
    });

    collector.on("collect", async (i) => {
      await i.deferUpdate();

      const id = interaction.user.id;
      if (i.user.id !== id) return;
      const name = i.customId;

      switch (name) {
        case "del":
          collector.stop("del");

          await msg.delete()

          break;
        case "first":
          page = 1;
          break;
        case "back":
          page--;
          break;
        case "next":
          page++;
          break;
        case "last":
          page = pages;
          break;
      }
      if (page <= 0) {
        page = pages;
      } else if (page > pages) {
        page = 1;
      }

      embed
        .setDescription(`${results[page - 1] || "No Data Found"}`)
        .setFooter({
          text: `Requested By: ${interaction.user.tag} | Page ${page} of ${pages}`,
          iconURL: interaction.user.avatarURL({dynamic: true}),
        });

      if (name !== "del") await msg.edit({embeds: [embed]});
    });

    collector.on("end", (collected, reason) => {
      if (reason === "time")
        return msg
          .edit({
            components: [],
          })
          .catch(() => {
          });
    });
  }

  /**
   *
   * @param {import('discord.js').Message} msg
   * @returns {Promise<boolean>}
   */
  async isMessageExist(msg) {
    return !!(await msg.fetch(true).catch(() => {
    }));
  }

  /**
   *
   * @param {import('discord.js').GuildResolvable} search
   * @param {import('discord.js').Guild} guild
   * @returns {Promise<*|null>}
   */
  async resolveMember(search, guild) {
    let member = null;
    if (!search || typeof search !== "string") return null;

    if (search.match(/^<@!?(\d+)>$/)) {
      const id = search.match(/^<@!?(\d+)>$/)[1];

      member = await guild.members.fetch(id).catch(() => {
      });

      if (member) return member;
    }

    member = await guild.members.fetch(search).catch(() => {
    });

    return member;
  }

  /**
   *
   * @param {import('discord.js').RoleResolvable} search
   * @param {import('discord.js').Guild} guild
   * @returns {*|null}
   */
  resolveRole(search, guild) {
    let role = null;
    if (!search || typeof search !== "string") return null;
    // Try ID search
    if (search.match(/^<@&!?(\d+)>$/)) {
      const id = search.match(/^<@&!?(\d+)>$/)[1];
      role = guild.roles.cache.get(id);
      if (role) return role;
    }
    // Try name search
    role = guild.roles.cache.find((r) => search === r.name);
    if (role) return role;
    role = guild.roles.cache.get(search);
    if (!role) role = guild.roles.cache.find((r) => r.name.startsWith(search));
    return role;
  }

  getInfo() {
    const promises = [
      this.client.cluster.fetchClientValues("guilds.cache.size"),
      this.client.cluster.broadcastEval((client) =>
        client.guilds.cache.reduce((acc, guild) => acc + guild.memberCount, 0),
      ),
    ];

    return Promise.all(promises).then((arr) => ({
      guilds: arr[0].reduce((acc, guildCount) => acc + guildCount, 0),
      members: arr[1].reduce((acc, memberCount) => acc + memberCount, 0),
    }));
  }

  /**
   * Find a guild across all Clusters
   * @param {string} guildid guildid
   * @returns {Object|undefined}
   */
  async getGuild(guildid) {
    return await this.client.cluster
      .broadcastEval((c, id) => c.guilds.cache.get(id), {context: guildid})
      .then((values) => values.find((value) => value));
  }

  /**
   * Find a user across all clusters
   * @param {string} userid userid
   * @return {Object|undefined}
   */
  async getUser(userid) {
    return await this.client.cluster
      .broadcastEval(async (c, id) => await c.users.fetch(id).catch(() => {
      }), {
        context: userid,
      })
      .then((values) => values.find((value) => value));
  }

  /**
   *
   * @param {Number} clusterId
   * @returns {Promise<*>}
   */
  async clusterExist(clusterId) {
    return await this.client.cluster
      .broadcastEval((bot, id) => bot.cluster.id === id, {
        context: clusterId,
      })
      .then((values) => values.find((value) => value));
  }

  async getFullInfo(cluster) {
    return await this.client.cluster.broadcastEval(
      (c) => {
        return {
          clusterId: c.cluster.id,
          shardIds: [...c.cluster.ids.keys()],
          totalGuilds: c.guilds.cache.size,
          totalMembers: c.guilds.cache
            .map((g) => g.memberCount)
            .reduce((a, b) => a + b, 0),
          ping: c.ws.ping,
          uptime: c.uptime,
          status: c.ws.status,
          memoryUsage: Object.fromEntries(
            // eslint-disable-next-line no-undef
            Object.entries(process.memoryUsage()).map((d) => {
              return d;
            }),
          ),
          perShardData: [...c.cluster.ids.keys()].map((shardId) => {
            return {
              shardId,
              clusterId: c.cluster.id,
              ping: c.ws.shards.get(shardId)?.ping,
              status: c.ws.shards.get(shardId)?.status,
              guilds: c.guilds.cache.filter((x) => x.shardId === shardId).size,
              members: c.guilds.cache
                .filter((x) => x.shardId === shardId)
                .map((g) => g.memberCount)
                .reduce((a, b) => a + b, 0),
            };
          }),
        };
      },
      isNaN(cluster) ? {} : {cluster},
    );
  }

  /**
   *
   * @param {Object} profile
   * @returns {number}
   */
  getCurrentOffenseLevel(profile) {
    let offenses = 0;
    for (const offense of profile.blacklist) offenses += offense.level;

    /**
     * 0 for All Good
     * 1 for Limited
     * 2 for Very Limited
     * 3 for At Risk
     * 4 for Suspended
     */
    // do:
    return Math.min(offenses, 4); // because the max level is 4
  }

  get snowflake() {
    const epoch = new Date(this.client.user.createdTimestamp);

    const snowflake = new Snowflake(epoch);

    return snowflake.generate();
  }

  fibonacci(n) {
    const sequence = [0, 1];
    for (let i = 2; i < n; i++) {
      sequence[i] = sequence[i - 1] + sequence[i - 2]
    }

    return sequence;
  }
};
