const envSchema = require("env-schema");

const schema = {
  type: "object",
  required: ["PROMO_DEF_URL", "TENANT"],
  properties: {
    PROMO_DEF_URL: {
      type: "string",
    },
    TOKEN: {
      type: "string",
    },
    TENANT: {
      type: "string",
    },
    LIMIT: {
      type: "number",
      default: 1,
    },
    SELLER_VALUE: {
      type: "string",
      default: "All",
    },
    CHANNEL_ID: {
      type: "string",
    },
    CHANNEL_SCO_VALUE: {
      type: "string",
      default: "SCO",
    },
    CHANNEL_MPOS_VALUE: {
      type: "string",
      default: "MPOS",
    },
    CHANNEL_POS_VALUE: {
      type: "string",
      default: "POS",
    },
    CHANNEL_SCAN_AND_GO_VALUE: {
      type: "string",
      default: "SCAN_AND_GO",
    },
    ATTRIBUTES_CACHE_TTL: {
      type: "number",
      default: 3600,
    },
    MAX_RETRIES: {
      type: "number",
      default: 3,
    },
    RETRY_DELAY: {
      type: "number",
      default: 10000,
    },
    SKU_PRODUCT_IMPACT_RANGE: {
      type: "string",
      default: "10-30-5-10",
    },
  },
};

const config = envSchema({
  schema: schema,
  dotenv: true,
});

module.exports = config;
