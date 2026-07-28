const { PubSub } = require("@google-cloud/pubsub");
const errorHandlerFactory = require("../../utilities/errorHandler");
const { createMetadata } = require("../../utilities/createMetadata");
const { DI_EVENTS_ENABLED } = require("../../config/pubsub");

const pubSubClient = new PubSub();

async function publishPromotionEvent(
  fastify,
  logTrace,
  topicName,
  data,
  fileName
) {
  const { pubsubErrorHandler } = errorHandlerFactory(fastify);
  const metaData = createMetadata();
  const event = {
    ...metaData,
    entityFileName: fileName,
    traceHeaders: logTrace,
    data,
  };

  const { name, panguiCode, panguiUserCode } = data[0];

  try {
    const dataBuffer = Buffer.from(JSON.stringify(event));
    await pubSubClient.topic(topicName).publish(dataBuffer);
    return true;
  } catch (error) {
    fastify.log.error({
      level: "error",
      traceHeaders: logTrace,
      data: { name, panguiCode, panguiUserCode },
      eventMetaInfo: { topicName },
      error: error.message,
      message: "Pubsub event publishing failed",
    });
    pubsubErrorHandler("Pubsub event publishing failed");
  }
}

async function publishDiEvent(fastify, topicName, eventType, logTrace) {
  if (DI_EVENTS_ENABLED != "true") return;
  try {
    const dataBuffer = Buffer.from(JSON.stringify({ eventType, ...logTrace }));
    await pubSubClient.topic(topicName).publish(dataBuffer);
    fastify.log.info({
      message: "Publising DI event successfull",
      logTrace,
      topicName,
      eventType,
    });
    return true;
  } catch (error) {
    fastify.log.error({
      level: "error",
      traceHeaders: logTrace,
      eventMetaInfo: { topicName, eventType },
      error: error.message,
      message: "Publising DI event failed",
    });
  }
}

module.exports = { publishDiEvent, publishPromotionEvent };
