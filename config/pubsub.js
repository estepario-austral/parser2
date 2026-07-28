const envSchema = require("env-schema");

const schema = {
  type: "object",
  properties: {
    PUBSUB_SUBSCRIPTION_PANGUI_PROMOTION: {
      type: "string",
      default: "promodef-parser-pangui-promotion-subscription",
    },
    PUBSUB_PUBLISH_FULL_SNAPSHOT_PANGUI_PROMOTION: {
      type: "string",
      default: "promodef-pos-di-multi-promo",
    },
    PUBSUB_SUBSCRIPTION_FULL_SNAPSHOT_PANGUI_PROMOTION: {
      type: "string",
      default: "promodef-pos-di-multi-promo-promodef",
    },
    PUBSUB_PULL_ACK_DEADLINE_SEC: {
      type: "string",
      default: 600,
    },
    PUBSUB_PULL_MAX_MESSAGE_COUNT: {
      type: "string",
      default: 5,
    },
    PUBSUB_PULL_MAX_EXTENSION_TIMEOUT_SEC: {
      type: "string",
      default: 1800,
    },
    DI_EVENTS_ENABLED: {
      type: "string",
      default: "false",
    },
    PUBSUB_TOPIC_DI_EVENT: {
      type: "string",
      default: "projects/sodimac-pos-dev/topics/store-promotion-events",
    },
  },
};

const config = envSchema({
  schema: schema,
  dotenv: true,
});

module.exports = config;
