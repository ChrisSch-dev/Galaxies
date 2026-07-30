const { DataTypes } = require('sequelize');
const Model = require('../Structures/Model.js');

module.exports = class GiveawayModel extends Model {
  constructor(client, manager) {
    super('giveaway', {
      id: {
        type: DataTypes.TEXT,
        allowNull: false,
        primaryKey: true,
      },
      guildid: {
        type: DataTypes.TEXT,
        allowNull: false,
      },
      channelid: {
        type: DataTypes.TEXT,
        allowNull: false
      },
      active: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true,
      },
      time: {
        type: DataTypes.BIGINT,
        allowNull: false
      },
      winners: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      reward: {
        type: DataTypes.TEXT,
        allowNull: false,
      },
      host: {
        type: DataTypes.TEXT,
        allowNull: false
      },
      date: {
        type: DataTypes.BIGINT,
        allowNull: false
      },
      roles: {
        type: DataTypes.ARRAY(DataTypes.TEXT),
        allowNull: false,
        defaultValue: []
      }
    }, client, manager);
  }

  create(id, guildid, channelid, time, winners, reward, host, date) {
    return this.model.create({
      id,
      guildid,
      channelid,
      time,
      winners,
      reward,
      host,
      date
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
  async fetch(id, guildid, channelid, time, winners, reward, host, date) {
    const config = await this.get(id);

    if (!config) {
      return this.create(id, guildid, channelid, time, winners, reward, host, date)
    }

    return config;
  }
}