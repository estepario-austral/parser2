const { callToEndpoint } = require("./processHelper");
const { GET } = require("./fetchApi");
const { PROMO_DEF_URL, TENANT } = require("../config/promotions");

const getPromotionByPanguiCode = async (fastify, panguiCode, traceHeaders) => {
  const PROMOTIONS_URL = `${PROMO_DEF_URL}/promotions`;

  return await callToEndpoint(
    GET,
    fastify,
    `${PROMOTIONS_URL}?tenant=${TENANT}&panguiCode=${panguiCode}`,
    null,
    traceHeaders
  );
};

const getPromotionByUserCode = async (
  fastify,
  panguiUserCode,
  traceHeaders
) => {
  const PROMOTIONS_URL = `${PROMO_DEF_URL}/promotions`;

  return await callToEndpoint(
    GET,
    fastify,
    `${PROMOTIONS_URL}?tenant=${TENANT}&panguiUserCode=${panguiUserCode}&sellerId=FALABELLA_CHILE`,
    null,
    traceHeaders
  );
};

module.exports = { getPromotionByPanguiCode, getPromotionByUserCode };
