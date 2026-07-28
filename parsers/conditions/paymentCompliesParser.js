const {
  headers: { PAYMENT_COMPLIES_HEADER },
  keys: { PAYMENT_OPTION_VALUE, PAYMENT_ISSUER_VALUE, PAYMENT_BIN_VALUE },
  values: {
    paymentOptions: {
      FPAY_WITH_CMR_PANGUI_VALUE,
      CMR_CREDIT_JARVIS_VALUE,
      FALABELLA_DEBIT_JARVIS_VALUE,
      FALABELLA_WALLET_VALUE,
      FALABELLA_PINPAD_CARD_VALUE,
      EXTERNAL_CREDIT_JARVIS_VALUE,
      EXTERNAL_SVA_WALLET_JARVIS_VALUE,
      EXTERNAL_DEBIT_JARVIS_VALUE,
      FPAY_WITH_CMR_AND_EXTERNAL_PANGUI_VALUE,
      ALL_PAYMENTS,
    },
    subpaymentOptions: {
      FPAY_SUBTYPE_SVA_EXTERNAL_PANGUI_VALUE,
      FPAY_SUBTYPE_CMR_PANGUI_VALUE,
      FPAY_SUBTYPE_EXTERNAL_PANGUI_VALUE,
    },
  },
  operators: { NOT_IN, NOT_EQUALS_SIGN },
  variables: { PAYMENT_SUBTYPE, PAYMENT_TYPE, PAYMENT_BIN },
} = require("../../constants");
const { getEqualToRule, getAnyOfRule } = require("../helpers/rulesParser");
const {
  groupDiscountParser: { isCombinationPromotion: isComboDiscount },
  discountListParser: { isCombinationDiscountList: isComboDiscountList },
} = require("../discounts");
const { v5: uuidv5 } = require("uuid");
const {
  isEnabled,
  ENABLE_PLASTIC_CARDS,
} = require("../../utilities/togglesHandler");

const hasExclusions = (detailsOper) => {
  return detailsOper === NOT_IN || detailsOper === NOT_EQUALS_SIGN;
};

const getCMRCardPaymetsJarvis = () => [
  CMR_CREDIT_JARVIS_VALUE,
  FALABELLA_DEBIT_JARVIS_VALUE,
];

const getExternalCardPaymentsJarvis = () => [
  EXTERNAL_CREDIT_JARVIS_VALUE,
  EXTERNAL_DEBIT_JARVIS_VALUE,
];

const getSVAPaymentJarvis = () => [EXTERNAL_SVA_WALLET_JARVIS_VALUE];

const getAllPaymentsJarvis = () => [
  CMR_CREDIT_JARVIS_VALUE,
  FALABELLA_DEBIT_JARVIS_VALUE,
  EXTERNAL_CREDIT_JARVIS_VALUE,
  EXTERNAL_DEBIT_JARVIS_VALUE,
  EXTERNAL_SVA_WALLET_JARVIS_VALUE,
];

const isValidPaymentOption = (option) =>
  option
    .split(",")
    .every((paymentOption) =>
      [
        FPAY_WITH_CMR_AND_EXTERNAL_PANGUI_VALUE,
        FPAY_WITH_CMR_PANGUI_VALUE,
        ALL_PAYMENTS,
        FPAY_SUBTYPE_EXTERNAL_PANGUI_VALUE,
      ].includes(paymentOption)
    );

const isFpayCMRPaymentOption = (option) =>
  FPAY_WITH_CMR_AND_EXTERNAL_PANGUI_VALUE == option ||
  option.split(",").includes(FPAY_WITH_CMR_AND_EXTERNAL_PANGUI_VALUE);

const isCMRPaymentOption = (option) =>
  FPAY_WITH_CMR_PANGUI_VALUE == option ||
  option.split(",").includes(FPAY_WITH_CMR_PANGUI_VALUE);

const isAllPayments = (option) =>
  ALL_PAYMENTS == option || option.split(",").includes(ALL_PAYMENTS);

const isCMRPayment = (option) =>
  FPAY_SUBTYPE_CMR_PANGUI_VALUE == option ||
  option.split(",").includes(FPAY_SUBTYPE_CMR_PANGUI_VALUE);

const isExternalCardPayment = (option) =>
  FPAY_SUBTYPE_EXTERNAL_PANGUI_VALUE == option ||
  option.split(",").includes(FPAY_SUBTYPE_EXTERNAL_PANGUI_VALUE);

const isSvaPayment = (option) =>
  FPAY_SUBTYPE_SVA_EXTERNAL_PANGUI_VALUE == option ||
  option.split(",").includes(FPAY_SUBTYPE_SVA_EXTERNAL_PANGUI_VALUE);

const getPaymentType = (details) => {
  const paymentOption = details.find(
    (payment) => payment.CONDVARIAB == PAYMENT_TYPE
  );
  return paymentOption ? paymentOption.CONDVALOR : "";
};

const getSubPaymentType = (details) => {
  const subPayment = details.find(
    (payment) => payment.CONDVARIAB == PAYMENT_SUBTYPE
  );
  return subPayment ? subPayment.CONDVALOR : "";
};

