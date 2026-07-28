const PromotionUpdateFailedException = require("../exceptions/FailedFetchException");
const InvalidPromotionException = require("../exceptions/InvalidPromotionException");
const {
  allSettled,
  mapToSettledFormat,
} = require("../utilities/promiseHandler");
const { callToEndpoint } = require("./processHelper");
const { getRuleForAnyOf } = require("../parsers/helpers/rulesParser");
const { POST, PATCH } = require("./fetchApi");
const {
  values: {
    panguiStatus: { INACTIVE },
    state,
  },
  keys: { CHANNEL_KEY },
  resources: {
    exceptionMessages: {
      invalidPromotion: { invalidTemplate, invalidStructure },
      promotionRejected: { unsupportedPromotionStatusToCreate },
      updateFailed: { archivedPromotionUpdateNotAllowed },
    },
  },
} = require("../constants");
const { format } = require("../utilities/stringUtil");
const { validateTemplate } = require("../utilities/templateValidator");
const { delay } = require("../utilities/delayUtil");
const {
  PROMO_DEF_URL,
  TENANT,
  CHANNEL_SCO_VALUE,
  CHANNEL_MPOS_VALUE,
  CHANNEL_POS_VALUE,
  CHANNEL_SCAN_AND_GO_VALUE,
  LIMIT,
  MAX_RETRIES,
  RETRY_DELAY,
} = require("../config/promotions");

const {
  isEnabled,
  VALIDATE_PROMOTION_TEMPLATE,
  ENABLE_RECURRENCE,
} = require("../utilities/togglesHandler");
const { getPromotionByUserCode } = require("./getPromotion");
const { disablePromotionByPanguiUserCode } = require("./disablePromotion");

const maxRetryCount = MAX_RETRIES || 3,
  retryDelay = RETRY_DELAY || 10000;
let retryCount = 0;

const nonImmutableStates = [
  state.PUBLISHING,
  state.MODIFYING,
  state.DISABLING,
  state.ARCHIVING,
];

const createPromotion = async (fastify, promotion, traceHeaders) => {
  const PROMOTIONS_URL = `${PROMO_DEF_URL}/promotions`;
  return await callToEndpoint(
    POST,
    fastify,
    `${PROMOTIONS_URL}?tenant=${TENANT}`,
    promotion,
    traceHeaders
  );
};

const processNewPromotion = async (fastify, promotion, traceHeaders) => {
  const Error = fastify.customError;
  if (promotion.panguiStatus === INACTIVE) {
    throw new Error({
      message: format(
        unsupportedPromotionStatusToCreate,
        promotion.panguiStatus,
        promotion.panguiUserCode
      ),
      status: 422,
    });
  }
  const fetchPromotionResponse = await createPromotion(
    fastify,
    promotion,
    traceHeaders
  );
  const publishedPromotionResponse = await updatePromotion(
    fastify,
    fetchPromotionResponse,
    fetchPromotionResponse,
    traceHeaders
  );
  fastify.log.info({
    message:
      "New promotion published successfully. PanguiUserCode: " +
      publishedPromotionResponse.panguiUserCode,
    payload: publishedPromotionResponse,
    traceHeaders,
  });
  return publishedPromotionResponse;
};

const setPatchBodyForExistingPromotions = (
  patchConfig,
  parsedPromotion,
  jarvisPromotion
) => {
  delete jarvisPromotion.createdAt;
  delete jarvisPromotion.isGlobalConditions;
  delete jarvisPromotion.updatedBy;
  delete jarvisPromotion.updatedAt;
  delete jarvisPromotion.id;
  delete jarvisPromotion.createdBy;
  delete jarvisPromotion.code;
  delete jarvisPromotion.hasCoupons;
  delete jarvisPromotion.tenant;
  delete jarvisPromotion.isGlobalActions;
  delete jarvisPromotion.campaignName;
  delete jarvisPromotion.promotionType;
  delete jarvisPromotion.promotionTitle;
  delete jarvisPromotion.requesterEmail;
  delete jarvisPromotion.multiBenefitPromotion;

  if (!jarvisPromotion.conditions.exclusions) {
    jarvisPromotion.conditions.exclusions = {};
  }
  if (!jarvisPromotion.conditions.ruleset) {
    jarvisPromotion.conditions.ruleset = {};
  }
  if (!jarvisPromotion.actions.offers) {
    jarvisPromotion.actions.offers = {};
  }
  if (!jarvisPromotion.actions.ruleset) {
    jarvisPromotion.actions.ruleset = {};
  }
  if (!jarvisPromotion.actions.exclusions) {
    jarvisPromotion.actions.exclusions = {};
  }

  return {
    ...jarvisPromotion,
    ...parsedPromotion,
    ...patchConfig,
  };
};

