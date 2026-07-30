const Modal = require("../../Structures/Modal");
const {EmbedBuilder, MessageFlags} = require("discord.js");

module.exports = class extends Modal {
  constructor(...args) {
    super(...args, {
      name: "manageshop",
    });
  }

  async run(interaction, t) {
    const action = interaction.customId.split(':')[2];
    const customId = interaction.customId.split(":")[1];

    if (action === 'create') {
      await interaction.deferReply()

      const property = {
        id: this.client.util.snowflake,
        name: interaction.fields.getTextInputValue("name"),
        description: interaction.fields.getTextInputValue("description"),
        stock: interaction.fields.getTextInputValue("stock") || null,
        price: interaction.fields.getTextInputValue("price"),
      }

      if (property.stock !== null && !parseInt(property.stock)) return interaction.editReply({
        embeds: [this.client.managers.embed.error.cmdError(t('commands:economy.manageshop.data.invalidStock'), t)]
      })

      if (!parseInt(property.price)) return interaction.editReply({
        embeds: [this.client.managers.embed.error.cmdError(t('commands:economy.manageshop.data.invalidPrice'), t)]
      })

      switch (customId) {
        case "role": {
          const guildRole = interaction.guild.roles.cache.get(interaction.fields.getTextInputValue("role"));

          if (!guildRole) return interaction.editReply({
            embeds: [this.client.managers.embed.error.cmdError(t('commands:economy.manageshop.data.notExist'), t)]
          })

          property.role = guildRole.id;
          break;
        }
        case "random": {
          property.random = interaction.fields.getTextInputValue("random").split('\n');
          break;
        }
        case "level": {
          const number = parseInt(interaction.fields.getTextInputValue("level"));

          if (!number || number > 1000) return interaction.editReply({
            embeds: [this.client.managers.embed.error.cmdError(t('commands:economy.manageshop.data.invalidNum'), t)]
          })

          property.level = number;
          break;
        }
      }

      await this.client.managers.database.models.economyitem.create(
        property.id,
        interaction.guild.id,
        property.name,
        property.description,
        property.stock,
        property.price,
        true,
        false,
        {
          type: customId,
          data: property[customId] || null
        }
      );

      return interaction.editReply({
        embeds: [this.client.managers.embed.embed(interaction).setDescription(t('commands:economy.manageshop.data.successCreate', { name: property.name, id: property.id }))]
      })
    } else if (action === 'edit') {
      const currentEmbed = interaction.message.embeds[0];

      if (customId === 'name') {
        currentEmbed.fields[0].value = interaction.fields.getTextInputValue("name")
      } else if (customId === 'price') {
        const newPrice = interaction.fields.getTextInputValue("price");

        if (!parseInt(newPrice)) return interaction.reply({
          content: t('commands:economy.manageshop.data.notValidNumber'),
          flags: MessageFlags.Ephemeral
        })

        currentEmbed.fields[1].value = `$${newPrice}`
      } else if (customId === 'stock') {
        const newStock = interaction.fields.getTextInputValue("stock") || null

        if (newStock !== null && !parseInt(newStock)) return interaction.reply({
          content: t('commands:economy.manageshop.data.notValidNumber'),
          flags: MessageFlags.Ephemeral
        });

        currentEmbed.fields[2].value = newStock || "∞"
      } else if (customId === 'forsell' || customId === 'one') {
        const newValue = interaction.fields.getTextInputValue(customId === 'forsell' ? 'forsell' : "one");

        if (!["yes", 'no'].includes(newValue.toLowerCase())) return interaction.reply({
          content: t('commands:economy.manageshop.data.notValid'),
          flags: MessageFlags.Ephemeral
        });

        currentEmbed.fields[customId === 'forsell' ? 3 : 4].value = this.client.util.titleCase(newValue)
      } else if (customId === 'role') {
        const newValue = interaction.fields.getTextInputValue("role");

        const role = interaction.guild.roles.cache.get(newValue);

        if (!role) return interaction.reply({
          content: t('commands:economy.manageshop.data.notExist'),
          flags: MessageFlags.Ephemeral
        });

        currentEmbed.fields[5].value = role.toString()
      } else if (customId === 'message' || customId === 'random' || customId === 'level') {
        if (customId === 'level' && !parseInt(interaction.fields.getTextInputValue(customId))) return interaction.reply({
          content: t('commands:economy.manageshop.data.notValid'),
        })

        currentEmbed.fields[5].value = interaction.fields.getTextInputValue(customId)
      }

      await interaction.reply({
        content: t('commands:economy.manageshop.data.updateSuccess'),
        flags: MessageFlags.Ephemeral
      })

      await interaction.message.edit({
        embeds: [new EmbedBuilder(currentEmbed).setDescription(customId === 'description' ? interaction.fields.getTextInputValue("description") : currentEmbed.description)]
      })
    }
  }

  isURL(txt) {
    try {
      new URL(txt);

      return true;
    } catch (_) {
      return false;
    }
  }
};