const getPaymentBinRule = (details) => {
  return details.find((payment) => payment.CONDVARIAB == PAYMENT_BIN);
};

const getSetOfConditionRules = (details) => {
  const paymentValue = getPaymentType(details);
  const subPaymentValue = getSubPaymentType(details);
  let paymentOptionsJarvis = [];
  if (isCMRPaymentOption(paymentValue)) {
    paymentOptionsJarvis = getCMRCardPaymetsJarvis();
  } else if (isFpayCMRPaymentOption(paymentValue)) {
    if (isCMRPayment(subPaymentValue)) {
      paymentOptionsJarvis = getCMRCardPaymetsJarvis();
    } else if (isSvaPayment(subPaymentValue)) {
      paymentOptionsJarvis = getSVAPaymentJarvis();
    } else if (isExternalCardPayment(subPaymentValue)) {
      paymentOptionsJarvis = getExternalCardPaymentsJarvis();
    } else {
      paymentOptionsJarvis = getAllPaymentsJarvis();
    }
  } else if (isAllPayments(paymentValue)) {
    paymentOptionsJarvis = getAllPaymentsJarvis();
  } else if (isExternalCardPayment(paymentValue)) {
    paymentOptionsJarvis = getExternalCardPaymentsJarvis();
  }
  const hasExclusionsInPayments = details.filter(
    (payment) =>
      [PAYMENT_TYPE, PAYMENT_SUBTYPE].includes(payment.CONDVARIAB) &&
      hasExclusions(payment.CONDOPER)
  );
  if (hasExclusionsInPayments.length > 0) {
    paymentOptionsJarvis = getAllPaymentsJarvis().filter(
      (paymentOption) => !paymentOptionsJarvis.includes(paymentOption)
    );
  }
  paymentOptionsJarvis =
    paymentOptionsJarvis.length == 0
      ? paymentValue
        ? paymentValue.split(",")
        : null
      : paymentOptionsJarvis;
  const issuerRule = paymentOptionsJarvis
    ? getAnyOfRule(PAYMENT_ISSUER_VALUE, paymentOptionsJarvis)
    : [];
  return issuerRule.concat(getBinValues(details, false));
};

const getBinValues = (details, exclusions) => {
  const binRule = getPaymentBinRule(details);
  if (binRule && hasExclusions(binRule.CONDOPER) == exclusions) {
    const binValues =
      binRule.conditions && binRule.conditions > 0
        ? binRule.conditions.map((value) => value.PLISCODE)
        : [binRule.CONDVALOR];
    return getAnyOfRule(PAYMENT_BIN_VALUE, binValues);
  }
  return [];
};

//payment.option.value
const getSingleConditionRule = (details) => {
  const paymentValue = getPaymentType(details);
  if (!isValidPaymentOption(paymentValue)) return [];

  if (isEnabled(ENABLE_PLASTIC_CARDS)) {
    if (isCMRPaymentOption(paymentValue)) {
      return getAnyOfRule(PAYMENT_OPTION_VALUE, [
        FALABELLA_WALLET_VALUE,
        FALABELLA_PINPAD_CARD_VALUE,
      ]);
    }
  }
  return [getEqualToRule(PAYMENT_OPTION_VALUE, FALABELLA_WALLET_VALUE)];
};

const getConditionRuleSet = (benefits, conditions, tenant) =>
  isComboDiscount(benefits.header, benefits.details, conditions) ||
  isComboDiscountList(benefits, conditions)
    ? Promise.resolve(
        conditions.reduce(
          (result, { header, details }) =>
            header.ACCCODE === PAYMENT_COMPLIES_HEADER
              ? [
                  {
                    groupId: uuidv5(
                      `${details[0].REGCORR}-${details[0].PRMCODE}-${tenant}`,
                      uuidv5.URL
                    ),
                    rules: [
                      ...result,
                      ...getSetOfConditionRules(
                        details,
                        hasExclusions(details[0].CONDOPER)
                      ),
                    ],
                  },
                ]
              : [...result],
          []
        )
      )
    : Promise.resolve(
        conditions.reduce(
          (result, { header, details }) =>
            header.ACCCODE === PAYMENT_COMPLIES_HEADER
              ? [...result, ...getSetOfConditionRules(details)]
              : [...result],
          []
        )
      );

const getExclusionRules = (conditions) =>
  Promise.resolve(
    conditions.reduce(
      (result, { header, details }) =>
        header.ACCCODE === PAYMENT_COMPLIES_HEADER
          ? [...result, ...getBinValues(details, true)]
          : [...result],
      []
    )
  );

const getConditionRules = (conditions) =>
  Promise.resolve(
    conditions.reduce(
      (result, { header, details }) =>
        header.ACCCODE === PAYMENT_COMPLIES_HEADER
          ? [...result, ...getSingleConditionRule(details)]
          : [...result],
      []
    )
  );

module.exports = {
  getConditionRules,
  getConditionRuleSet,
  getExclusionRules,
};
