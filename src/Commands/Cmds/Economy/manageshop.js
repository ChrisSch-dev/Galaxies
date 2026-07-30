const Command = require('../../../Structures/Command')
const {SlashCommandBuilder} = require("@discordjs/builders")
const {
  ActionRowBuilder,
  ModalBuilder,
  TextInputStyle,
  TextInputBuilder, ButtonBuilder, ButtonStyle
} = require("discord.js");

module.exports = class extends Command {
  constructor(...args) {
    super(...args, {
      name: "manageshop",
      description: "Manages the Server Economy Shop",
      category: "Economy",
      type: "slash",
      userPermissions: ['ManageGuild']
    });
    const builder = new SlashCommandBuilder()
      .setName(this.name)
      .setDescription(this.description)
      .addSubcommand(sub => sub.setName("create").setDescription("Create a new item").addStringOption(opt => opt.setName("type").setDescription("Define the reward type of this reward.").setRequired(true).addChoices(...[
          {name: "Role Redemption", value: "role"},
          {name: "Fixed Message", value: "message"},
          {name: "Randomized Message", value: "random"},
          {name: "Increase Level", value: "level"}
        ],
      )))
      .addSubcommand(sub => sub.setName("delete").setDescription("Deletes an existing item").addStringOption(opt => opt.setName("identifier").setDescription("Item Identifier").setRequired(true)))
      .addSubcommand(sub => sub.setName("edit").setDescription("Edits an existing item").addStringOption(opt => opt.setName("identifier").setDescription("Item Identifier").setRequired(true)))
      .addSubcommand(sub => sub.setName("list").setDescription("List all the shop items indiscriminately."))

    this.createSlash(builder);
  }

  async execute(interaction, res, t) {
    const sub = interaction.options.getSubcommand()

    if (['delete', 'edit', 'list'].includes(sub)) await interaction.deferReply();

    const ItemsList = await this.client.managers.database.models.economyitem.model.findAll({
      where: {
        guildid: interaction.guild.id
      }
    })
    const identifier = interaction.options.getString("identifier");

    if (sub === 'delete') {
      const Item = ItemsList.find(c => c.id === identifier)

      if (!Item) return interaction.editReply({
        embeds: [this.client.managers.embed.error.cmdError(this.getLocal("notInShop"), t)]
      })

      await this.client.managers.database.models.economyitem.delete(Item.id);

      const GetAllGuildEcoProfile = await this.client.managers.database.models.economyprofile.model.findAll({
        where: {
          guildid: interaction.guild.id
        }
      });

      for (const profile of GetAllGuildEcoProfile) {
        profile.inventory.splice(profile.inventory.findIndex(i => i.id === Item.id), 1);

        await this.client.managers.database.models.economyprofile.update(profile.id, profile.dataValues)
      }

      return interaction.editReply({
        embeds: [this.client.managers.embed.embed(interaction).setDescription(this.getLocal("deleted", { identifier: identifier }), t)]
      });
    } else if (sub === 'edit') {
      const Item = ItemsList.find(c => c.id === identifier)

      if (!Item) return interaction.editReply({
        embeds: [this.client.managers.embed.error.cmdError(this.getLocal("notInShop"), t)]
      })

      const row1 = new ActionRowBuilder()
      const row2 = new ActionRowBuilder().addComponents([
        new ButtonBuilder()
          .setStyle(ButtonStyle.Primary)
          .setLabel(this.getLocal("moreThanOne"))
          .setCustomId("one"),
        new ButtonBuilder()
          .setStyle(ButtonStyle.Primary)
          .setLabel(this.getLocal(Item.redeem.type))
          .setCustomId(Item.redeem.type)
      ])

      for (const title of ['Name', 'Description', 'Price', 'Stock', 'For Sell']) {
        row1.addComponents([
          new ButtonBuilder()
            .setStyle(ButtonStyle.Primary)
            .setLabel(this.getLocal(title.replaceAll(" ", "").toLowerCase()))
            .setCustomId(title.replaceAll(" ", "").toLowerCase())
        ])
      }

      for (const title of ['Complete', 'Cancel']) {
        row2.addComponents([
          new ButtonBuilder()
            .setStyle(title === 'Complete' ? ButtonStyle.Success : ButtonStyle.Danger)
            .setLabel(this.getLocal(title.toLowerCase()))
            .setCustomId(title.toLowerCase())
        ])
      }

      const embed = this.client.managers.embed.embed(interaction)
        .setTitle(this.getLocal("modify", { item: Item.name }))
        .setDescription(Item.description || "\u200B")
        .addFields([
          {
            name: this.getLocal("name"),
            value: `${Item.name || "\u200B"}`,
            inline: true
          },
          {
            name: this.getLocal("price"),
            value: `$${Item.price}`,
            inline: true
          },
          {
            name: this.getLocal("stock"),
            value: `${Item.stock === null ? "∞" : Item.stock}`,
            inline: true
          },
          {
            name: this.getLocal("For Sell"),
            value: Item.forsell ? this.getLocal("yes") : this.getLocal("no"),
            inline: true
          },
          {
            name: this.getLocal("moreThanOne"),
            value: Item.one ? this.getLocal("yes") : this.getLocal("no"),
            inline: true
          },
          {
            name: this.getLocal("data"),
            value: Item.redeem.type === 'role' ? `<@&${Item.redeem.data}>` : Item.redeem.type === 'message' ? Item.redeem.data | "\u200B" : Item.redeem.type === 'random' ? Item.redeem.data.join('\n') : Item.redeem.data
          }
        ])

      const msg = await interaction.editReply({
        embeds: [embed],
        components: [row1, row2]
      })

      const collector = msg.createMessageComponentCollector();

      collector.on('collect', async (btn) => {
        if (['name', 'description', 'price', 'stock', 'forsell', 'one', 'role', 'message', 'random', 'level'].includes(btn.customId)) {
          const TIB = new TextInputBuilder()
            .setCustomId(btn.customId)
            .setLabel(this.getLocal("nv", { constraint: btn.customId }))
            .setRequired(btn.customId !== 'stock')
            .setMaxLength(btn.customId === 'title' ? 250 : btn.customId === 'description' ? 500 : btn.customId === 'random' ? 1024 : btn.customId === 'message' ? 1024 : 4000)
            .setStyle(['name', 'description', 'stock', 'price', 'role', 'level'].includes(btn.customId) ? TextInputStyle.Short : TextInputStyle.Paragraph)

          const Modal = new ModalBuilder()
            .setCustomId(`manageshop:${btn.customId}:edit`)
            .setTitle(this.getLocal("esi", { item: Item.name }))
            .addComponents(
              new ActionRowBuilder()
                .addComponents(TIB)
            )

          return btn.showModal(Modal);
        } else if (['complete', 'cancel'].includes(btn.customId)) {
          await btn.deferUpdate();
          await collector.stop();

          if (btn.customId === 'cancel') {
            return btn.message.edit({
              components: [],
              embeds: [this.client.managers.embed.embed(interaction).setDescription(this.getLocal("canProcess"))]
            })
          } else if (btn.customId === 'complete') {
            const embed = btn.message.embeds[0];

            const updateObject = {
              name: embed.fields[0].value,
              description: embed.description,
              price: Number(embed.fields[1].value.replace("$", "")),
              stock: embed.fields[2].value === "∞" ? null : Number(embed.fields[2].value),
              forsell: embed.fields[3].value === 'Yes',
              one: embed.fields[4].value === 'Yes',
              redeem: {
                type: Item.redeem.type,
                data: Item.redeem.type === 'nickname' ? null : Item.redeem.type === 'random' ? embed.fields[5].value.split('\n') : Item.redeem.type === 'role' ? embed.fields[5].value.replace("<", "").replace(">", "").replace("@", "").replace("&", "") : Item.redeem.type === 'level' ? parseInt(embed.fields[5].value) : embed.fields[5].value
              }
            };

            await this.client.managers.database.models.economyitem.update(Item.id, updateObject)

            return btn.message.edit({
              components: [],
              embeds: [this.client.managers.embed.embed(interaction).setDescription(this.getLocal("successUpdate", { item: updateObject.name }))]
            })
          }

        }
      })
    } else if (sub === 'create') {
      const RewardType = interaction.options.getString("type")

      const Modal = new ModalBuilder()
        .setCustomId(`manageshop:${RewardType}:create`)
        .setTitle(this.getLocal("createNewItem", { type: RewardType }))
        .addComponents(
          new ActionRowBuilder()
            .addComponents(
              new TextInputBuilder()
                .setCustomId("name")
                .setLabel(this.getLocal("itemName"))
                .setStyle(TextInputStyle.Short)
                .setMaxLength(250)
                .setRequired(true)
            ),
          new ActionRowBuilder()
            .addComponents(
              new TextInputBuilder()
                .setCustomId("description")
                .setLabel(this.getLocal("itemDesc"))
                .setStyle(TextInputStyle.Short)
                .setMaxLength(500)
                .setRequired(true)
            ),
          new ActionRowBuilder()
            .addComponents(
              new TextInputBuilder()
                .setCustomId("stock")
                .setLabel(this.getLocal("amoStock"))
                .setPlaceholder(this.getLocal("empty"))
                .setStyle(TextInputStyle.Short)
                .setRequired(false)
            ),
          new ActionRowBuilder()
            .addComponents(
              new TextInputBuilder()
                .setCustomId("price")
                .setLabel(this.getLocal("priceForItem"))
                .setStyle(TextInputStyle.Short)
                .setRequired(true)
            ),
        )


      switch (RewardType) {
        case "role":
          Modal.addComponents(
            new ActionRowBuilder()
              .addComponents(
                new TextInputBuilder()
                  .setCustomId("role")
                  .setLabel(this.getLocal("roleId"))
                  .setPlaceholder(this.getLocal("iri"))
                  .setStyle(TextInputStyle.Short)
                  .setRequired(true)
              )
          )
          break;
        case "message":
          Modal.addComponents(
            new ActionRowBuilder()
              .addComponents(
                new TextInputBuilder()
                  .setCustomId("message")
                  .setLabel(this.getLocal("msgRedemp"))
                  .setMaxLength(1024)
                  .setStyle(TextInputStyle.Paragraph)
                  .setRequired(true)
              )
          )
          break;
        case "random":
          Modal.addComponents(
            new ActionRowBuilder()
              .addComponents(
                new TextInputBuilder()
                  .setCustomId("random")
                  .setLabel(this.getLocal("randomRedemp"))
                  .setPlaceholder(this.getLocal("randomPlaceholder"))
                  .setMaxLength(1024)
                  .setStyle(TextInputStyle.Paragraph)
                  .setRequired(true)
              )
          )
          break;
        case "level":
          Modal.addComponents(
            new ActionRowBuilder()
              .addComponents(
                new TextInputBuilder()
                  .setCustomId("level")
                  .setLabel(this.getLocal("amoLevel"))
                  .setStyle(TextInputStyle.Short)
                  .setRequired(true)
              )
          )
          break;
      }

      await interaction.showModal(Modal)
    } else if (sub === 'list') {
      if (!ItemsList.length) return interaction.editReply({
        embeds: [this.client.managers.embed.error.cmdError(this.getLocal("noItem"), t)]
      })

      const mapping = ItemsList.map(c => `**${c.name} (${c.id})**\n${c.description}\n\n${this.getLocal("price")}: $${c.price}\n**${this.getLocal("stock")}:** ${c.stock ?? "Infinite"}\n**${this.getLocal("forsell")}:** ${c.forsell ? "Yes" : "No"}\n**${this.getLocal("moreThanOne")}:** ${!c.one}\n${this.getLocal("type")}: ${c.redeem.type}`)
      const { results, page, pages } = this.client.util.page(mapping, 5);

      const embed = this.client.managers.embed.embed(interaction)
        .setTitle(this.getLocal("shopTitle", { name: interaction.guild.name }))
        .setDescription(results[page - 1] || this.getLocal("nd"))

      const row = new ActionRowBuilder().addComponents(require('../../../Utils/getComponent').pagination);

      const msg = await interaction.editReply({
        embeds: [embed],
        components: [row]
      });

      return await this.client.util.ButtonInteraction(interaction, msg, embed, results, page, pages)
    }
  }
}
