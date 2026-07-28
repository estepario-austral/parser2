const envSchema = require("env-schema");

const schema = {
  type: "object",
  properties: {
    PANGUI_PROMOTION_BUCKET_NAME: {
      type: "string",
    },
  },
};

const config = envSchema({
  schema: schema,
  dotenv: true,
});

module.exports = config;
