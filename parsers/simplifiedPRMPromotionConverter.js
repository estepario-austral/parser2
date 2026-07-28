const {
  values: {
    coupons: { PANGUI_VALUE },
    discountLists: { DISCOUNT_LIST_VALUE },
  },
  operations: { ENABLE, DISABLE },
} = require("../constants");
const {
  exceptionMessages: {
    failedToParsePromotion: { invalidOperation },
  },
} = require("../constants/resources.json");
const { format } = require("../utilities/stringUtil");
const simplifiedPromotionsHelpers = require("./helpers/simplifiedPromotionsHelpers");

const simplifiedPRMPromotionConverter = (pangui) => {
  const {
    getPRMPromotions,
    getPRMHPromotions,
    getPromotionHeaders,
    getDetailsOfHeader,
    getConditionsOfDetail,
    getPRMMetaInfo,
    getCouponInfo,
    getDiscountListInfo,
    getDiscountListMappings,
    getPRMRecargaDatos,
  } = simplifiedPromotionsHelpers(pangui);

  const constructSimplifiedPromotion = (prmPromotion) => {
    const result = {
      ...getPRMMetaInfo(),
      promotion: {
        PRMACUM: prmPromotion.PRMACUM,
        PRMCODE: prmPromotion.PRMCODE,
        PRMCODUSR: prmPromotion.PRMCODUSR,
        PRMESTADO: prmPromotion.PRMESTADO,
        PRMFDESDE:
          prmPromotion.PRMFDESDE === "" ? null : prmPromotion.PRMFDESDE,
        PRMFECGEN: prmPromotion.PRMFECGEN,
        PRMFHASTA:
          prmPromotion.PRMFHASTA === "" ? null : prmPromotion.PRMFHASTA,
        PRMNOMB: prmPromotion.PRMNOMB,
        PRMPRIOR: prmPromotion.PRMPRIOR,
        PRMREPITE: prmPromotion.PRMREPITE,
        PRMTIPDUR: prmPromotion.PRMTIPDUR,
        PRMTIPEJEC: prmPromotion.PRMTIPEJEC,
        TPRMCODE: prmPromotion.TPRMCODE,
        rules: [],
        PRM_HORARIO:
          prmPromotion.PRM_HORARIO === "" ? null : getPRMHPromotions(),
      },
    };

    result.promotion.rules = getPromotionHeaders(prmPromotion).map(
      (header) => ({
        header,
      })
    );
    result.promotion.rules.forEach((rule) => {
      rule.details = getDetailsOfHeader(rule.header);
      rule.details.forEach((detail) => {
        detail.conditions = getConditionsOfDetail(detail);
        if (detail.CONDVARIAB === PANGUI_VALUE) {
          detail.couponInfo = getCouponInfo(detail);
        } else if (detail.CONDVARIAB === DISCOUNT_LIST_VALUE) {
          detail.discountListInfo = getDiscountListInfo(detail);
          detail.discountListMappings = getDiscountListMappings().filter(
            (mapping) => mapping.LISCORR === detail.discountListInfo.LISCORR
          );
        }
      });
    });

    return result;
  };

  const prmMetaInfo = getPRMMetaInfo();

  if (prmMetaInfo.operacion === DISABLE) {
    return getPRMRecargaDatos().map((prmPromoCode) => ({
      ...prmMetaInfo,
      promotion: {
        PRMCODE: prmPromoCode,
      },
    }));
  } else if (prmMetaInfo.operacion === ENABLE) {
    return getPRMPromotions().map((prmPromotion) =>
      constructSimplifiedPromotion(prmPromotion)
    );
  } else {
    throw new Error(format(invalidOperation, prmMetaInfo.operacion));
  }
};

module.exports = simplifiedPRMPromotionConverter;