const updatePromotion = async (
  fastify,
  jarvisPromotion,
  parsedPromotion,
  traceHeaders
) => {
  const channel = getRuleForAnyOf(CHANNEL_KEY, [
    CHANNEL_SCO_VALUE,
    CHANNEL_MPOS_VALUE,
    CHANNEL_POS_VALUE,
    CHANNEL_SCAN_AND_GO_VALUE,
  ]);
  const badge = {};

  const PROMOTIONS_URL = `${PROMO_DEF_URL}/promotions/${jarvisPromotion.id}`;
  const patchUrl = `${PROMOTIONS_URL}?tenant=${TENANT}`;
  let patchConfig = {
    state:
      parsedPromotion.panguiStatus === INACTIVE
        ? state.DISABLED
        : jarvisPromotion.state == state.DISABLED
        ? state.DRAFT
        : state.PUBLISHED,
    channel: channel,
    badge,
  };
  if (isEnabled(ENABLE_RECURRENCE) && !parsedPromotion.recurrence) {
    patchConfig.recurrence = [];
  }

  const patchBody =
    jarvisPromotion.panguiCode !== parsedPromotion.panguiCode
      ? {
          ...parsedPromotion,
          ...patchConfig,
        }
      : setPatchBodyForExistingPromotions(
          patchConfig,
          parsedPromotion,
          jarvisPromotion
        );
  return await callToEndpoint(
    PATCH,
    fastify,
    patchUrl,
    patchBody,
    traceHeaders
  );
};

const processExistingPromotion = async (
  fastify,
  jarvisPromotion,
  parsedPromotion,
  traceHeaders
) => {
  const resultingPromotion = await updatePromotion(
    fastify,
    jarvisPromotion,
    parsedPromotion,
    traceHeaders
  );
  fastify.log.info({
    message:
      "Existing promotion published successfully. PanguiUserCode: " +
      resultingPromotion.panguiUserCode,
    payload: resultingPromotion,
    traceHeaders,
  });
  return resultingPromotion;
};

async function getPromotionDetails(
  fastify,
  panguiUserCode,
  traceHeaders,
  maxRetryCount,
  retryDelay,
  retryCount = 0
) {
  retryCount = retryCount + 1;
  const response = await getPromotionByUserCode(
    fastify,
    panguiUserCode,
    traceHeaders
  );

  if (
    response.data.length > 0 &&
    nonImmutableStates.includes(response.data[0].state) &&
    retryCount <= maxRetryCount
  ) {
    await delay(retryDelay);
    return await getPromotionDetails(
      fastify,
      panguiUserCode,
      traceHeaders,
      maxRetryCount,
      retryDelay,
      retryCount
    );
  }
  return response;
}

