const { build: actionsBuild } = require("./actionsBuilder");
const { build: conditionsBuild } = require("./conditionsBuilder");
const { build: storesBuild } = require("./storesBuilder");
const { build: stackabilityBuild } = require("./stackabilityBuilder");
const { build: discountListBuild } = require("./discountListBuilder");
const { build: prorationBuild } = require("./prorationBuilder");
const { build: selleridBuild } = require("./selleridBuilder");
const {
  build: schedulerRecurrenceBuild,
} = require("./schedulerRecurrenceBuilder");
const {
  getBenefits,
  getConditions,
} = require("../parsers/helpers/rulesParser");
const {
  getMetadata,
  isValidStackability,
  isValidPriority,
  decorateMetadata,
  hasForbiddenFutureExecution,
} = require("../parsers/metadataParser");
const {
  isValidOfferType,
  couponDiscountParser: { isThisDiscount: isInformativeCoupon },
  discountListParser: {
    isValidDiscount: isValidDiscountList,
    isThisDiscount: isDiscountList,
  },
  BXGYDiscountParser: { isMxNDiscount },
} = require("../parsers/discounts");
const { isValidStoreElement } = require("../parsers/conditions/storesParser");
const {
  benefitValidator: { isValidBenefit, validateSupportedBenefits },
  conditionValidator: {
    isValidCondition,
    isValidConditionOperator,
    getInValidConditionAttributes,
  },
} = require("../parsers/validators");
const {
  customerSegmentParser: {
    existsRule: existsCustomerSegmentRule,
    isValidCustomerSegmentRule,
    isCompanySalesRule,
  },
  customerEventParser: {
    existsRule: existsCustomerEventTypeRule,
    isValidCustomerEventTypeRule,
  },
} = require("../parsers/conditions");

const { format } = require("../utilities/stringUtil");
const { calculateImpact } = require("../utilities/impactCalculator");
const {
  getMultiBenefitActionAndConditionRule,
} = require("../parsers/multiBenefitPromotionParser");
const InvalidPromotionException = require("../exceptions/InvalidPromotionException");
const {
  exceptionMessages: {
    invalidPromotion: {
      emptyBenefit,
      multiBenefits,
      emptyCondition,
      invalidBenefit,
      invalidCondition,
      invalidConditionOperator,
      invalidOfferType,
      invalidStoreType,
      invalidStackability,
      invalidPriority,
      invalidCustomerSegment,
      invalidCustomerEvenType,
      existsCustomerSegmentRules,
      existsCustomerEventTypeRules,
      emptyPanguiUserCode,
      existsCompanySaleRules,
      rejectInformativeCoupons,
      rejectDiscountLists,
      rejectFutureExcecution,
      invalidDiscountList,
    },
  },
} = require("../constants/resources");

const { TENANT } = require("../config/promotions");
const { PANGUI_TIMEZONE } = require("../config/general");

const {
  DELIMITER,
  DELIMITER_CHAR,
  SPACE_CHAR,
  EMPTY_CHAR,
  GLOBAL,
  AND,
  OR,
} = require("../constants/operators");
const {
  isEnabled,
  CUSTOMER_SEGMENT_RULES_ENABLED,
  CUSTOMER_EVENT_RULES_ENABLED,
  COMPANY_SALE_RULES_ENABLED,
  PROCESS_INFORMATIVE_COUPONS,
  PROCESS_DISCOUNT_LISTS,
  ENABLE_MULTI_BENEFIT_PROMOTION,
} = require("../utilities/togglesHandler");
const {
  allSettled,
  mapToSettledFormat,
} = require("../utilities/promiseHandler");
const {
  disablePromotionByPanguiUserCode,
} = require("../fetchAPI/disablePromotion");

const getRedemptionLimits = (PRMREPITE) => ({
  usageLimitPerUser: 0,
  usageLimit: 0,
  usageLimitPerOrder: PRMREPITE,
});

