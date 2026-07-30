const redis = require("redis");

module.exports = class RedisManager {
  /**
   *
   * @param {import('../Client')} client Client
   */
  constructor(client) {
    this.client = client;
    this.ready = false;

    const { host, port, db, password } =
      this.client.beta ? this.client.config.loginCredentials.redis.beta : client.config.loginCredentials.redis.production;

    this.redisClient = redis.createClient({
      socket: {
        host,
        port,
      },
      password,
      database: db,
    });

    this.redisClient.on("connect", () => {
      this.ready = true;
      this.client.logger.log(
        "Redis",
        "Successfully connected to Redis Database.",
      );
    });

    this.redisClient.on("end", () => {
      this.ready = false;
      this.client.logger.warn(
        "Redis",
        "Connection disconnected from Redis Database, Pausing All Caching.",
      );
    });

    this.redisClient.on("error", (err) => {
      if (err.message.toLowerCase() === "socket closed unexpectedly")
        this.ready = false;
      this.client.logger.error(err);
    });

    this.connect();
  }
  async connect() {
    await this.redisClient.connect();

    await this.clearALL();
  }
  async clearALL() {
    await this.redisClient.flushDb()
  }

  /**
   *
   * @param {String} key
   * @returns {Promise<any|null>}
   */
  async getHash(key) {
    if (!this.ready) return null;
    if (this.client.debug)
      this.client.logger.debug(
        "Redis Cache",
        `Received request for receiving hash data for key: ${key}.`,
      );

    const data = await this.redisClient.HGETALL(key);

    if (!data || !Object.keys(data).length) return null;

    return JSON.parse(JSON.stringify(data));
  }

  /**
   *
   * @param {String} key
   */
  delete(key) {
    if (!this.ready) return null;
    if (this.client.debug)
      this.client.logger.debug(
        "Redis Cache",
        `Received request for deleting hash data: ${key}`,
      );
    this.redisClient.del(key);
  }

  /**
   *
   * @param {String} key
   * @param {String} field
   * @returns {null}
   */
  deleteHashField(key, field) {
    if (!this.ready) return null;
    if (this.client.debug)
      this.client.logger.debug(
        "Redis Cache",
        `Received request for deleting hash ${key} field ${field} data`,
      );
    this.redisClient.hDel(key, field);
  }

  /**
   *
   * @param {String} key
   * @param {String} field
   * @param {{}|any} value
   * @param {Number} time
   */
  async setHash(key, field, value, time) {
    if (!this.ready) return null;

    if (this.client.debug)
      this.client.logger.debug(
        "Redis Cache",
        `Received request for saving data for key: ${key} of field: ${field}.`,
      );
    let json = false;
    if (typeof value === "object") json = true;

    await this.redisClient.hSet(
      key,
      field,
      json ? JSON.stringify(value) : value,
    );

    if (time && time !== -1) await this.redisClient.expire(key, time);
  }
  /**
   *
   * @param {string} key Key
   * @param {number} time Time
   * @param {{}|any} values Values
   */
  async setHashes(key, time, values = {}) {
    if (!this.ready) return null;
    if (Object.keys(values).length <= 0) return;

    if (this.client.debug)
      this.client.logger.debug(
        "Redis Cache",
        `Received request for saving data for key: ${key}`,
      );

    await this.redisClient.hSet(key, values);

    if (time && time !== -1) await this.redisClient.expire(key, time);
  }

  /**
   *
   * @param {String} key
   * @param {Boolean} json
   * @returns {Promise<any|string|null>}
   */
  async getKey(key, json = true) {
    if (!this.ready) return null;
    if (this.client.debug)
      this.client.logger.debug(
        "Redis Cache",
        `Received request for receiving data for key: ${key}.`,
      );

    const data = await this.redisClient.get(key);

    if (!data) return null;

    return json ? JSON.parse(data) : data;
  }

  /**
   *
   * @param {String} key
   * @param {String} field
   * @param {Boolean} json
   * @returns {Promise<any|string|null>}
   */
  async getHashField(key, field, json = true) {
    if (!this.ready) return null;
    if (this.client.debug)
      this.client.logger.debug(
        "Redis Cache",
        `Received request for receiving data for key: ${key} field: ${field}`,
      );

    const data = await this.redisClient.hGet(key, field);
    return json ? JSON.parse(data) : data;
  }

  /**
   *
   * @param {String} key
   * @param {{}|any} data
   * @param {Number} time
   * @returns {Promise<null>}
   */
  async setKey(key, data, time) {
    if (!this.ready) return null;

    if (this.client.debug)
      this.client.logger.debug(
        "Redis Cache",
        `Received request for saving data for key: ${key}.`,
      );
    let json = false;
    if (typeof data === "object" || Array.isArray(data)) json = true;

    await this.redisClient.set(key, json ? JSON.stringify(data) : data);

    if (time && time !== -1) await this.redisClient.expire(key, time);
  }
};
