const {DataTypes} = require('sequelize')
const Model = require('../Structures/Model');

module.exports = class EconomyItemModel extends Model {
  constructor(client, manager) {
    super("economyitem", {
      id: {
        type: DataTypes.TEXT,
        allowNull: false,
        primaryKey: true
      },
      guildid: {
        type: DataTypes.TEXT,
        allowNull: false
      },
      name: {
        type: DataTypes.TEXT,
        allowNull: false
      },
      description: {
        type: DataTypes.TEXT,
        allowNull: false,
      },
      stock: {
        type: DataTypes.INTEGER,
        allowNull: true
      },
      price: {
        type: DataTypes.INTEGER,
        allowNull: false
      },
      forsell: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true
      },
      one: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false
      },
      redeem: {
        type: DataTypes.JSONB,
        allowNull: false,
        defaultValue: {
          type: null, // role | message | random | level
          data: null,
        },
      }
    }, client, manager);
  }

  create(id, guildid, name, description, stock, price, forsell, one, redeem) {
    return this.model.create({
      id,
      guildid,
      name,
      description,
      stock,
      price,
      forsell,
      one,
      redeem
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

  async fetch(id, guildid, name, description, stock, price, forsell, one, redeem) {
    const config = await this.get(id);

    if (!config) {
      return this.create(id, guildid, name, description, stock, price, forsell, one, redeem)
    }

    return config;
  }
}