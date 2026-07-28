const {
  getOfferTypeId,
  getBXGYOfferTypeValue,
  getItemOfferTypeValue,
  getGroupOfferTypeValue,
  getItemSpendId,
  getQuantityToDiscountId,
  getQuantityToBuyId,
  getDiscountTypeId,
  getDiscountValueId,
  getDiscountTypeValuesEnum,
  getProductHierarchyIdEnum,
  getPaymentOptionId,
  getPaymentOptionValue,
  getPaymentPinPadCardOptionValue,
  getPaymentIssuerId,
  getPaymentIssuerValuesEnum,
  getApplySchemaId,
  getApplySchemaValue,
  getUserSegmentId,
  getCouponOfferTypeValue,
  getInformativeCouponId,
  getPriceTypeId,
  getDiscountListOfferTypeValue,
  getDiscountListValueId,
  getVariantOrCategoryIdEnum,
  getProductTypeId,
  getBinValueId,
  getMultiBenefitOfferTypeValue,
} = require("../utils/attributeValues");

const binValueSchema = () => {
  return {
    id: "/BinValueRule",
    type: "object",
    properties: {
      operator: {
        type: "string",
        enum: ["anyOf", "isEqualTo"],
      },
      key: {
        type: "string",
        const: getBinValueId(),
      },
      value: {
        type: "object",
        properties: {
          multiValue: {
            type: "array",
            items: { type: "string" },
          },
          singleValue: {
            type: "string",
          },
        },
      },
    },
    required: ["operator", "key", "value"],
    additionalProperties: false,
  };
};

const paymentIssuerGroupRule = () => {
  return {
    id: "/PaymentIssuerGroupRule",
    type: "object",
    properties: {
      groupId: { type: "string" },
      operator: { type: "string", enum: ["OR", "AND"] },
      rules: {
        type: "array",
        items: {
          $ref: "/PaymentIssuerRule",
        },
      },
    },
    required: ["operator", "rules"],
    additionalProperties: false,
  };
};

const comboHierarchyGroupRule = () => {
  return {
    id: "/ComboHierarchyGroupRule",
    type: "object",
    properties: {
      groupId: { type: "string" },
      operator: { type: "string", const: "AND" },
      rules: {
        type: "array",
        minItems: 2,
        maxItems: 2,
        items: {
          anyOf: [
            { $ref: "/ProductHierarchyRule" },
            { $ref: "/ProductHierarchyGroupRule" },
            { $ref: "/QuantityToBuyEqualsRule" },
          ],
        },
      },
    },
    required: ["operator", "rules", "groupId"],
    additionalProperties: false,
  };
};

const comboHierarchyCMRGroupRule = {
  id: "/ComboHierarchyCMRGroupRule",
  type: "object",
  properties: {
    groupId: { type: "string" },
    operator: { type: "string", const: "AND" },
    rules: {
      type: "array",
      minItems: 1,
      maxItems: 1,
      items: {
        type: "object",
        properties: {
          groupId: { type: "string" },
          operator: { type: "string", ENUM: ["AND", "OR"] },
          rules: {
            type: "array",
            items: {
              type: "object",
              properties: {
                operator: {
                  type: "string",
                  ENUM: ["anyOf", "isEqualTo"],
                },
                key: {
                  type: "string",
                  const: getPaymentIssuerId(),
                },
                value: {
                  type: "object",
                  properties: {
                    multiValue: {
                      type: "array",
                      item: {
                        type: "string",
                        enum: getPaymentIssuerValuesEnum(),
                      },
                    },
                  },
                },
              },
              required: ["operator", "key", "value"],
              additionalProperties: false,
            },
          },
        },
        required: ["operator", "rules"],
        additionalProperties: false,
      },
    },
  },
  required: ["operator", "rules", "groupId"],
  additionalProperties: false,
};

const comboHierarchySchema = () => {
  return {
    id: "/ComboHierarchyRule",
    type: "object",
    properties: {
      groupId: { type: "string" },
      operator: { type: "string", enum: ["AND", "OR"] },
      rules: {
        type: "array",
        minItems: 1,
        items: {
          anyOf: [
            { $ref: "/ProductHierarchyRule" },
            { $ref: "/ProductHierarchyGroupRule" },
          ],
        },
      },
    },
    required: ["operator", "rules", "groupId"],
    additionalProperties: false,
  };
};

