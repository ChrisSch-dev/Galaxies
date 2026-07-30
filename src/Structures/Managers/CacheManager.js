const {Sweepers} = require("discord.js");

module.exports = class CacheSweeperManager {
  /**
   * Client Property
   * @param {import('../Client')} client Client;
   */
  constructor(client) {
    this.client = client;

    this.client.logger.log(
      "CacheSweeperManager",
      "Successfully initiated CacheSweeper Manager"
    );

    setInterval(async () => {
      try {
        await this.wipeCache();

        this.client.logger.log(
          "CacheSweeperManager",
          "Successfully cleared djs internal cache."
        );
      } catch (err) {
        this.client.logger.log(
          "CacheSweeperManager",
          "Something went wrong while trying to sweep djs interal cache."
        );
        console.log(err);
      }
    }, 4.32e7);
  }

  async wipeCache() {
    const clearCache = await Promise.all([
      this.client.sweepers.sweepUsers(
        Sweepers.filterByLifetime({
          lifetime: 43200,
        })()
      ),
      this.client.sweepers.sweepGuildMembers(
        Sweepers.filterByLifetime({
          lifetime: 43200,
        })()
      ),
      this.client.sweepers.sweepMessages(
        Sweepers.filterByLifetime({
          lifetime: 43200,
        })()
      ),
      this.client.sweepers.sweepEmojis(
        Sweepers.filterByLifetime({
          lifetime: 43200,
        })()
      )
    ]);

    const totalAmount = clearCache.reduce((prev, current) => prev + current);

    this.client.logger.log(
      `CacheSweeperManager - Cluster ${this.client.cluster.id}`,
      `Successfully cleared ${totalAmount} cached items.`
    );
  }
};
