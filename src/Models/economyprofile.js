const { DataTypes } = require('sequelize');
const Model = require('../Structures/Model.js');

module.exports = class EconomyProfileModel extends Model {
  constructor(client, manager) {
    super('economyprofile', {
      id: {
        type: DataTypes.TEXT,
        allowNull: false,
        primaryKey: true,
      },
      guildid: {
        type: DataTypes.TEXT,
        allowNull: false,
      },
      userid: {
        type: DataTypes.TEXT,
        allowNull: false
      },
      cooldowns: {
        type: DataTypes.JSONB,
        allowNull: false,
        defaultValue: {
          dailyCD: null,
          weeklyCD: null,
          workCD: null,
          robCD: null
        }
      },
      balance: {
        type: DataTypes.JSONB,
        allowNull: false,
        defaultValue: {
          bank: 0,
          money: 500
        }
      },
      inventory: {
        type: DataTypes.ARRAY(DataTypes.JSONB),
        allowNull: false,
        defaultValue: [],
      }
    }, client, manager);
  }

  create(id) {
    return this.model.create({
      id,
      guildid: id.split("_")[0],
      userid: id.split("_")[1]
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
  async fetch(id) {
    const config = await this.get(id);

    if (!config) {
      return this.create(id)
    }

    return config;
  }
}