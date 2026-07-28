const { callToBusinessMapperEndpoint } = require("./processHelper");
const { GET } = require("./fetchApi");
const { LIMIT } = require("../config/promotions");
const { BUSSINESS_MAPPER_URL } = require("../config/businessMapper");
const { getUUID } = require("../utilities/attributesHandler");
const { CATALOG_BRAND_ID } = require("../constants/keys");
const {
  allSettled,
  mapToSettledFormat,
} = require("../utilities/promiseHandler");
const {
  isEnabled,
  ENABLE_BRAND_MAPPING,
} = require("../utilities/togglesHandler");
const { publishDiEvent } = require("../pubsub/helpers/pushMessageToTopic");
const { PUBSUB_TOPIC_DI_EVENT } = require("../config/pubsub");
const promotionEvents = require("../constants/events.json");
const {
  promotionDiEvents: { promotionProcessFailed },
} = promotionEvents;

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

const brandIdMapper = (fastify, traceHeaders) => {
  const brandIdKey = getUUID(CATALOG_BRAND_ID);

  const getPlatformBrandIdBySellerBrandId = async (sellerBrandId) => {
    const apiResponse = await callToBusinessMapperEndpoint(
      GET,
      fastify,
      `${BUSSINESS_MAPPER_URL}/brands/${encodeURIComponent(
        sellerBrandId
      )}?operatorCode=FACL&sellerChannel=FALABELLA`,
      {},
      traceHeaders
    );

    if (!apiResponse.platformBrandId) {
      traceHeaders.brandIdMappingMissing.push(sellerBrandId);
      fastify.log.info({
        message: `Brand mapping not found for ${sellerBrandId}`,
        traceHeaders,
      });
      return {
        isBrandMappingFound: false,
        brandId: sellerBrandId,
      };
    }

    return {
      isBrandMappingFound: true,
      brandId: apiResponse.platformBrandId,
    };
  };

  const isCatalogBrandIdRule = (rule) => rule.key === brandIdKey;

  const replaceBrandId = async (element) => {
    if (!element.rules) return;

    for (const rule of element.rules) {
      if (isCatalogBrandIdRule(rule)) {
        if (rule.value.singleValue) {
          const { brandId } = await getPlatformBrandIdBySellerBrandId(
            rule.value.singleValue
          );
          rule.value.singleValue = brandId;
        } else if (rule.value.multiValue) {
          let [mappedValues, unMappedValues] = [[], []];
          for (let i = 0; i < rule.value.multiValue.length; i++) {
            const { brandId, isBrandMappingFound } =
              await getPlatformBrandIdBySellerBrandId(rule.value.multiValue[i]);
            isBrandMappingFound
              ? mappedValues.push(brandId)
              : unMappedValues.push(brandId);
          }
          if (mappedValues.length === 0) mappedValues = [...unMappedValues];
          rule.value.multiValue = Array.from(new Set(mappedValues));
        }
      }

      if (rule.rules) {
        await replaceBrandId(rule);
      }
    }
  };

  return { replaceBrandId };
};

const initBrandMapper = async (fastify, promotion, traceHeaders) => {
  if (!isEnabled(ENABLE_BRAND_MAPPING)) return promotion;
  const { replaceBrandId } = brandIdMapper(fastify, traceHeaders);

  await Promise.all([
    replaceBrandId(promotion.actions.ruleset),
    replaceBrandId(promotion.actions.exclusions),
    replaceBrandId(promotion.conditions.ruleset),
    replaceBrandId(promotion.conditions.exclusions),
  ]);

  return promotion;
};

const replaceSellerBrandIdWithPlatformBrandId = async (
  fastify,
  promotions,
  traceHeaders
) => {
  let responses = [];

  traceHeaders = {
    ...traceHeaders,
    brandIdMappingMissing: [],
  };

  if (promotions && promotions.length > 0) {
    const splicedPromotions = await splicePromotionsByLimit(promotions);

    responses = await splicedPromotions.reduce(
      async (initialSplice, splice) => {
        const processedSplicedPromotions = await allSettled(
          await splice.map(
            async (promotion) =>
              await initBrandMapper(fastify, promotion, traceHeaders)
          )
        );

        const result = await initialSplice;
        return [...result, ...processedSplicedPromotions];
      },
      []
    );
  }

  if (traceHeaders.brandIdMappingMissing.length !== 0) {
    publishDiEvent(fastify, PUBSUB_TOPIC_DI_EVENT, promotionProcessFailed, {
      ...traceHeaders,
      error: `Brand mapping not found for ${traceHeaders.brandIdMappingMissing.join(
        ", "
      )}`,
    });
  }

  delete traceHeaders.brandIdMappingMissing;

  return await mapToSettledFormat(
    responses.filter((response) => response != null)
  );
};

module.exports = { replaceSellerBrandIdWithPlatformBrandId };
