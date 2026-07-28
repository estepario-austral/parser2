const { callToEndpoint } = require("./processHelper");
const { GET } = require("./fetchApi");
const { PROMO_DEF_URL, TENANT } = require("../config/promotions");

const getAttributes = async (fastify) => {
  const limit = 100;
  return await callToEndpoint(
    GET,
    fastify,
    `${PROMO_DEF_URL}/attributes?tenant=${TENANT}&limit=${limit}`,
    null,
    null
  );
};

module.exports = {
  getAttributes,
};
