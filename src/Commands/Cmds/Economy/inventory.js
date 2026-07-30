const Command = require('../../../Structures/Command')
const {SlashCommandBuilder} = require('@discordjs/builders')
const {ActionRowBuilder} = require("discord.js");

module.exports = class extends Command {
  constructor(...args) {
    super(...args, {
      name: "inventory",
      description: "Manages your inventory content",
      category: "Economy",
      type: "slash"
    });
    const builder = new SlashCommandBuilder()
      .setName(this.name)
      .setDescription(this.description)
      .addSubcommand(sub => sub.setName("view").setDescription("Opens your inventory"))
      .addSubcommand(sub => sub.setName("use").setDescription("Use an item").addStringOption(opt => opt.setName("identifier").setDescription("The item identifier").setRequired(true)))
      .addSubcommand(sub => sub.setName("gift").setDescription("Gift an item to another user").addStringOption(opt => opt.setName("identifier").setDescription("The item identifier").setRequired(true)).addUserOption(opt => opt.setName("member").setDescription("The member to gift this item to").setRequired(true)))

    this.createSlash(builder)
  }

  async execute(interaction, res, t) {
    await interaction.deferReply()

    const sub = interaction.options.getSubcommand()
    const AuthEcoProfile = await interaction.member.fetchEcoProfile() || await interaction.member.createEcoProfile()
    const ShopItems = await this.client.managers.database.models.economyitem.model.findAll({
      where: {
        guildid: interaction.guild.id
      }
    })

    if (sub === 'view') {
      const toHuman = AuthEcoProfile.inventory.map(i => `${i.id} | ${ShopItems.find(si => si.id === i.id).name} | x${i.count}`)

      const {results, page, pages} = this.client.util.page(toHuman, 5);
      const embed = this.client.managers.embed.embed(interaction)
        .setDescription(results[0] || this.getLocal("nd"))
        .setTitle(this.getLocal("inv"))

      const as = new ActionRowBuilder().addComponents(
        require('../../../Utils/getComponent').pagination
      );

      const msg = await interaction.editReply({
        embeds: [embed],
        components: [as]
      })

      return this.client.util.ButtonInteraction(interaction, msg, embed, results, page, pages);
    } else if (sub === 'use') {
      const identifier = interaction.options.getString('identifier');

      const Item = AuthEcoProfile.inventory.find(i => i.id === identifier);
      const ItemMetaData = ShopItems.find(si => si.id === identifier)

      if (!ItemMetaData) return interaction.editReply({
        embeds: [this.client.managers.embed.error.cmdError(this.getLocal("notFoundInShop"), t)]
      })

      if (!Item) return interaction.editReply({
        embeds: [this.client.managers.embed.error.cmdError(this.getLocal("notFoundInInv"), t)]
      });

      switch (ItemMetaData.redeem.type) {
        case "role": {
          const role = interaction.guild.roles.cache.get(ItemMetaData.redeem.data);

          if (!role) return interaction.editReply({
            embeds: [this.client.managers.embed.error.cmdError(this.getLocal("notExist"), t)]
          })

          if (role.position >= interaction.guild.members.me.roles.highest.position) return interaction.editReply({
            embeds: [this.client.managers.embed.error.cmdError(this.getLocal("higherPos"), t)]
          });

          if (interaction.member.roles.cache.has(role.id)) return interaction.editReply({
            embeds: [this.client.managers.embed.error.cmdError(this.getLocal("alrdyHave"), t)]
          })

          await interaction.member.roles.add(role.id);
          break;
        }
        case "message": {
          await interaction.channel.send({
            content: `${ItemMetaData.redeem.data}\n\n- ${this.getLocal("iUsed")}: **${ItemMetaData.name} (${ItemMetaData.id})**`
          })
          break;
        }
        case "random": {
          await interaction.channel.send({
            content: `${ItemMetaData.redeem.data[Math.floor(Math.random() * ItemMetaData.redeem.data.length)]}\n\n- ${this.getLocal("iUsed")}: **${ItemMetaData.name} (${ItemMetaData.id})**`
          })
          break;
        }
        case "level": {
          if (!res.levels.status) return interaction.editReply({
            embeds: [this.client.managers.embed.error.cmdError(this.getLocal("lvlDis"), t)]
          });

          const LevelProfile = await this.client.managers.database.models.levelprofile.fetch(`${interaction.guild.id}_${interaction.user.id}`, interaction.guild.id, interaction.user.id);

          const level = Math.floor(0.1 * Math.sqrt(LevelProfile.xp || 0));
          const xpToAdd = ((level + ItemMetaData.redeem.data) / 0.1) ** 2 - (level / 0.1) ** 2;

          LevelProfile.xp = level + ItemMetaData.redeem.data > 1000 ? 100000000 : LevelProfile.xp + xpToAdd;

          await this.client.managers.data.models.levelprofile.update(`${interaction.guild.id}_${interaction.user.id}`, {
            xp: LevelProfile.xp
          });
          break;
        }
      }

      Item.count > 1 ? Item.count -= 1 : AuthEcoProfile.inventory.splice(AuthEcoProfile.inventory.findIndex(i => i.id === identifier), 1)

      await interaction.member.updateEcoProfile(AuthEcoProfile.dataValues)

      return interaction.editReply({
        embeds: [this.client.managers.embed.embed(interaction).setDescription(this.getLocal("used", { item: `**${ItemMetaData.name} (${ItemMetaData.id})**` }))]
      })
    } else if (sub === 'gift') {
      const Recipient = interaction.options.getMember("member")
      const Identifier = interaction.options.getString('identifier')

      if (!Recipient) return interaction.editReply({
        embeds: [this.client.managers.embed.error.cmdError(this.getLocal("notInGuild"), t)]
      })

      const RecipientEcoProfile = await Recipient.fetchEcoProfile() || await Recipient.createEcoProfile();
      const ItemMetaData = ShopItems.find(si => si.id === Identifier)

      const RecipientItem = RecipientEcoProfile.inventory.find(i => i.id === Identifier)
      const AuthItem = AuthEcoProfile.inventory.find(i => i.id === Identifier)

      if (!ItemMetaData) return interaction.editReply({
        embeds: [this.client.managers.embed.error.cmdError(this.getLocal("notFoundInShop"), t)]
      })

      if (!AuthItem) return interaction.editReply({
        embeds: [this.client.managers.embed.error.cmdError(this.getLocal("notFoundInInv"), t)]
      })

      if (ItemMetaData.one && RecipientItem) return interaction.editReply({
        embeds: [this.client.managers.embed.error.cmdError(this.getLocal("disallow"), t)]
      })

      AuthItem.count > 1 ? AuthItem.count -= 1 : AuthEcoProfile.inventory.splice(AuthEcoProfile.inventory.findIndex(i => i.id === Identifier), 1);
      RecipientItem?.count > 1 ? RecipientItem.count += 1 : RecipientEcoProfile.inventory.push({
        id: Identifier,
        count: 1
      })

      await Promise.all([
        interaction.member.updateEcoProfile(AuthEcoProfile.dataValues),
        Recipient.updateEcoProfile(RecipientEcoProfile.dataValues)
      ]);

      return interaction.editReply({
        embeds: [this.client.managers.embed.embed(interaction).setDescription(this.getLocal("transComplete"))]
      })
    }
  }
}