const Command = require("../../../Structures/Command");
const Constants = require('../../../Utils/Constants')

module.exports = class extends Command {
  constructor(...args) {
    super(...args, {
      name: "clusters",
      description: "View cluster or shards status",
      category: "Owner",
      type: "text",
      usage: ["clusters <cluster_id>"],
      requiredDevTags: ["info_auth"],
      devOnly: true,
    });
  }
  async runLegacy({ args, message, t }) {
    const clusterNumber = parseInt(args[0]);

    const embed = this.client.managers.embed
      .embed(message)
      .setThumbnail(this.client.user.avatarURL());
    const numFormat = (num = 0) => Intl.NumberFormat("en-US").format(num);
    const format = (num = 0) => this.client.util.formatBytes(num);
    let MemoryInfoString = "";

    try {
      if (clusterNumber || clusterNumber === 0) {
        const clusterExist = await this.client.util.clusterExist(clusterNumber);

        if (!clusterExist && clusterNumber <= this.client.cluster.count - 1) return message.reply({
          content: `Cluster ${Constants.Processes.Clusters[clusterNumber]} is currently not ready. Please come back later!`
        })

        if (!clusterExist )
          return message.reply({
            content: `Cluster ${clusterNumber} does not exist.`,
          });

        const ClusterData = await this.client.util.getFullInfo(clusterNumber);

        if (!ClusterData)
          return message.reply({
            content: `Something went wrong while fetching Cluster ${clusterNumber} data.`,
          });

        const ShardData = ClusterData[0].perShardData;

        for (const data of Object.keys(ClusterData[0].memoryUsage)) {
          MemoryInfoString += `<:dot:1260547963764084807> **${this.client.util.titleCase(this.client.util.insertSpace(data))}:** ${format(ClusterData[0].memoryUsage[data])}\n`;
        }

        embed.setTitle(
          `${this.getCorrectEmoji.emojis[ClusterData[0].status]} ${Constants.Processes.Clusters[clusterNumber]} - ${this.getCorrectEmoji.text[ClusterData[0].status]}`,
        )
          .setDescription(`<:dot:1260547963764084807> **Cluster Name:** ${Constants.Processes.Clusters[clusterNumber]} (ID: ${clusterNumber})\n<:dot:1260547963764084807> **Child Processes:** Shards ${ClusterData[0].shardIds.join(", ")}\n<:dot:1260547963764084807> **Cluster Total Guilds:** ${numFormat(ClusterData[0].totalGuilds)}\n<:dot:1260547963764084807> **Cluster Total Users:** ${numFormat(ClusterData[0].totalMembers)}\n<:dot:1260547963764084807> **Cluster Ping:** ${Math.round(ClusterData[0].ping)}ms\n<:dot:1260547963764084807> **Uptime:** ${this.client.util.formatDuration(ClusterData[0].uptime)}\n${MemoryInfoString}
                    `);

        if (ShardData) {
          for (const shard of ShardData) {
            embed.addFields([
              {
                name: `${this.getCorrectEmoji.emojis[shard.status]} ${Constants.Processes.Shards[Number(shard.shardId)]} (ID: ${shard.shardId})`,
                value: `**Status:** ${this.getCorrectEmoji.text[shard.status]}\n**Shard Ping:** ${Math.round(shard.ping)}ms\n**Guilds:** ${numFormat(shard.guilds)}\n**Users:** ${numFormat(shard.members)}`,
                inline: true,
              },
            ]);
          }
        }
      } else {
        const convert = (arr = []) =>
          arr.reduce((prev, current) => prev + current, 0);

        const Clusters = this.client.cluster.count;
        const memoryUsage = await this.client.cluster.broadcastEval((_) =>
          // eslint-disable-next-line no-undef
          process.memoryUsage(),
        );
        const totalMemoryUsage = memoryUsage.reduce((prev, current) => {
          return {
            rss: prev.rss + current.rss,
            heapTotal: prev.heapTotal + current.heapTotal,
            heapUsed: prev.heapUsed + current.heapUsed,
            external: prev.external + current.external,
            arrayBuffers: prev.arrayBuffers + current.arrayBuffers,
          };
        });

        const guilds =
          await this.client.cluster.fetchClientValues("guilds.cache.size");

        const ping = await this.client.cluster.fetchClientValues("ws.ping");

        const users = await this.client.cluster.broadcastEval((client) =>
          client.guilds.cache.reduce(
            (acc, guild) => acc + guild.memberCount,
            0,
          ),
        );

        for (const data of Object.keys(totalMemoryUsage)) {
          for (const type of ["Total", "Average"]) {
            MemoryInfoString += `<:dot:1260547963764084807> **${type} ${this.client.util.titleCase(this.client.util.insertSpace(data))}:** ${format(type === "Average" ? totalMemoryUsage[data] / Clusters : totalMemoryUsage[data])}\n`;
          }
        }

        embed
          .setTitle(`Total Cluster(s): ${Clusters}`)
          .setDescription(MemoryInfoString)
          .addFields([
            {
              name: "Average Ping",
              value: `${Math.round(convert(ping) / Clusters)}ms`,
              inline: true,
            },
            {
              name: "Total Guild(s)",
              value: numFormat(convert(guilds)),
              inline: true,
            },
            {
              name: "Total User(s)",
              value: numFormat(convert(users)),
              inline: true,
            },
          ]);
      }

      message.reply({
        embeds: [embed],
      });
    } catch (e) {
      console.log(e);

      message.reply({
        content: `An error occurred. Error:\n${e.message}`,
      });
    }
  }
  get getCorrectEmoji() {
    const stable = "<:stable:1286334578297929768>";
    const average = "<:average:1286334580235698248>";
    const poor = "<:poor:1286334576331063378>";

    return {
      emojis: {
        0: stable,
        1: average,
        7: average,
        3: average,
        4: average,
        2: average,
        8: average,
        6: average,
        5: poor,
      },
      text: {
        0: "Ready",
        1: "Connecting",
        5: "Disconnected",
        7: "Identifying",
        3: "Idle",
        4: "Nearly",
        2: "Reconnecting",
        8: "Resuming",
        6: "Waiting For Guilds",
      },
    };
  }
};