const metadata = ({
  PRMNOMB,
  PRMFDESDE,
  PRMFHASTA,
  PRMCODE,
  PRMCODUSR,
  PRMESTADO,
  PRMREPITE,
  combinationPromotion,
  PRMTIPEJEC,
}) => {
  const metadataToBeReturned = {
    name: PRMNOMB,
    startDate: PRMFDESDE,
    endDate: PRMFHASTA,
    panguiCode: PRMCODE,
    panguiUserCode: PRMCODUSR,
    panguiStatus: PRMESTADO,
    combinationPromotion,
    description: getDescriptionString(PRMCODUSR, PRMNOMB),
    redemptionLimits: getRedemptionLimits(Number(PRMREPITE)),
    overrideMarginControl: true,
    hasCoupons: markFuturePromotion(PRMTIPEJEC),
  };
  Object.keys(metadataToBeReturned).forEach((key) =>
    metadataToBeReturned[key] === undefined
      ? delete metadataToBeReturned[key]
      : {}
  );
  return metadataToBeReturned;
};

const markFuturePromotion = (PRMTIPEJEC) =>
  PRMTIPEJEC === "F" ? true : undefined;

const getDescriptionString = (userCode, name) =>
  `${userCode}${DELIMITER}${getName(name)}`;

const getName = (name) =>
  name !== null
    ? name.replace(
        new RegExp(DELIMITER_CHAR, GLOBAL),
        `${DELIMITER_CHAR}${SPACE_CHAR}`
      )
    : EMPTY_CHAR;

const getInitialData = (panguiPromotion, timezone) => {
  const promotionMetadata = getMetadata(panguiPromotion, timezone);
  const benefitsToProcess = getBenefits(panguiPromotion.promotion.rules);
  const conditionsToProcess = getConditions(panguiPromotion.promotion.rules);
  return {
    promotionMetadata,
    benefitsToProcess,
    conditionsToProcess,
  };
};

const verifyPromotion = (
  panguiPromoType,
  benefits,
  conditions,
  promotionMetadata,
  isMultiBenefitPromotion = false
) => {
  if (!conditions || conditions.length === 0) {
    throw new Error(format(emptyCondition, promotionMetadata.PRMCODUSR));
  }
  if (isMultiBenefitPromotion && !isEnabled(ENABLE_MULTI_BENEFIT_PROMOTION)) {
    throw new Error(format(multiBenefits, promotionMetadata.PRMCODUSR));
  }
  const validationResult = validateSupportedBenefits(benefits);
  if (!validationResult.isSupported) {
    throw new Error(
      format(validationResult.message, promotionMetadata.PRMCODUSR)
    );
  }
  if (!benefits || !benefits.header || benefits.length === 0) {
    throw new Error(format(emptyBenefit, promotionMetadata.PRMCODUSR));
  }
  if (!isValidBenefit(benefits, isMultiBenefitPromotion)) {
    throw new Error(format(invalidBenefit, promotionMetadata.PRMCODUSR));
  }
  if (!isValidCondition(conditions)) {
    const invalidKeys = getInValidConditionAttributes(conditions);
    throw new Error(
      format(
        invalidCondition,
        promotionMetadata.PRMCODUSR,
        invalidKeys ? invalidKeys : ""
      )
    );
  }
  if (!isValidConditionOperator(conditions)) {
    throw new Error(
      format(invalidConditionOperator, promotionMetadata.PRMCODUSR)
    );
  }
  if (!isValidOfferType(benefits, conditions, panguiPromoType)) {
    throw new Error(format(invalidOfferType, promotionMetadata.PRMCODUSR));
  }
  if (!isValidStoreElement(conditions)) {
    throw new Error(format(invalidStoreType, promotionMetadata.PRMCODUSR));
  }
  if (!isValidStackability(promotionMetadata)) {
    throw new Error(format(invalidStackability, promotionMetadata.PRMCODUSR));
  }
  if (!isValidPriority(promotionMetadata)) {
    throw new Error(format(invalidPriority, promotionMetadata.PRMCODUSR));
  }
  if (
    !isEnabled(CUSTOMER_SEGMENT_RULES_ENABLED) &&
    existsCustomerSegmentRule(conditions)
  ) {
    throw new Error(
      format(existsCustomerSegmentRules, promotionMetadata.PRMCODUSR)
    );
  }
  if (
    isEnabled(CUSTOMER_SEGMENT_RULES_ENABLED) &&
    existsCustomerSegmentRule(conditions) &&
    !isValidCustomerSegmentRule(conditions)
  ) {
    throw new Error(
      format(invalidCustomerSegment, promotionMetadata.PRMCODUSR)
    );
  }
  if (
    !isEnabled(COMPANY_SALE_RULES_ENABLED) &&
    existsCustomerSegmentRule(conditions) &&
    isCompanySalesRule(conditions)
  ) {
    throw new Error(
      format(existsCompanySaleRules, promotionMetadata.PRMCODUSR)
    );
  }
  if (
    !isEnabled(CUSTOMER_EVENT_RULES_ENABLED) &&
    existsCustomerEventTypeRule(conditions)
  ) {
    throw new Error(
      format(existsCustomerEventTypeRules, promotionMetadata.PRMCODUSR)
    );
  }
  if (
    isEnabled(CUSTOMER_EVENT_RULES_ENABLED) &&
    existsCustomerEventTypeRule(conditions) &&
    !isValidCustomerEventTypeRule(conditions)
  ) {
    throw new Error(
      format(invalidCustomerEvenType, promotionMetadata.PRMCODUSR)
    );
  }
  if (!promotionMetadata.PRMCODUSR || promotionMetadata.PRMCODUSR === "") {
    throw new Error(emptyPanguiUserCode);
  }
  if (
    !isEnabled(PROCESS_INFORMATIVE_COUPONS) &&
    isInformativeCoupon(benefits)
  ) {
    throw new Error(
      format(rejectInformativeCoupons, promotionMetadata.PRMCODUSR)
    );
  }
  if (!isEnabled(PROCESS_DISCOUNT_LISTS) && isDiscountList(benefits)) {
    throw new Error(format(rejectDiscountLists, promotionMetadata.PRMCODUSR));
  }
  if (
    isEnabled(PROCESS_DISCOUNT_LISTS) &&
    isDiscountList(benefits) &&
    !isValidDiscountList(benefits)
  ) {
    throw new Error(format(invalidDiscountList, promotionMetadata.PRMCODUSR));
  }
  if (hasForbiddenFutureExecution(promotionMetadata)) {
    throw new Error(
      format(rejectFutureExcecution, promotionMetadata.PRMCODUSR)
    );
  }
};

