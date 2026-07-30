const { DataTypes } = require('sequelize');
const Model = require('../Structures/Model.js');

module.exports = class ProfilesModel extends Model {
  constructor(client, manager) {
    super('profiles', {
      userid: {
        type: DataTypes.TEXT,
        allowNull: false,
        primaryKey: true,
      },
      profile: {
        type: DataTypes.JSONB,
        allowNull: false,
        defaultValue: {
          bio: null,
          footer: null,
          color: null,
          timestamp: false,
          birthday: null
        }
      },
      blacklist: {
        type: DataTypes.ARRAY(DataTypes.JSONB),
        allowNull: false,
        defaultValue: []
      },
      badges: {
        type: DataTypes.ARRAY(DataTypes.TEXT),
        allowNull: false,
        defaultValue: []
      },
      tags: {
        type: DataTypes.ARRAY(DataTypes.TEXT),
        allowNull: false,
        defaultValue: []
      },
      locales: {
        type: DataTypes.TEXT,
        allowNull: false,
        defaultValue: "en-US"
      },
    }, client, manager);
  }

  create(id) {
    return this.model.create({
      userid: id
    })
  }
  async get(id) {
    return this.model.findOne({
      where: {
        userid:id
      }
    })
  }
  async update(id, data) {
    return this.model.update(data, {
      where: {
        userid:id
      }
    })
  }
  async delete(id) {
    return this.model.destroy({
      where: {
        userid:id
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