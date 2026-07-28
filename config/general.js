const envSchema = require("env-schema");

const schema = {
  type: "object",
  required: ["TENANT"],
  properties: {
    COUNTRY: {
      type: "string",
    },
    DOMAIN: {
      type: "string",
    },
    PANGUI_TIMEZONE: {
      type: "string",
      default: "America/Santiago",
    },
    ENVIRONMENT: {
      type: "string",
      default: "dev",
    },
  },
};

const config = envSchema({
  schema: schema,
  dotenv: true,
});

module.exports = config;
