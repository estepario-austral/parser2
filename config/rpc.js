const envSchema = require("env-schema");

const schema = {
  type: "object",
  properties: {
    RPC_SKU_API_CLIENT_ID: {
      type: "string",
      default: "dummy",
    },
    RPC_SKU_API_CLIENT_SECRET: {
      type: "string",
      default: "dummy",
    },
  },
};

const config = envSchema({
  schema: schema,
  dotenv: true,
});

module.exports = config;
