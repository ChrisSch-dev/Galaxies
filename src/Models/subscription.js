const { DataTypes } = require('sequelize');
const Model = require('../Structures/Model.js');

module.exports = class SubscriptionModel extends Model {
  constructor(client, manager) {
    super('subscription', {
      id: {
        type: DataTypes.TEXT,
        primaryKey: true,
      },
      guildid: {
        type: DataTypes.TEXT,
        allowNull: false,
      },
      starttimestamp: {
        type: DataTypes.BIGINT,
        allowNull: true
      },
      endtimestamp: {
        type: DataTypes.BIGINT,
        allowNull: true,
      },
      skuid: {
        type: DataTypes.TEXT,
        allowNull: false
      },
    }, client, manager);
  }

  /**
   *
   * @param {String} id
   * @param {String} guildid
   * @param {String} skuid
   * @param {BigInt|null} starttimestamp
   * @param {BigInt|null} endtimestamp
   * @returns {*}
   */
  create(id, guildid, skuid, starttimestamp = null, endtimestamp = null) {
    return this.model.create({
      id, guildid, skuid, starttimestamp, endtimestamp
    })
  }
  async get(id) {
    return this.model.findOne({
      where: {
        id
      }
    })
  }
  async update(id, data) {
    return this.model.update(data, {
      where: {
        id
      }
    })
  }
  async delete(id) {
    return this.model.destroy({
      where: {
        id
      },
      force: true
    })
  }
  async fetch(id, guildid, skuid, starttimestamp, endtimestamp) {
    const config = await this.get(id);

    if (!config) {
      return this.create(id, guildid, skuid, starttimestamp, endtimestamp)
    }

    return config;
  }
}