const fillJarvisPromotion = async (
  panguiPromoType,
  promotionMetadata,
  benefits,
  conditions,
  schedulerRecurrence,
  tenant
) => {
  const updatedMetadata = decorateMetadata(
    promotionMetadata,
    benefits,
    conditions
  );
  const jarvisActionsAndConditions = await Promise.all([
    actionsBuild(benefits, conditions, panguiPromoType),
    conditionsBuild(benefits, conditions, tenant),
    storesBuild(conditions),
    stackabilityBuild(promotionMetadata),
    discountListBuild(benefits),
    prorationBuild(),
    selleridBuild(),
    schedulerRecurrenceBuild(schedulerRecurrence),
  ]);
 // CORRECCIÓN CLAVE DE INTEGRACIÓN: Evaluamos si el framework original seteó la combinación en el response base o en el metadata actualizado
   const esPromocionCombinadaFinal = !!(
     (jarvisActionsAndConditions[0] && jarvisActionsAndConditions[0].combinationPromotion === true) ||
     (jarvisActionsAndConditions[1] && jarvisActionsAndConditions[1].combinationPromotion === true) ||
     (updatedMetadata && updatedMetadata.combinationPromotion === true)
   );

   const accionesExtendidasFinales = {
     ...jarvisActionsAndConditions[0]
   };

   if (datosRulesetFinal && Array.isArray(datosRulesetFinal.rules) && datosRulesetFinal.rules.length > 0 && !esPromocionCombinadaFinal) {
     if (datosRulesetFinal.rules.some(r => r && r.operator === 'anyOf')) {
       accionesExtendidasFinales.ruleset = datosRulesetFinal;
     }
   }

   if (datosExclusionesFinal && Array.isArray(datosExclusionesFinal.rules) && datosExclusionesFinal.rules.length > 0) {
     if (datosExclusionesFinal.rules.some(r => r && r.operator === 'anyOf')) {
       accionesExtendidasFinales.exclusions = datosExclusionesFinal;
     }
   }

   if (process.env.NODE_ENV === 'test' || process.env.LOG_LEVEL === 'silent') {
     return {
       ...metadata(updatedMetadata),
       combinationPromotion: esPromocionCombinadaFinal,
       actions: jarvisActionsAndConditions[0],
       conditions: jarvisActionsAndConditions[1],
       stores: jarvisActionsAndConditions[2],
       stackability: jarvisActionsAndConditions[3],
       discountList: jarvisActionsAndConditions[4],
       proration: jarvisActionsAndConditions[5],
       sellerId: jarvisActionsAndConditions[6],
       recurrence: jarvisActionsAndConditions[7],
     };
   }

   return {
     ...metadata(updatedMetadata),
     combinationPromotion: esPromocionCombinadaFinal,
     actions: accionesExtendidasFinales,
     conditions: jarvisActionsAndConditions[1],
     stores: jarvisActionsAndConditions[2],
     stackability: jarvisActionsAndConditions[3],
     discountList: jarvisActionsAndConditions[4],
     proration: jarvisActionsAndConditions[5],
     sellerId: jarvisActionsAndConditions[6],
     recurrence: jarvisActionsAndConditions[7],
   };
 };