const productHierarchyGroupRule = () => {
  return {
    id: "/ProductHierarchyGroupRule",
    type: "object",
    properties: {
      operator: { type: "string", enum: ["OR", "AND"] },
      rules: {
        type: "array",
        minItems: 1,
        items: {
          anyOf: [
            { $ref: "/ProductHierarchyRule" },
            { $ref: "/ProductHierarchyMultipleRule" },
          ],
        },
      },
    },
    required: ["operator", "rules"],
    additionalProperties: false,
  };
};

const discountTypeSchema = () => {
  return {
    id: "/DiscountType",
    type: "object",
    properties: {
      operator: {
        type: "string",
        const: "isEqualTo",
      },
      key: {
        type: "string",
        const: getDiscountTypeId(),
      },
      value: {
        type: "object",
        properties: {
          singleValue: {
            type: "string",
            enum: getDiscountTypeValuesEnum(),
          },
        },
      },
      required: ["operator", "key", "value"],
    },
  };
};

const multiBenefitOfferTypeSchema = () => {
  return {
    id: "/MultiBenefitOfferType",
    type: "object",
    properties: {
      operator: {
        type: "string",
        const: "isEqualTo",
      },
      key: {
        type: "string",
        const: getOfferTypeId(),
      },
      value: {
        type: "object",
        properties: {
          singleValue: {
            type: "string",
            const: getMultiBenefitOfferTypeValue(),
          },
        },
      },
      required: ["operator", "key", "value"],
    },
  };
};

const itemOfferTypeSchema = () => {
  return {
    id: "/ItemOfferType",
    type: "object",
    properties: {
      operator: {
        type: "string",
        const: "isEqualTo",
      },
      key: {
        type: "string",
        const: getOfferTypeId(),
      },
      value: {
        type: "object",
        properties: {
          singleValue: {
            type: "string",
            const: getItemOfferTypeValue(),
          },
        },
      },
      required: ["operator", "key", "value"],
    },
  };
};

const bXGYOfferTypeSchema = () => {
  return {
    id: "/BXGYOfferType",
    type: "object",
    properties: {
      operator: {
        type: "string",
        const: "isEqualTo",
      },
      key: {
        type: "string",
        const: getOfferTypeId(),
      },
      value: {
        type: "object",
        properties: {
          singleValue: {
            type: "string",
            const: getBXGYOfferTypeValue(),
          },
        },
      },
      required: ["operator", "key", "value"],
    },
  };
};

const couponOfferTypeSchema = () => {
  return {
    id: "/CouponOfferType",
    type: "object",
    properties: {
      operator: {
        type: "string",
        const: "isEqualTo",
      },
      key: {
        type: "string",
        const: getOfferTypeId(),
      },
      value: {
        type: "object",
        properties: {
          singleValue: {
            type: "string",
            const: getCouponOfferTypeValue(),
          },
        },
      },
      required: ["operator", "key", "value"],
    },
  };
};

const groupOfferTypeSchema = () => {
  return {
    id: "/GroupOfferType",
    type: "object",
    properties: {
      operator: {
        type: "string",
        const: "isEqualTo",
      },
      key: {
        type: "string",
        const: getOfferTypeId(),
      },
      value: {
        type: "object",
        properties: {
          singleValue: {
            type: "string",
            const: getGroupOfferTypeValue(),
          },
        },
      },
      required: ["operator", "key", "value"],
    },
  };
};

const discountListOfferTypeSchema = () => {
  return {
    id: "/DiscountListOfferType",
    type: "object",
    properties: {
      operator: {
        type: "string",
        const: "isEqualTo",
      },
      key: {
        type: "string",
        const: getOfferTypeId(),
      },
      value: {
        type: "object",
        properties: {
          singleValue: {
            type: "string",
            const: getDiscountListOfferTypeValue(),
          },
        },
      },
      required: ["operator", "key", "value"],
    },
  };
};

const discountListValueSchema = () => {
  return {
    id: "/DiscountListValue",
    type: "object",
    properties: {
      operator: {
        type: "string",
        const: "isEqualTo",
      },
      key: {
        type: "string",
        const: getDiscountListValueId(),
      },
      value: {
        type: "object",
        properties: {
          singleValue: { type: "string" },
        },
      },
      required: ["operator", "key", "value"],
    },
  };
};

const discountValueSchema = () => {
  return {
    id: "/DiscountValue",
    type: "object",
    properties: {
      operator: {
        type: "string",
        const: "=",
      },
      key: {
        type: "string",
        const: getDiscountValueId(),
      },
      value: {
        type: "object",
        properties: { singleValue: { type: "string" } },
      },
      required: ["operator", "key", "value"],
    },
  };
};

