const {DataTypes} = require('sequelize');
const Model = require('../Structures/Model.js');

module.exports = class StarboardModel extends Model {
  constructor(client, manager) {
    super('starboard', {
      sourceid: {
        type: DataTypes.TEXT,
        allowNull: false,
        primaryKey: true
      },
      guildid: {
        type: DataTypes.TEXT,
        allowNull: false
      },
      channelid: {
        type: DataTypes.TEXT,
        allowNull: false
      },
      starboardmessage: {
        type: DataTypes.TEXT,
        allowNull: false
      },
      stars: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0
      },
      starredon: {
        type: DataTypes.BIGINT,
        allowNull: false
      }
    }, client, manager);
  }
  create(id, guildid, channelid, starboardmessage, stars = 0, starredon) {
    return this.model.create({
      sourceid: id,
      guildid: guildid,
      channelid: channelid,
      starboardmessage,
      stars,
      starredon
    })
  }
  async get(id) {
    return this.model.findOne({
      where: {
        sourceid:id
      }
    })
  }
  async update(id, data) {
    return this.model.update(data, {
      where: {
        sourceid:id
      }
    })
  }
  async delete(id) {
    return this.model.destroy({
      where: {
        sourceid:id
      },
      force: true
    })
  }
  async fetch(id, guildid, channelid, starboardmessage, stars, starredOn) {
    const config = await this.get(id);

    if (!config) {
      return this.create(id, guildid, channelid, starboardmessage, stars, starredOn)
    }

    return config;
  }
}