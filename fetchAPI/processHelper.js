const { log } = require("../utilities/logHandler");
const {
  isEnabled,
  ENABLE_TOKEN_GENERATOR,
  NOTIFICATIONS_TOKEN_GENERATOR,
  BUSINESS_MAPPER_TOKEN_GENERATOR,
} = require("../utilities/togglesHandler");
const NodeCache = require("node-cache");
const jwtDecode = require("jwt-decode");

const { COUNTRY, DOMAIN } = require("../config/general");
const {
  TOKEN,
  PROMO_DEF_URL,
  MAX_RETRIES,
  RETRY_DELAY,
} = require("../config/promotions");
const {
  BUSINESS_MAPPER_TOKEN,
  BUSSINESS_MAPPER_URL,
} = require("../config/businessMapper");
const {
  NOTIFICATIONS_TOKEN,
  NOTIFICATIONS_BASE_URL,
  NOTIFICATIONS_TENANT,
  NOTIFICATIONS_SITE_ID,
} = require("../config/notifications");
const {
  getClient,
} = require("@digital-retail/fastify-core-token/googleSecretClient");
const memCache = new NodeCache();
const maxRetryCount = MAX_RETRIES || 3,
  retryDelay = RETRY_DELAY || 10000;
const retryCount = 0;

const getHeaders = (token) => ({
  "Content-type": "application/json",
  Accept: "application/json",
  "Accept-Charset": "utf-8",
  Authorization: token.includes("Bearer") ? token : `Bearer ${token}`,
});

const decodeToken = (token) => {
  const buff = Buffer.from(token, "base64");
  const decodedToken = buff.toString("ascii");
  return decodedToken;
};

const getNotificationHeaders = (token, tenant) => ({
  "Content-type": "application/json",
  Accept: "application/json",
  "Accept-Charset": "utf-8",
  Authorization: token.includes("Bearer") ? token : `Bearer ${token}`,
  "x-tenant-id": tenant,
  "x-site-id": NOTIFICATIONS_SITE_ID,
});

const getNotificationToken = async (fastify, traceHeaders) => {
  let accessToken;
  if (isEnabled(NOTIFICATIONS_TOKEN_GENERATOR)) {
    log(fastify, {
      level: "debug",
      message: "Notifications Token Generation is enabled",
      traceHeaders,
    });
    accessToken = await fastify.getAuthToken(DOMAIN, COUNTRY);
  } else {
    log(fastify, {
      level: "debug",
      message: `Notifications Token Generation is disabled. Reading token from TOKEN variable`,
      traceHeaders,
    });
    accessToken = decodeToken(NOTIFICATIONS_TOKEN);
  }
  if (!accessToken) {
    throw new Error("Invalid access token for notification service");
  }
  return accessToken;
};

const callNotificationsEndpoint = async (
  method,
  fastify,
  url,
  body,
  traceHeaders
) => {
  try {
    const relativeUrl = url.replace(NOTIFICATIONS_BASE_URL, "");
    let accessToken = await getNotificationToken(fastify, traceHeaders);
    const headers = getNotificationHeaders(accessToken, NOTIFICATIONS_TENANT);
    log(fastify, {
      level: "debug",
      message: `calling method ${relativeUrl}`,
      accessToken,
      headers,
      body,
      traceHeaders,
    });
    return await method(
      fastify,
      headers,
      url,
      relativeUrl,
      body,
      accessToken,
      traceHeaders,
      maxRetryCount,
      retryDelay,
      retryCount
    );
  } catch (error) {
    fastify.log.error({
      level: "error",
      message: "Error occurred while calling notifications endpoint",
      details: error.message ? error.message : error,
      traceHeaders,
    });
    throw error;
  }
};

const getTokenFromMemCache = (tokenKey) => {
  const accessToken = memCache.get(tokenKey);
  if (accessToken) {
    return accessToken;
  }
  return undefined;
};

