const PromotionUpdateFailedException = require("../exceptions/FailedFetchException");
const {
  allSettled,
  mapToSettledFormat,
} = require("../utilities/promiseHandler");
const { callToEndpoint } = require("./processHelper");
const { PATCH } = require("./fetchApi");
const {
  values: { state },
} = require("../constants");
const { PROMO_DEF_URL, TENANT } = require("../config/promotions");
const {
  getPromotionByUserCode,
  getPromotionByPanguiCode,
} = require("./getPromotion");

const disablePromotion = async (fastify, response, traceHeaders) => {
  if (response.data.length == 0) {
    fastify.log.info({
      message: "Promotion not found. Nothing to disable. Skipping update.",
      traceHeaders,
    });
  } else if (response.data[0].state !== state.PUBLISHED) {
    fastify.log.info({
      message: `Promotion is not published (state: ${response.data[0].state}). Skipping update. PanguiUserCode: ${response.data[0].panguiUserCode}`,
      traceHeaders,
    });
  } else {
    const PROMOTIONS_URL = `${PROMO_DEF_URL}/promotions/${response.data[0].id}`;
    const patchUrl = `${PROMOTIONS_URL}?tenant=${TENANT}`;

    const disabledPromotion = await callToEndpoint(
      PATCH,
      fastify,
      patchUrl,
      {
        state: state.DISABLED,
      },
      traceHeaders
    );
    fastify.log.info({
      message:
        "Existing promotion disabled successfully. PanguiUserCode: " +
        disabledPromotion.panguiUserCode,
      payload: disabledPromotion,
      traceHeaders,
    });

    return disabledPromotion;
  }
};

const disablePromotionByPanguiUserCode = async (
  fastify,
  panguiUserCode,
  traceHeaders
) => {
  try {
    const response = await getPromotionByUserCode(
      fastify,
      panguiUserCode,
      traceHeaders
    );

    return await disablePromotion(fastify, response, traceHeaders);
  } catch ({ message, status, errors }) {
    fastify.log.info({
      message: "Disabling promotion failed. PanguiUserCode: " + panguiUserCode,
      traceHeaders,
      errorMessage: message,
    });
  }
};

const disablePromotionByPanguiCode = async (
  fastify,
  panguiCode,
  traceHeaders
) => {
  try {
    const response = await getPromotionByPanguiCode(
      fastify,
      panguiCode,
      traceHeaders
    );
    return await disablePromotion(fastify, response, traceHeaders);
  } catch ({ message, status, errors }) {
    throw new PromotionUpdateFailedException(
      message,
      panguiCode,
      status,
      errors
    );
  }
};

const disablePromotions = async (fastify, promotions, traceHeaders) => {
  let responses = [];
  if (promotions && promotions.length > 0) {
    responses = await allSettled(
      promotions.map(({ promotion }) =>
        disablePromotionByPanguiCode(fastify, promotion.PRMCODE, traceHeaders)
      )
    );
  }
  return await mapToSettledFormat(
    responses.filter((response) => response != null)
  );
};

module.exports = { disablePromotions, disablePromotionByPanguiUserCode };
