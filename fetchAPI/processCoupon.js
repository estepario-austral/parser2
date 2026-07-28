const {
  allSettled,
  mapToSettledFormat,
} = require("../utilities/promiseHandler");
const { callToEndpoint } = require("./processHelper");
const { POST, GET, PATCH } = require("./fetchApi");
const {
  offers: { COUPON_DISCOUNT_OFFER_VALUE },
} = require("../constants");
const { PROMO_DEF_URL, TENANT, LIMIT } = require("../config/promotions");

const PANGUI_COUPON_CODE_PREFIX = "PANGUI@";
const INFORMATIVE_TYPE = "INFORMATIVE";
const SEPARATOR = ":::";

const getCouponByPanguiCouponCode = async (
  fastify,
  { value },
  traceHeaders
) => {
  const panguiCode = value.singleValue
    .split(SEPARATOR)[0]
    .replace(PANGUI_COUPON_CODE_PREFIX, "");

  const COUPONS_URL = `${PROMO_DEF_URL}/coupons`;
  return await callToEndpoint(
    GET,
    fastify,
    `${COUPONS_URL}?tenant=${TENANT}&panguiCode=${panguiCode}&type=${INFORMATIVE_TYPE}`,
    null,
    traceHeaders
  );
};

const getCouponByCode = async (fastify, couponCode, traceHeaders) => {
  const COUPONS_URL = `${PROMO_DEF_URL}/coupons`;
  return await callToEndpoint(
    GET,
    fastify,
    `${COUPONS_URL}?tenant=${TENANT}&code=${couponCode}&type=${INFORMATIVE_TYPE}`,
    null,
    traceHeaders
  );
};

const createCoupon = async (fastify, { value }, traceHeaders) => {
  const splittedValue = value.singleValue.split(SEPARATOR);
  const code = splittedValue[0];
  const text = splittedValue[1];
  const COUPONS_URL = `${PROMO_DEF_URL}/coupons`;
  const coupon = {
    code: code,
    panguiCode: code.split("@")[1],
    message: text,
    redemptionLimit: 0,
    type: INFORMATIVE_TYPE,
  };
  return await callToEndpoint(
    POST,
    fastify,
    `${COUPONS_URL}?tenant=${TENANT}`,
    coupon,
    traceHeaders
  );
};

const updateCoupon = async (fastify, { value }, id, traceHeaders) => {
  const splittedValue = value.singleValue.split(SEPARATOR);
  const text = splittedValue[1];
  const COUPONS_URL = `${PROMO_DEF_URL}/coupons/${id}`;

  const coupon = {
    message: text,
  };

  return await callToEndpoint(
    PATCH,
    fastify,
    `${COUPONS_URL}?tenant=${TENANT}`,
    coupon,
    traceHeaders
  );
};

const createFutureCoupon = async (fastify, couponObj, traceHeaders) => {
  const coupon = {
    code: couponObj.couponCode,
    panguiCode: couponObj.couponCode,
    message: couponObj.couponMessage,
    redemptionLimit: 0,
    type: INFORMATIVE_TYPE,
    startDate: couponObj.startDate,
    endDate: couponObj.endDate,
  };
  const COUPONS_URL = `${PROMO_DEF_URL}/coupons`;
  return await callToEndpoint(
    POST,
    fastify,
    `${COUPONS_URL}?tenant=${TENANT}`,
    coupon,
    traceHeaders
  );
};

const updateFutureCoupon = async (fastify, couponObj, id, traceHeaders) => {
  const coupon = {
    message: couponObj.couponMessage,
    redemptionLimit: 0,
    startDate: couponObj.startDate,
    endDate: couponObj.endDate,
  };
  const COUPONS_URL = `${PROMO_DEF_URL}/coupons/${id}`;

  return await callToEndpoint(
    PATCH,
    fastify,
    `${COUPONS_URL}?tenant=${TENANT}`,
    coupon,
    traceHeaders
  );
};

const processCoupon = async (fastify, promotion, traceHeaders) => {
  const {
    actions: {
      offers: { rules },
    },
  } = promotion;
  const couponOffer = rules.find(
    ({ value }) => value.singleValue === COUPON_DISCOUNT_OFFER_VALUE
  );
  if (!couponOffer) return await promotion;
  const couponCodeRule = rules.find(({ value }) =>
    value.singleValue.includes(PANGUI_COUPON_CODE_PREFIX)
  );
  const { data: coupon } = await getCouponByPanguiCouponCode(
    fastify,
    couponCodeRule,
    traceHeaders
  );

  if (coupon.length > 0) {
    const id = coupon[0].id;
    await updateCoupon(fastify, couponCodeRule, id, traceHeaders);
  } else {
    await createCoupon(fastify, couponCodeRule, traceHeaders);
  }
  promotion.actions.offers.rules.map((rule) =>
    rule.value &&
    rule.value.singleValue &&
    rule.value.singleValue.includes(PANGUI_COUPON_CODE_PREFIX)
      ? (rule.value.singleValue = rule.value.singleValue.split(SEPARATOR)[0])
      : rule
  );
  return await promotion;
};

const processFutureCoupon = async (fastify, promotion, traceHeaders) => {
  const { panguiUserCode: couponCode } = promotion;
  const couponObj = {
    couponCode,
    couponMessage: promotion.name,
    endDate: promotion.endDate,
    startDate: promotion.startDate,
  };

  const { data: coupon } = await getCouponByCode(
    fastify,
    couponCode,
    traceHeaders
  );
  if (coupon.length > 0) {
    const id = coupon[0].id;
    const couponResponse = await updateFutureCoupon(
      fastify,
      couponObj,
      id,
      traceHeaders
    );
    promotion.couponId = couponResponse.id;
    promotion.couponCode = couponCode;
  } else {
    const couponResponse = await createFutureCoupon(
      fastify,
      couponObj,
      traceHeaders
    );
    promotion.couponId = couponResponse.id;
    promotion.couponCode = couponCode;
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

const processCoupons = async (fastify, promotions, traceHeaders) => {
  let responses = [];
  if (promotions && promotions.length > 0) {
    const splicedPromotions = await splicePromotionsByLimit(promotions);
    responses = await splicedPromotions.reduce(
      async (initialSplice, splice) => {
        const processedSplicedPromotions = await allSettled(
          splice.map((promotion) =>
            promotion.hasCoupons
              ? processFutureCoupon(fastify, promotion, traceHeaders)
              : processCoupon(fastify, promotion, traceHeaders)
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
  processCoupons,
};
