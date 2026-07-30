/* eslint-disable no-undef */
require("dotenv").config();
const { ClusterManager } = require("discord-hybrid-sharding");

const Manager = new ClusterManager(`${__dirname}/src/index.js`, {
  totalShards: "auto",
  shardsPerClusters: 1,
  token: process.env.BETA_BOT_TOKEN,
});

Manager.on("clusterCreate", (cluster) => {
  console.log(
    `[Process ${process.pid}] [Cluster ${cluster.id}] Launching Cluster ${cluster.id}`,
  );
});

Manager.spawn({ timeout: -1, delay: 20000 })
  .then(async () => {
    //.
  })
  .catch((err) => {
    console.error(err);
  });