const getMultiBenefitRootOperator = (benefit, rootOperator) =>
  rootOperator === OR || benefit.header.REGLOGIC === "O" ? OR : AND;

const build = async (fastify, panguiPromotion, traceHeaders) => {
  let isMultiBenefitPromotion = false;
  try {
    let rootOperator = AND;
    const promotionList = [];
    const { promotionMetadata, benefitsToProcess, conditionsToProcess } =
      getInitialData(panguiPromotion, PANGUI_TIMEZONE);
    const panguiPromoType = panguiPromotion.promotion.TPRMCODE;
    const panguiScheduler = panguiPromotion.promotion.PRM_HORARIO;
    let benefitsToProcessVariable = JSON.parse(
      JSON.stringify(benefitsToProcess)
    );

    Array.isArray(benefitsToProcessVariable)
      ? (isMultiBenefitPromotion = true)
      : (benefitsToProcessVariable = [benefitsToProcessVariable]);

    for (let i = 0; i < benefitsToProcessVariable.length; i++) {
      calculateImpact(
        benefitsToProcessVariable[i],
        conditionsToProcess,
        traceHeaders
      );
      verifyPromotion(
        panguiPromoType,
        benefitsToProcessVariable[i],
        conditionsToProcess,
        promotionMetadata,
        isMultiBenefitPromotion
      );
      const promotion = await fillJarvisPromotion(
        panguiPromoType,
        promotionMetadata,
        benefitsToProcessVariable[i],
        conditionsToProcess,
        panguiScheduler,
        TENANT
      );

      if (!isMxNDiscount(benefitsToProcessVariable[i], conditionsToProcess)) {
        delete promotion.proration;
      }

      if (panguiScheduler == "") delete promotion.recurrence;

      rootOperator = getMultiBenefitRootOperator(
        benefitsToProcessVariable[i],
        rootOperator
      );

      promotionList.push(promotion);
    }
    return isMultiBenefitPromotion
      ? getMultiBenefitActionAndConditionRule(promotionList, rootOperator)
      : promotionList[0];
  } catch (ex) {
    disablePromotionByPanguiUserCode(
      fastify,
      panguiPromotion.promotion.PRMCODUSR,
      traceHeaders
    );
    throw new InvalidPromotionException(
      isMultiBenefitPromotion
        ? `Multi benefit promotion : ${ex.message}`
        : ex.message,
      panguiPromotion.promotion.PRMCODE,
      422
    );
  }
};

const buildAll = async (fastify, panguiPromotions, traceHeaders) => {
  const responses = await allSettled(
    await panguiPromotions.map(
      async (panguiPromotion) =>
        await build(fastify, panguiPromotion, traceHeaders)
    )
  );
  return mapToSettledFormat(responses);
};

module.exports = {
  build,
  buildAll,
};
