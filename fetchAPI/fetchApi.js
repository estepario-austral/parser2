const axios = require("axios").default;
const { log } = require("../utilities/logHandler");
const errorHandlerFactory = require("../utilities/errorHandler");
const { delay } = require("../utilities/delayUtil");
const {
  values: {
    apiRetryAttributes: { apiRetriableStatusCodes, apiRetriableErrorCodes },
  },
} = require("../constants");

const httpCall =
  (method) =>
  async (
    fastify,
    headers,
    url,
    relativeUrl,
    payload,
    token,
    traceHeaders,
    maxRetryCount,
    retryDelay,
    retryCount = 0
  ) => {
    retryCount = retryCount + 1;
    const { httpCallErrorHandler } = errorHandlerFactory(fastify);
    try {
      const response = await axios({
        method: `${method}`,
        data: JSON.stringify(payload),
        headers,
        url,
      });
      const jsonResponse = response.data;
      if (response.status >= 400) {
        throw new Error(JSON.stringify(jsonResponse));
      }
      log(fastify, {
        level: "info",
        message: `Request to ${method} method ${relativeUrl} success`,
        payload,
        response: jsonResponse,
        traceHeaders,
      });
      return jsonResponse;
    } catch (err) {
      const logInfo = {
        level: "error",
        message: `Request to ${method} method ${relativeUrl} failed: ${err.message}`,
        details: err.response ? err.response.data : err.config,
        payload,
        traceHeaders,
      };
      log(fastify, logInfo);

      if (
        (apiRetriableStatusCodes.includes(
          ((err || {}).response || {}).status
        ) ||
          apiRetriableErrorCodes.some((ele) => err.message.includes(ele))) &&
        retryCount <= maxRetryCount
      ) {
        log(fastify, {
          level: "info",
          message: `Request to ${method} method ${relativeUrl} did not succeed: Retry attempt ${retryCount}`,
          payload: null,
        });

        await delay(retryDelay);
        return await httpCall(method)(
          fastify,
          headers,
          url,
          relativeUrl,
          payload,
          token,
          traceHeaders,
          maxRetryCount,
          retryDelay,
          retryCount
        );
      }
      httpCallErrorHandler(logInfo);
    }
  };

module.exports = {
  POST: httpCall("POST"),
  PATCH: httpCall("PATCH"),
  GET: httpCall("GET"),
  PUT: httpCall("PUT"),
};
