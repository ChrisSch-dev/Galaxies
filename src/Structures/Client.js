require("dotenv").config();
require("./Extend");
require("@utils/RegisterFont");

const {
  Client,
  GatewayIntentBits,
  Partials,
  Collection,
  Options,
} = require("discord.js");
const { Error, TypeError, ErrorCodes } = require("@utils/Error");
const { ClusterClient, getInfo } = require("discord-hybrid-sharding");
const Logger = require("./Logger");
const EmbedManager = require("./Managers/EmbedManager");
const Util = require("./Util");
const DatabaseManager = require("./Managers/DatabaseManager");
const WebhookManager = require("./Managers/WebhookManager");
const SentryManager = require("./Managers/SentryManager");
const LocalizationManager = require("./Managers/LocaleManager");
const GuildManager = require("./Managers/GuildManager");
const CacheManager = require("./Managers/CacheManager.js");

module.exports = class Galaxies extends Client {
  constructor(clientOptions = { bootClient: true, beta: false }) {
    super({
      makeCache: Options.cacheWithLimits({
        GuildScheduledEventManager: 0,
        PresenceManager: 0,
        StageInstanceManager: 0,
        ThreadManager: 0,
        GuildStickerManager: 0,
        GuildInviteManager: 0,
        DMMessageManager: 0,
        GuildForumThreadManager: 0,
        ThreadMemberManager: 0,
        GuildBanManager: 0,
        AutoModerationRuleManager: 0,
        VoiceStateManager: 0,
      }),
      shards: clientOptions.bootClient ? getInfo().SHARD_LIST : 1,
      shardCount: clientOptions.bootClient ? getInfo().TOTAL_SHARDS : 1,
      allowedMentions: {
        parse: ["users"],
        repliedUser: false,
      },
      partials: [
        Partials.Message,
        Partials.Channel,
        Partials.Reaction,
        Partials.User,
        Partials.GuildMember,
      ],
      intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.GuildMessageReactions,
        GatewayIntentBits.GuildMembers,
      ],
    });

    this.bootClient = clientOptions.bootClient;
    this.beta = clientOptions.beta;

    if (!clientOptions.bootClient && clientOptions.beta) throw new Error("Contradiction in Client Options.")

    this.debug = false;

    if (clientOptions.bootClient) this.cluster = new ClusterClient(this);

    this.config = require("../config.js");
    this.logger = new Logger(this);
    this.util = new Util(this);

    this.managers = {
      database: new DatabaseManager(this),
      webhook: new WebhookManager(this),
      sentry: new SentryManager(this),
      embed: new EmbedManager(this),
      i18next: new LocalizationManager(this),
      guild: new GuildManager(this),
      cache: new CacheManager(this)
    };

    this.commands = new Collection();
    this.events = new Collection();
    this.modals = new Collection();
  }
  async init() {
    await Promise.all([
      this.managers.database.load(),
      this.util.LoadEvents(),
      this.util.LoadCommands(),
      this.util.LoadModals(),

    ]);

    if (this.bootClient)
      // eslint-disable-next-line no-undef
      await super.login(this.beta ? process.env.BETA_BOT_TOKEN : process.env.BOT_TOKEN).catch(this.logger.error);

    await this.managers.guild.entitlements.HandleMissedSubscriptions()

    return this;
  }

  /**
   *
   * @param {BigInt} ms
   * @returns {Promise<unknown>}
   */
  delay(ms) {
    if (!ms) throw new Error(ErrorCodes.MissingArgument, "ms");
    if (typeof ms !== "number")
      throw new TypeError(ErrorCodes.IncorrectType, "number", typeof ms);

    return new Promise((res) => setTimeout(res, ms));
  }
  get version() {
    return this.config.version;
  }
};
