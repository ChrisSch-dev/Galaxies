const {Sequelize} = require('sequelize');
const Model = require('../Model');
const path = require('path');
const RedisManager = require('./RedisManager')

module.exports = class DatabaseManager {
  constructor(client) {
    this.client = client;

    this.redis = new RedisManager(client);

    this.sequalize = new Sequelize(
      this.client.config.loginCredentials.postgresql[this.client.beta ? "beta" : "production"].database,
      this.client.config.loginCredentials.postgresql[this.client.beta ? "beta" : "production"].username,
      this.client.config.loginCredentials.postgresql[this.client.beta ? "beta" : "production"].password,
      {
        dialect: "postgres",
        host: process.env.DB_HOST,
        logging: this.client.config.loginCredentials.postgresql[this.client.beta ? "beta" : "production"].logging ? this.log.bind(this) : false,
        define: {
          timestamps: false,
          freezeTableName: true
        }
      }
    )

    /**
     *
     * @type {Object.<string, Model>}
     */
    this.models = {}
  }

  /**
   *
   * @param {String} query
   * @param {Object} queryOptions
   * @returns {Promise<{results: unknown[], metadata: Object}>}
   */
  async query(query = '', queryOptions = {})  {
    const [results, metadata] = await this.sequalize.query(query, queryOptions)

    return { results, metadata }
  }

  get directory() {
    return `${this.client.util.directory}/Models/*.js`
  }

  log(message) {
    this.client.logger.log('Database', message);
  }

  async load() {
    await this.connect();
    await this.loadModels();
  }

  async connect() {
    this.client.logger.log('Database', 'Connecting to the database...');

    try {
      await this.sequalize.authenticate();
      this.client.logger.log('Database', 'Connection has been established successfully.');
    } catch (error) {
      this.client.logger.error(error);
    }
  }

  async loadModels() {
    const modelFiles = await this.client.util.loadFiles(this.directory);

    this.client.logger.log('Database', `Loading a total of ${modelFiles.length} models.`);

    for (const filePath of modelFiles) {
      delete require.cache[filePath];

      const {name} = path.parse(filePath);

      this.client.logger.log('Database', `Loading Model: ${name}`);

      const File = require(filePath);

      const model = new File(this.client, this);

      if (!(model instanceof Model)) {
        throw new TypeError('File is not an instance of Model');
      }

      await model.sync({alter: true});

      this.models[name] = model;

      this.client.logger.log('Database', `Loaded Model: ${name}`);
    }
  }

  /**
   *
   * @param {import('discord.js').Snowflake} userid
   * @param {import('discord.js').Snowflake} guildid
   * @param {BigInt} time
   * @param {String} reason
   * @returns {Promise<void|null>}
   */
  async createAFK(userid, guildid, time, reason) {
    const setAfk = await this.redis
      .setKey(
        `afk:${userid}:${guildid}`,
        {
          userid,
          guildid,
          time,
          reason,
          pings: [],
        },
        -1,
      )
      .catch(this.client.logger.error);

    if (!setAfk) return null;
    return setAfk;
  }

  /**
   *
   * @param {import('discord.js').Snowflake} userid
   * @param {import('discord.js').Snowflake} guildid
   * @param {Object} newData
   * @returns {Promise<void>}
   */
  async updateAFK(userid, guildid, newData) {
    const find = await this.redis.getKey(`afk:${userid}:${guildid}`, true);

    if (find) {
      await this.redis.setKey(`afk:${userid}:${guildid}`, newData, -1);
    }
  }

  /**
   *
   * @param {import('discord.js').Snowflake} userid
   * @param {import('discord.js').Snowflake} guildid
   * @returns {Promise<*|string|null>}
   */
  async getAFK(userid, guildid) {
    return await this.redis.getKey(`afk:${userid}:${guildid}`, true);
  }

  /**
   *
   * @param {import('discord.js').Snowflake} guildid
   * @param {import('discord.js').Snowflake} userid
   * @param {"global"|"guilds"|"users"} type
   * @returns {Promise<void>}
   */
  async deleteAfks(guildid, userid, type) {
    if (type === "global") {
      for await (const key of this.redis.redisClient.scanIterator({
        MATCH: "afk:*",
      })) {
        this.redis.delete(key);
      }
    } else if (type === "guilds") {
      for await (const key of this.redis.redisClient.scanIterator({
        MATCH: `afk:*:${guildid}`,
      })) {
        this.redis.delete(key);
      }
    } else if (type === "users") {
      for await (const key of this.redis.redisClient.scanIterator({
        MATCH: `afk:${userid}:${guildid}`,
      })) {
        this.redis.delete(key);
      }
    }
  }

}