const informativeCouponValueSchema = () => {
  return {
    id: "/InformativeCouponValue",
    type: "object",
    properties: {
      operator: {
        type: "string",
        const: "isEqualTo",
      },
      key: {
        type: "string",
        const: getInformativeCouponId(),
      },
      value: {
        type: "object",
        properties: { singleValue: { type: "string" } },
      },
      required: ["operator", "key", "value"],
    },
  };
};

const productHierarchySchema = () => {
  return {
    id: "/ProductHierarchyRule",
    type: "object",
    properties: {
      operator: {
        type: "string",
        enum: ["anyOf", "isEqualTo"],
      },
      key: {
        type: "string",
        enum: getProductHierarchyIdEnum(),
      },
      value: {
        type: "object",
        properties: {
          multiValue: {
            type: "array",
            items: { type: "string" },
          },
          singleValue: {
            type: "string",
          },
        },
      },
    },
    required: ["operator", "key", "value"],
    additionalProperties: false,
  };
};

const productHierarchyMultipleSchema = () => {
  return {
    id: "/ProductHierarchyMultipleRule",
    type: "object",
    properties: {
      operator: {
        type: "string",
        enum: ["anyOf"],
      },
      key: {
        type: "string",
        enum: getProductHierarchyIdEnum(),
      },
      value: {
        type: "object",
        properties: {
          multiValue: {
            type: "array",
            items: { type: "string" },
          },
        },
      },
    },
    required: ["operator", "key", "value"],
    additionalProperties: false,
  };
};

const paymentOptionSchema = () => {
  return {
    id: "/PaymentOptionRule",
    type: "object",
    properties: {
      operator: {
        type: "string",
        ENUM: ["anyOf", "isEqualTo"],
      },
      key: {
        type: "string",
        const: getPaymentOptionId(),
      },
      value: {
        type: "object",
        properties: {
          singleValue: {
            type: "string",
            const: getPaymentOptionValue(),
          },
          multiValue: {
            type: "array",
            const: [getPaymentOptionValue(), getPaymentPinPadCardOptionValue()],
          },
        },
      },
    },
    required: ["operator", "key", "value"],
    additionalProperties: false,
  };
};

const paymentIssuerSchema = () => {
  return {
    id: "/PaymentIssuerRule",
    type: "object",
    properties: {
      operator: {
        type: "string",
        ENUM: ["anyOf", "isEqualTo"],
      },
      key: {
        type: "string",
        const: getPaymentIssuerId(),
      },
      value: {
        type: "object",
        properties: {
          multiValue: {
            type: "array",
            item: {
              type: "string",
              enum: getPaymentIssuerValuesEnum(),
            },
          },
        },
      },
    },
    required: ["operator", "key", "value"],
    additionalProperties: false,
  };
};

const itemSpendSchema = () => {
  return {
    id: "/ItemSpendRule",
    type: "object",
    properties: {
      operator: {
        type: "string",
        const: ">=",
      },
      key: {
        type: "string",
        const: getItemSpendId(),
      },
      value: {
        type: "object",
        properties: {
          singleValue: {
            type: "string",
          },
        },
      },
    },
    required: ["operator", "key", "value"],
    additionalProperties: false,
  };
};

const quantityToDiscountSchema = () => {
  return {
    id: "/QuantityToDiscountRule",
    type: "object",
    properties: {
      operator: {
        type: "string",
        const: "=",
      },
      key: {
        type: "string",
        const: getQuantityToDiscountId(),
      },
      value: {
        type: "object",
        properties: {
          singleValue: {
            type: "string",
          },
        },
      },
    },
    required: ["operator", "key", "value"],
    additionalProperties: false,
  };
};

const quantityToBuyGTSchema = () => {
  return {
    id: "/QuantityToBuyGTRule",
    type: "object",
    properties: {
      operator: {
        type: "string",
        const: ">=",
      },
      key: {
        type: "string",
        const: getQuantityToBuyId(),
      },
      value: {
        type: "object",
        properties: {
          singleValue: {
            type: "string",
          },
        },
      },
    },
    required: ["operator", "key", "value"],
    additionalProperties: false,
  };
};

const quantityToBuyEqualsSchema = () => {
  return {
    id: "/QuantityToBuyEqualsRule",
    type: "object",
    properties: {
      operator: {
        type: "string",
        const: "=",
      },
      key: {
        type: "string",
        const: getQuantityToBuyId(),
      },
      value: {
        type: "object",
        properties: {
          singleValue: {
            type: "string",
          },
        },
      },
    },
    required: ["operator", "key", "value"],
    additionalProperties: false,
  };
};

