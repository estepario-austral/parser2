const envSchema = require("env-schema");

const schema = {
  type: "object",
  properties: {
    CUSTOMER_SEGMENT_RULES_ENABLED: {
      type: "boolean",
      default: "false",
    },
    COMPANY_SALE_RULES_ENABLED: {
      type: "boolean",
      default: "false",
    },
    PROCESS_FULL_SNAPSHOT: {
      type: "boolean",
      default: "false",
    },
    PROCESS_DEACTIVATION_FILES: {
      type: "boolean",
      default: "false",
    },
    ENABLE_TOKEN_GENERATOR: {
      type: "boolean",
      default: "true",
    },
    PROCESS_GLOBAL_CONDITIONS: {
      type: "boolean",
      default: "false",
    },
    VALIDATE_PROMOTION_TEMPLATE: {
      type: "boolean",
      default: "true",
    },
    PROCESS_INFORMATIVE_COUPONS: {
      type: "boolean",
      default: "false",
    },
    ENABLE_RECURRENCE: {
      type: "boolean",
      default: "true",
    },
    PROCESS_DISCOUNT_LISTS: {
      type: "boolean",
      default: "false",
    },
    ENABLE_NOTIFICATION_PROCESSING: {
      type: "boolean",
      default: "false",
    },
    NOTIFICATIONS_TOKEN_GENERATOR: {
      type: "boolean",
      default: "true",
    },
    BYPASS_GCP_PUBLISHING: {
      type: "boolean",
      default: "false",
    },
    ENABLE_ATTRIBUTES_API_RETRIEVAL: {
      type: "boolean",
      default: "false",
    },
    ENABLE_PARENTHESES_LOGIC: {
      type: "boolean",
      default: "false",
    },
    ENABLE_SERIAL_CUPONS: {
      type: "boolean",
      default: "false",
    },
    ENABLE_PLASTIC_CARDS: {
      type: "boolean",
      default: "false",
    },
    CUSTOMER_EVENT_RULES_ENABLED: {
      type: "boolean",
      default: "false",
    },
    ENABLE_BRAND_MAPPING: {
      type: "boolean",
      default: "false",
    },
    BUSINESS_MAPPER_TOKEN_GENERATOR: {
      type: "boolean",
      default: "false",
    },
    RPC_RESYNC_ENABLED: {
      type: "boolean",
      default: "false",
    },
    AGGREGATOR_API_ENABLED: {
      type: "boolean",
      default: "false",
    },
    ENABLE_MULTI_BENEFIT_PROMOTION: {
      type: "boolean",
      default: "true",
    },
    TYPE_MAPPING_PRODUCT: {
      type: "integer",
      default: 3,
    },
  },
};

const config = envSchema({
  schema: schema,
  dotenv: true,
});

module.exports = config;
