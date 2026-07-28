const envSchema = require("env-schema");

const schema = {
  type: "object",
  required: ["BUSSINESS_MAPPER_URL"],
  properties: {
    BUSSINESS_MAPPER_URL: {
      type: "string",
    },
    BUSINESS_MAPPER_TOKEN: {
      type: "string",
    },
  },
};

const config = envSchema({
  schema: schema,
  dotenv: true,
});

module.exports = config;
