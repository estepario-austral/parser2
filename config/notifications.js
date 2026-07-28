const envSchema = require("env-schema");

const schema = {
  type: "object",
  properties: {
    NOTIFICATIONS_TOKEN: {
      type: "string",
    },
    NOTIFICATIONS_BASE_URL: {
      type: "string",
    },
    NOTIFICATIONS_TENANT: {
      type: "string",
    },
    NOTIFICATIONS_SITE_ID: {
      type: "string",
    },
    NOTIFICATIONS_SERVICE_URL: {
      type: "string",
    },
    NOTIFICATIONS_EMAIL: {
      type: "string",
    },
    NOTIFICATIONS_TEMPLATE: {
      type: "string",
    },
    NOTIFICATIONS_ACTION: {
      type: "string",
      default: "transactional_email",
    },
  },
};

const config = envSchema({
  schema: schema,
  dotenv: true,
});

module.exports = config;
