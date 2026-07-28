const { PubSub } = require("@google-cloud/pubsub");
const {
  PUBSUB_PULL_MAX_MESSAGE_COUNT,
  PUBSUB_PULL_MAX_EXTENSION_TIMEOUT_SEC,
  PUBSUB_PULL_ACK_DEADLINE_SEC,
} = require("../../config/pubsub");

const maxMessagesCount = Number.parseInt(PUBSUB_PULL_MAX_MESSAGE_COUNT);
const ackDeadlineSeconds = Number.parseInt(PUBSUB_PULL_ACK_DEADLINE_SEC);
const maxExtension = Number.parseInt(PUBSUB_PULL_MAX_EXTENSION_TIMEOUT_SEC);

const pubSub = new PubSub();

module.exports = (subscriptionName, messageHandler, errorHandler) => {
  const subscriberOptions = {
    flowControl: {
      allowExcessMessages: false,
      maxMessages: maxMessagesCount,
      maxExtension,
    },
    ackDeadline: ackDeadlineSeconds,
  };

  const subscription = pubSub.subscription(subscriptionName, subscriberOptions);

  subscription.on("message", messageHandler);
  subscription.on("error", errorHandler);

  return {
    removeSubscription: () => subscription.removeAllListeners(),
  };
};
