/* eslint-disable no-undef */
require("dotenv").config();
const { ClusterManager } = require("discord-hybrid-sharding");
const { clusterDebug } = require("./src/config");

const Manager = new ClusterManager(`${__dirname}/src/index.js`, {
  totalShards: "auto",
  shardsPerClusters: 7,
  token: process.env.BOT_TOKEN,
});

Manager.on("clusterCreate", (cluster) => {
  console.log(
    `[Process ${process.pid}] [Cluster ${cluster.id}] Launching Cluster ${cluster.id}`,
  );
});

if (clusterDebug) {
  Manager.on("debug", (cluster, message) => {
    console.log(
      `[Process ${process.pid}] [Cluster ${cluster.id}] [Debug] » ${message}`,
    );
  });
};

Manager.spawn({ timeout: -1, delay: 20000 })
  .then(async () => {
    //.
  })
  .catch((err) => {
    console.error(err);
  });
