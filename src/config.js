/* eslint-disable no-undef */
module.exports = {
  version: "5.2.0",
  prefix: "-",
  // let discord-hybrid-sharding send us cluster debug events
  // when we urgently need to see what is going on when this cluster loads,
  // toggle this to true
  clusterDebug: process.argv.includes('--cluster-debug'),
  colors: {
    default: 0x5865f2,
    main: 0x292b2f,
    failed: 0xd53b3e,
    green: 0x3ff076,
  },
  invites: {
    admin:
      "https://discord.com/api/oauth2/authorize?client_id=814441758037377045&permissions=8&scope=bot%20applications.commands",
    normal:
      "https://discord.com/oauth2/authorize?client_id=814441758037377045&permissions=1375332592854&scope=bot%20applications.commands",
  },
  owners: [
    "592663451978039298",
    "586913853804249090",
    "747870498221719592",
    "474255126228500480",
    "474529598504304641",
    "1248492933875765328"
  ],
  emotes: {
    success: "<:tick:1286334773379334267>",
    error: "<:cross:1286334574367866901>",
    no: "<:cross:1286334574367866901>",
    loading: "<a:fetching:1305177263204995154>",
  },
  clientInfo: {
    supportserver: "https://discord.gg/r2TtKuPzmB",
    supportserverId: "1254509948008927282",
    vote: "https://top.gg/bot/814441758037377045",
    statuspage: "https://epochstudio.statuspage.io/",
    website: "https://galaxies-tech.vercel.app/",
  },
  loginCredentials: {
    postgresql: {
      production: {
        "active": true,
        "name": "galaxies",
        "database": "galaxies",
        "username": "postgres",
        "password": process.env.POSTGRES_POSTGRES,
        "dialect": "postgres",
        "logging": false
      },
      beta: {
        "active": true,
        "name": "galaxiesbeta",
        "database": "galaxiesbeta",
        "username": "postgres",
        "password": process.env.POSTGRES_POSTGRES,
        "dialect": "postgres",
        "logging": false
      }
    },
    redis: {
      production: {
        host: process.env.DB_HOST,
        port: 6379,
        db: 1,
        password: process.env.REDIS_CLI,
      },
      beta: {
        host: process.env.DB_HOST,
        port: 6379,
        db: 2,
        password: process.env.REDIS_CLI,
      }
    },
    msgbroker: {
      production: {
        signature: "galaxies",
        receiveTransactionInfo: true,
      },
      beta: {
        signature: "galaxiesbeta",
        receiveTransactionInfo: false
      }
    }
  },
  webhook: {
    blacklist:
      "https://discord.com/api/webhooks/1253923012068249640/6yZQpRpoBz5Q91K7kfN7Y0dggPZzAyruGp9g9WD1D1-G6vGUGVm0cFjthzOYbf_c0wrP",
    join: "https://discord.com/api/webhooks/1253922539835621407/dICgZabx5YsRQ1yvOO0M07sj-8cYMs10u7ElBZgU-SjSxk7-0oL5C_-jpF61LeSnM4wn",
    leave:
      "https://discord.com/api/webhooks/1253922601961656381/ZXoZDehpWWTMIe-Z28KakmRatUAdRKLEWSPgpMZOWQyqKmoYQIa5YEGIxJOpZyPo8hsC",
    eval: "https://discord.com/api/webhooks/1253922944434962472/FgPSLBsMs_1wpmU8xo3m65tJm7c_NZ_AFJZ8VenC11Pkj2zp3QguBR9hwzJ8kX_5ZLKb",
    ready:
      "https://discord.com/api/webhooks/1253922456624693278/sxzMHDYDKFKdqJ2V8eA0LQWzCJmFNVGI0KS4tASG9DofQglgYF7ih8Zr9Y61hdO_0NL8",
    error:
      "https://discord.com/api/webhooks/1253923177344663572/rNMw7vlYU3ima-ej3rdLtua2YRBbbd72k36mq5LiE9p3VMX6CEHIfyAITS4PD0fEFGD6",
    cmd: "https://discord.com/api/webhooks/1254325542291902496/iciPBYLOOhOtDZwZVosMUu80yzBUyPMBnl4rvN9eqAWr9OtUSgTFk4pefJRwuIJrdUDS",
    premium:
      "https://discord.com/api/webhooks/1253923280285601884/MkQU2BarXZTIP5XnM4R4P-oKoU8FAT_8g_K-zQjOoyHA_hwkib5Ar5rFxm2tfAmZLW9H",
    data: "https://discord.com/api/webhooks/1255420166070866024/DF0keM0rfLE5wzgWlfX38qObm87M0bU23jiekWixI8OptDBdxfWUPwyLKFU5gEfeLIH4",
  },
};
