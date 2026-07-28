const {
  allSettled,
  mapToSettledFormat,
} = require("../utilities/promiseHandler");
const { callToEndpoint } = require("./processHelper");
const { GET, POST, PUT } = require("./fetchApi");
const DISCOUNT_LIST_PREFIX = "DISCOUNT_LIST@";

const { PROMO_DEF_URL, TENANT, LIMIT } = require("../config/promotions");

const getDiscountListByPanguiCode = async (
  fastify,
  panguiCode,
  traceHeaders
) => {
  const DISCOUNT_LIST_URL = `${PROMO_DEF_URL}/discount-lists`;
  return await callToEndpoint(
    GET,
    fastify,
    `${DISCOUNT_LIST_URL}?tenant=${TENANT}&panguiCode=${panguiCode}`,
    null,
    traceHeaders
  );
};

const createDiscountListOfferingMappings = async (
  fastify,
  promotion,
  discountListId,
  traceHeaders
) => {
  const OFFERING_MAPPING_URL = `${PROMO_DEF_URL}/discount-list-offering-mappings/bulk`;
  const payload = promotion.discountList.mappings;
  return await callToEndpoint(
    POST,
    fastify,
    `${OFFERING_MAPPING_URL}?tenant=${TENANT}&discountListId=${discountListId}`,
    payload,
    traceHeaders
  );
};

const createDiscountList = async (fastify, promotion, traceHeaders) => {
  const DISCOUNT_LIST_URL = `${PROMO_DEF_URL}/discount-lists`;
  const discountList = {
    panguiCode: promotion.discountList.panguiCode,
    name: promotion.discountList.panguiCode,
    discountType: promotion.discountList.discountType,
  };
  const response = await callToEndpoint(
    POST,
    fastify,
    `${DISCOUNT_LIST_URL}?tenant=${TENANT}`,
    discountList,
    traceHeaders
  );
  const discountListId = response.id;
  response.discountListMappings = await createDiscountListOfferingMappings(
    fastify,
    promotion,
    discountListId,
    traceHeaders
  );
  return response;
};

const updateDiscountListByPanguiCode = async (
  fastify,
  id,
  promotion,
  traceHeaders
) => {
  const DISCOUNT_LIST_URL = `${PROMO_DEF_URL}/discount-lists/${id}`;
  const discountList = {
    name: promotion.discountList.panguiCode,
    discountType: promotion.discountList.discountType,
    mappings: promotion.discountList.mappings,
  };
  const response = await callToEndpoint(
    PUT,
    fastify,
    `${DISCOUNT_LIST_URL}?tenant=${TENANT}`,
    discountList,
    traceHeaders
  );
  return response;
};

const processDiscountList = async (fastify, promotion, traceHeaders) => {
  if (promotion.discountList && promotion.discountList.panguiCode) {
    const { data: discountList } = await getDiscountListByPanguiCode(
      fastify,
      promotion.discountList.panguiCode,
      traceHeaders
    );
    let discountListId;
    if (discountList.length > 0) {
      fastify.log.info({
        message: `Received discount list Id ${discountList[0].id} for panguiCode ${promotion.discountList.panguiCode}`,
        traceHeaders,
      });
      const discountListResponse = await updateDiscountListByPanguiCode(
        fastify,
        discountList[0].id,
        promotion,
        traceHeaders
      );
      discountListId = discountListResponse.id;
      fastify.log.info({
        message: `Discount list successfully updated ${discountListId}`,
        traceHeaders,
      });
    } else {
      fastify.log.info({
        message: `Discount list not found for panguiCode  ${promotion.discountList.panguiCode}. Creating new Discount List`,
        traceHeaders,
      });
      const discountListResponse = await createDiscountList(
        fastify,
        promotion,
        traceHeaders
      );
      discountListId = discountListResponse.id;
      fastify.log.info({
        message: `Discount list successfully created ${discountListId}`,
        traceHeaders,
      });
    }
    promotion.actions.offers.rules.map((rule) =>
      rule.value &&
      rule.value.singleValue &&
      rule.value.singleValue.includes(DISCOUNT_LIST_PREFIX)
        ? (rule.value.singleValue = discountListId)
        : rule
    );
  }
  if (promotion.discountList) {
    delete promotion.discountList;
  }
  return await promotion;
};

const splicePromotionsByLimit = async (promotions) => {
  let splicedPromotions = [];
  const promotionToSplice = await JSON.parse(JSON.stringify(promotions));
  while (promotionToSplice.length) {
    splicedPromotions = [
      ...splicedPromotions,
      promotionToSplice.splice(0, LIMIT),
    ];
  }
  return splicedPromotions;
};

const processDiscountLists = async (fastify, promotions, traceHeaders) => {
  let responses = [];
  if (promotions && promotions.length > 0) {
    const splicedPromotions = await splicePromotionsByLimit(promotions);
    responses = await splicedPromotions.reduce(
      async (initialSplice, splice) => {
        const processedSplicedPromotions = await allSettled(
          splice.map((promotion) =>
            processDiscountList(fastify, promotion, traceHeaders)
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

module.exports = {
  processDiscountLists,
};
