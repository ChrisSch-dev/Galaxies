const Command = require('../../../Structures/Command')
const {SlashCommandBuilder} = require('@discordjs/builders')
const {ActionRowBuilder} = require("discord.js");
const {Op} = require("sequelize");

module.exports = class extends Command {
  constructor(...args) {
    super(...args, {
      name: "shop",
      description: "View the server shop",
      category: "Economy",
      type: "slash",
    });
    const builder = new SlashCommandBuilder()
      .setName(this.name)
      .setDescription(this.description)
      .addSubcommand(sub => sub.setName("view").setDescription("Views the server economy shop"))
      .addSubcommand(sub => sub.setName("buy").setDescription("Purchase an item in the shop").addStringOption(opt => opt.setName("identifier").setDescription("The item identifier of the item you wish to purchase").setRequired(true)))

    this.createSlash(builder)
  }

  async execute(interaction, res, t) {
    await interaction.deferReply()

    const sub = interaction.options.getSubcommand()

    const EconomyShop = await this.client.managers.database.models.economyitem.model.findAll({
      where: {
        guildid: interaction.guild.id,
        forsell: true,
        stock: {
          [Op.or]: {
            [Op.gt]: 0,
            [Op.eq]: null
          }
        }
      }
    })

    if (sub === 'view') {
      if (!EconomyShop.length) return interaction.editReply({
        embeds: [this.client.managers.embed.error.cmdError(this.getLocal("nothingForSell"), t)]
      });

      const mapping = EconomyShop.map(c => `**${c.name}**\n${c.description}\n\n${this.getLocal("identifier")}: ${c.id}\n${this.getLocal("price")}: ${c.stock || this.getLocal("inf")}\n${this.getLocal("price")}: $${c.price}\n${this.getLocal("moreThanOne")}: ${!c.one}\n${this.getLocal("reward")}: ${this.toHumanize(t, c.redeem.type)}`)
      const {results, page, pages} = this.client.util.page(mapping, 5, '\n\n');

      const embed = this.client.managers.embed.embed(interaction)
        .setTitle(this.getLocal("shopTitle", { name: interaction.guild.name }))
        .setDescription(results[page - 1] || this.getLocal("nd"))

      const row = new ActionRowBuilder().addComponents(require('../../../Utils/getComponent').pagination);

      const msg = await interaction.editReply({
        embeds: [embed],
        components: [row]
      });

      return await this.client.util.ButtonInteraction(interaction, msg, embed, results, page, pages)
    } else if (sub === 'buy') {
      const BuyerProfile = await interaction.member.fetchEcoProfile() || await interaction.member.createEcoProfile()
      const Purchasing = interaction.options.getString("identifier");

      const Item = EconomyShop.find(c => c.id === Purchasing)
      const HasItem = BuyerProfile.inventory.find(c => c.id === Item.id)

      if (!Item) return interaction.editReply({
        embeds: [this.client.managers.embed.error.cmdError(this.getLocal("notExist"), t)]
      })

      if (BuyerProfile.balance.money < Item.price) return interaction.editReply({
        embeds: [this.client.managers.embed.error.cmdError(this.getLocal("broke"), t)]
      });

      // one: true - Can only hold one
      // one: false - Can hold more than one.
      if (Item.one && HasItem) return interaction.editReply({
        embeds: [this.client.managers.embed.error.cmdError(this.getLocal("validation"), t)]
      });

      if (!Item.forsell) return interaction.editReply({
        embeds: [this.client.managers.embed.error.cmdError(this.getLocal("nfs"), t)]
      })

      BuyerProfile.balance.money -= Item.price;
      HasItem ? HasItem.count += 1 : BuyerProfile.inventory.push({
        id: Item.id,
        count: 1,
      })

      await this.client.managers.database.models.economyprofile.update(`${interaction.guild.id}_${interaction.user.id}`, BuyerProfile.dataValues)

      if (Item.stock) {
        Item.stock -= 1;

        await this.client.managers.database.models.economyitem.update(Item.id, Item.dataValues)
      }

      return interaction.editReply({
        embeds: [this.client.managers.embed.embed(interaction).setDescription(this.getLocal("purchased", { item: Item.name, price: String(Item.price) }))]
      })
    }
  }

  toHumanize(t, reward) {
    return t(`commands:economy.shop.data.${reward}`)
  }
}