const getTokenTTL = (token) => {
  const now = Math.round(Date.now() / 1000);
  const decoded = jwtDecode(token.replace("Bearer ", ""));
  const exp = decoded && decoded.exp ? decoded.exp : now + 60 * 60 * 24;
  return exp - now;
};

const setTokenInMemCache = (tokenKey, tokenValue) => {
  const tokenExpiryInSeconds = getTokenTTL(tokenValue);
  memCache.set(tokenKey, tokenValue, tokenExpiryInSeconds);
};

const setSecretInMemCache = (tokenKey, tokenValue) => {
  setTokenInMemCache(tokenKey, tokenValue);
};

const callToEndpoint = async (method, fastify, url, body, traceHeaders) => {
  try {
    const relativeUrl = url.replace(PROMO_DEF_URL, "");
    const toggleValue = isEnabled(ENABLE_TOKEN_GENERATOR);
    let accessToken = decodeToken(TOKEN);
    if (toggleValue) {
      accessToken = await fastify.getAuthToken(DOMAIN, COUNTRY);
    }
    let headers = getHeaders(accessToken);
    log(fastify, {
      level: "debug",
      message: `calling ${method} method ${relativeUrl}`,
      accessToken,
      body,
      traceHeaders,
    });
    return await method(
      fastify,
      headers,
      url,
      relativeUrl,
      body,
      accessToken,
      traceHeaders,
      maxRetryCount,
      retryDelay,
      retryCount
    );
  } catch (error) {
    fastify.log.error({
      level: "error",
      message: "Error occurred while calling Promotion Definition endpoint",
      details: error.message ? error.message : error,
      traceHeaders,
    });
    throw error;
  }
};

const getBusinessMapperToken = async (fastify, traceHeaders) => {
  let accessToken;
  const toggleValue = isEnabled(BUSINESS_MAPPER_TOKEN_GENERATOR);
  if (toggleValue) {
    log(fastify, {
      level: "debug",
      message: "Business mapper token generation is enabled",
      traceHeaders,
    });
    const tokenKey = `${DOMAIN}_${COUNTRY}_BUSINESS_MAPPER_TOKEN`;
    accessToken = await getTokenFromMemCache(tokenKey);
    if (!accessToken) {
      const client = getClient();
      const secretName = `projects/${process.env.GCLOUD_PROJECT}/secrets/falabella-platform-api-credentials/versions/latest`;
      const [version] = await client.accessSecretVersion({
        name: secretName,
      });
      const payload = version.payload.data.toString();
      accessToken = JSON.parse(payload)[COUNTRY];
      setSecretInMemCache(tokenKey, accessToken);
    }
  } else {
    log(fastify, {
      level: "debug",
      message: `Business mapper token generation is disabled. Reading token from BUSINESS_MAPPER_TOKEN variable`,
      traceHeaders,
    });
    accessToken = decodeToken(BUSINESS_MAPPER_TOKEN);
  }
  if (!accessToken) {
    throw new Error("Invalid access token for business mapper service");
  }
  return accessToken;
};

const callToBusinessMapperEndpoint = async (
  method,
  fastify,
  url,
  body,
  traceHeaders
) => {
  try {
    const relativeUrl = url.replace(BUSSINESS_MAPPER_URL, "");
    let accessToken = await getBusinessMapperToken(fastify, traceHeaders);
    let headers = getHeaders(accessToken);
    log(fastify, {
      level: "debug",
      message: `calling ${method} method ${relativeUrl}`,
      accessToken,
      body,
      traceHeaders,
    });
    return await method(
      fastify,
      headers,
      url,
      relativeUrl,
      body,
      accessToken,
      traceHeaders,
      maxRetryCount,
      retryDelay,
      retryCount
    );
  } catch (error) {
    fastify.log.error({
      level: "error",
      message: "Error occurred while calling business mapper endpoint",
      details: error.message ? error.message : error,
      traceHeaders,
    });
    throw error;
  }
};

module.exports = {
  callToEndpoint,
  callNotificationsEndpoint,
  callToBusinessMapperEndpoint,
};