const processPromotion = async (fastify, promotion, traceHeaders) => {
  const Error = fastify.customError;
  const {
    panguiUserCode,
    panguiCode,
    hasCoupons = null,
    couponId = null,
    couponCode = null,
  } = promotion;

  delete promotion.hasCoupons;
  delete promotion.couponId;
  delete promotion.couponCode;

  try {
    if (
      isEnabled(VALIDATE_PROMOTION_TEMPLATE) &&
      !validateTemplate(promotion)
    ) {
      throw new Error({
        message: format(invalidTemplate, panguiUserCode),
        status: 422,
      });
    }

    let response = await getPromotionDetails(
      fastify,
      panguiUserCode,
      traceHeaders,
      maxRetryCount,
      retryDelay,
      retryCount
    );

    if (response.data.length != 0 && response.data[0].state == state.ARCHIVED) {
      let unableToUpdateErrorMsg = format(
        archivedPromotionUpdateNotAllowed,
        panguiUserCode
      );
      fastify.log.info({
        message: unableToUpdateErrorMsg,
        traceHeaders,
      });
      throw new Error({
        message: unableToUpdateErrorMsg,
        status: 422,
      });
    }
    let processedPromotion = {};
    if (response.data.length > 0) {
      if (response.data[0].state == state.DISABLED) {
        processedPromotion = await processExistingPromotion(
          fastify,
          response.data[0],
          promotion,
          traceHeaders
        );
        response = {
          data: [processedPromotion],
        };
      }
      processedPromotion = await processExistingPromotion(
        fastify,
        response.data[0],
        promotion,
        traceHeaders
      );
    } else {
      processedPromotion = await processNewPromotion(
        fastify,
        promotion,
        traceHeaders
      );
    }
    const promotionId = processedPromotion.id;
    if (processedPromotion.id && hasCoupons && couponId && couponCode) {
      const requestData = [
        {
          couponId,
          promotionId,
          couponCode,
        },
      ];

      await getPromotionDetails(
        fastify,
        panguiUserCode,
        traceHeaders,
        maxRetryCount,
        retryDelay,
        retryCount
      );

      await associateCoupon(fastify, requestData, traceHeaders);
    }
    return new Promise((resolve) => resolve(processedPromotion));
  } catch ({ message, status, errors }) {
    await disablePromotionByPanguiUserCode(
      fastify,
      panguiUserCode,
      traceHeaders
    );
    if (message.includes(invalidStructure)) {
      throw new InvalidPromotionException(message, panguiCode, status, errors);
    } else {
      throw new PromotionUpdateFailedException(
        message,
        panguiCode,
        status,
        errors
      );
    }
  }
};

const splicePromotionsByLimit = async (promotions, fileName) => {
  let splicedPromotions = [];
  const promotionToSplice = await JSON.parse(JSON.stringify(promotions));
  while (promotionToSplice.length) {
    splicedPromotions = [
      ...splicedPromotions,
      promotionToSplice
        .splice(0, LIMIT)
        .map((promotion) => ({ panguiSnapshotFile: fileName, ...promotion })),
    ];
  }
  return splicedPromotions;
};

const processPromotions = async (
  fastify,
  promotions,
  traceHeaders,
  fileName
) => {
  let responses = [];
  if (promotions && promotions.length > 0) {
    const splicedPromotions = await splicePromotionsByLimit(
      promotions,
      fileName
    );

    responses = await splicedPromotions.reduce(
      async (initialSplice, splice) => {
        const processedSplicedPromotions = await allSettled(
          splice.map((promotion) =>
            processPromotion(fastify, promotion, traceHeaders)
          )
        );

        const result = await initialSplice;
        return [...result, ...processedSplicedPromotions];
      },
      []
    );
  }
  return await mapToSettledFormat(
    responses.filter((response) => response != null)
  );
};

const associateCoupon = async (fastify, requestData, traceHeaders) => {
  const PROMOTIONS_URL = `${PROMO_DEF_URL}/promo-coupon-mappings/bulk`;
  const patchUrl = `${PROMOTIONS_URL}?tenant=${TENANT}`;
  traceHeaders.payload = requestData;
  traceHeaders.url = patchUrl;
  fastify.log.info({
    message: `Associating coupon ${requestData[0].couponId} with promotion ${requestData[0].promotionId}`,
    traceHeaders,
  });
  return await callToEndpoint(
    POST,
    fastify,
    patchUrl,
    requestData,
    traceHeaders
  );
};

module.exports = {
  processPromotions,
};
