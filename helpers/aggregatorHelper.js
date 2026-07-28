const axios = require("axios");
const { v4 } = require("uuid");
const { GoogleAuth } = require("google-auth-library");
const { PubSub } = require("@google-cloud/pubsub");
const crypto = require("crypto");
const { getCountryCommerceCode } = require("../utilities/parseAttributes");
const { ENVIRONMENT: parserEnv } = require("../config/general");
const urlConfig = require("../constants/rpcUrls.json");
const {
  isEnabled,
  AGGREGATOR_API_ENABLED,
} = require("../utilities/togglesHandler");

const ENVIRONMENT = ["sodimac", "falabella"].includes(parserEnv)
  ? "PROD"
  : "UAT";

const generateTraceId = (hexDigit) => {
  const randomBytes = crypto.randomBytes(hexDigit);
  const traceId = randomBytes.toString("hex");
  return traceId.toLowerCase();
};

const getOIDCAuthToken = async (logger, audience) => {
  const auth = new GoogleAuth();
  const client = await auth.getIdTokenClient(audience);
  const tokenResponse = await client.getRequestHeaders();
  const token = tokenResponse.Authorization.split("Bearer ")[1];
  return token;
};

const publishRPCEvent = async (logger, message) => {
  const pubsubClient = new PubSub();
  const topicName = urlConfig[ENVIRONMENT].productInjectionTopic;
  const eventPublisher = pubsubClient.topic(topicName);
  const messageObject = {
    data: Buffer.from(JSON.stringify(message.data)),
    attributes: message.attributes,
  };

  try {
    const messageId = await eventPublisher.publishMessage(messageObject);
    logger.info({
      message: `Message succesfully published to a topic ${topicName}, with messageId ${messageId} and traceId: ${message.attributes.traceId}`,
    });
    return messageId;
  } catch (err) {
    logger.error({
      attributes: message.attributes,
      data: message.data,
      topic: topicName,
      error: `${err.message}`,
      message: `Failed To Publish to a topic ${topicName}`,
    });
    return null;
  }
};

const callAggregator = async (logger, message) => {
  const aggregatorHost = urlConfig[ENVIRONMENT].aggregatorHost;
  const aggregatorRequestBody = {
    data: Buffer.from(JSON.stringify(message.data)),
    attributes: message.attributes,
  };
  const audience = urlConfig[ENVIRONMENT].audience;
  try {
    const accessToken = await getOIDCAuthToken(logger, audience);
    const authorization = `Bearer ${accessToken}`;

    const response = await axios.post(aggregatorHost, aggregatorRequestBody, {
      headers: {
        Authorization: authorization,
      },
    });
    logger.info({
      responseData: response && response.data,
      message: `RPC API call got success`,
    });
    return true;
  } catch (err) {
    logger.error({
      attributes: message.attributes,
      data: message.data,
      error: `${err.message}`,
      message: `RPC API call got failed`,
    });
    return false;
  }
};

const processAggregatorEvent = async (
  logger,
  traceHeaders,
  rpcResponse,
  shortSellerName
) => {
  const { commerce, countryCode } = getCountryCommerceCode(shortSellerName);
  const { sku } = rpcResponse;
  const event = {
    attributes: {
      businessCapacity: "",
      capability: "RTPR",
      channel: "RETAIL",
      commerce,
      country: countryCode,
      datetime: new Date().toISOString(),
      domain: "MRCH",
      entityId: sku,
      entityType: "product",
      eventId: v4(),
      eventType: "productUpdated",
      mimeType: "application/json",
      parentReferenceId: v4(),
      systemName: commerce,
      timestamp: Math.floor(new Date().getTime() / 1000).toString(),
      traceId: generateTraceId(16),
      version: "4.1",
      spanId: generateTraceId(16),
      parentSpanId: generateTraceId(16),
      tenantId: "1",
      bundle: "{ isBundle: true, quantityComplements: 2 }",
    },
    data: rpcResponse,
  };
  const response = isEnabled(AGGREGATOR_API_ENABLED)
    ? await callAggregator(logger, event)
    : await publishRPCEvent(logger, event);
  return response;
};

module.exports = {
  processAggregatorEvent,
  publishRPCEvent,
  callAggregator,
};