const applyDiscountSchema = () => {
  return {
    id: "/ApplyDiscountRule",
    type: "object",
    properties: {
      operator: {
        type: "string",
        const: "isEqualTo",
      },
      key: {
        type: "string",
        const: getApplySchemaId(),
      },
      value: {
        type: "object",
        properties: {
          singleValue: {
            type: "string",
            const: getApplySchemaValue(),
          },
        },
      },
    },
    required: ["operator", "key", "value"],
    additionalProperties: false,
  };
};

const userSegmentSchema = () => {
  return {
    id: "/UserSegmentRule",
    type: "object",
    properties: {
      operator: {
        type: "string",
        const: "isEqualTo",
      },
      key: {
        type: "string",
        const: getUserSegmentId(),
      },
      value: {
        type: "object",
        properties: {
          singleValue: { type: "string" },
        },
      },
    },
    required: ["operator", "key", "value"],
    additionalProperties: false,
  };
};

const emptyRuleSetSchema = () => {
  return {
    id: "/EmptyRuleSet",
    type: "object",
    maxProperties: 0,
  };
};

const exclusionsSchema = () => {
  return {
    id: "/ExclusionsRuleSet",
    type: "object",
    properties: {
      rules: {
        type: "array",
        minItems: 1,
        items: {
          anyOf: [
            { $ref: "/ProductHierarchyRule" },
            {
              type: "object",
              properties: {
                operator: {
                  type: "string",
                  const: "anyOf",
                },
                key: {
                  type: "string",
                  enum: getVariantOrCategoryIdEnum(),
                },
                value: {
                  type: "object",
                  properties: {
                    multiValue: {
                      type: "array",
                      items: { type: "string" },
                    },
                  },
                },
              },
              required: ["operator", "key", "value"],
              additionalProperties: false,
            },
          ],
        },
      },
      operator: {
        type: "string",
        const: "OR",
      },
      required: ["operator"],
    },
  };
};

const priceTypeSchema = () => {
  return {
    id: "/PriceTypeRule",
    type: "object",
    properties: {
      operator: {
        type: "string",
        const: "isEqualTo",
      },
      key: {
        type: "string",
        const: getPriceTypeId(),
      },
      value: {
        type: "object",
        properties: {
          singleValue: { type: "string" },
        },
      },
    },
    required: ["operator", "key", "value"],
    additionalProperties: false,
  };
};

const productTypeSchema = () => {
  return {
    id: "/ProductTypeRule",
    type: "object",
    properties: {
      operator: {
        type: "string",
        const: "isEqualTo",
      },
      key: {
        type: "string",
        const: getProductTypeId(),
      },
      value: {
        type: "object",
        properties: {
          singleValue: {
            type: "string",
          },
        },
      },
    },
    required: ["operator", "key", "value"],
    additionalProperties: false,
  };
};

const productTypeGroupSchema = () => {
  return {
    id: "/ProductTypeRuleset",
    type: "object",
    properties: {
      operator: { type: "string", const: "OR" },
      rules: {
        type: "array",
        item: {
          oneOf: [
            {
              $ref: "/ProductTypeRule",
            },
            {
              type: "object",
              properties: {
                operator: {
                  type: "string",
                  const: "isEqualTo",
                },
                key: {
                  type: "string",
                  const: getProductTypeId(),
                },
                value: {
                  type: "object",
                  properties: {
                    multiValue: {
                      type: "array",
                      item: {
                        type: "string",
                      },
                    },
                  },
                },
              },
              required: ["operator", "key", "value"],
              additionalProperties: false,
            },
          ],
        },
      },
      required: ["operator", "rules"],
      additionalProperties: false,
    },
  };
};

module.exports = {
  binValueSchema,
  paymentIssuerGroupRule,
  quantityToBuyGTSchema,
  quantityToBuyEqualsSchema,
  productHierarchyMultipleSchema,
  productHierarchyGroupRule,
  paymentIssuerSchema,
  paymentOptionSchema,
  itemSpendSchema,
  quantityToDiscountSchema,
  productHierarchySchema,
  comboHierarchyGroupRule,
  comboHierarchySchema,
  itemOfferTypeSchema,
  bXGYOfferTypeSchema,
  groupOfferTypeSchema,
  couponOfferTypeSchema,
  discountListOfferTypeSchema,
  discountListValueSchema,
  informativeCouponValueSchema,
  discountTypeSchema,
  discountValueSchema,
  applyDiscountSchema,
  emptyRuleSetSchema,
  exclusionsSchema,
  userSegmentSchema,
  priceTypeSchema,
  comboHierarchyCMRGroupRule,
  productTypeSchema,
  productTypeGroupSchema,
  multiBenefitOfferTypeSchema,
};
