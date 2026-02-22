// lib/pricing-config.js - Store Configuration Schema & Pricing Logic

/**
 * Default Store Configuration
 * Following industry standards (Shopify, WooCommerce, etc.)
 */
export const DEFAULT_CONFIG = {
  id: 'store-config',

  // Shipping Configuration
  shipping: {
    enabled: true,
    defaultFee: 50, // ₹50 default shipping
    freeShippingThreshold: 500, // Free shipping on orders ≥ ₹500
    zones: [
      { name: 'Local', fee: 30, minDays: 1, maxDays: 2 },
      { name: 'Regional', fee: 50, minDays: 3, maxDays: 5 },
      { name: 'National', fee: 80, minDays: 5, maxDays: 7 }
    ],
    defaultZone: 'Regional' // Default to Regional
  },

  // Product Discount Configuration
  discount: {
    enabled: false,
    type: 'percentage', // 'percentage' or 'fixed'
    value: 0, // 10 = 10% or ₹10
    minOrderAmount: 0, // Apply only if order ≥ this amount
    maxDiscountAmount: 0, // Cap discount (0 = unlimited)
    label: 'Discount' // Display label
  },

  // Shipping Discount Configuration
  shippingDiscount: {
    enabled: false,
    type: 'percentage', // 'percentage' or 'fixed'
    value: 0, // 50 = 50% off or ₹50 off
    label: 'Shipping Discount'
  },

  // Tax Configuration (GST for India)
  tax: {
    enabled: false,
    type: 'GST',
    rate: 0, // 18 = 18%
    label: 'GST (18%)'
  },

  // Banner Configuration
  banner: {
    enabled: true,
    text: 'Free shipping on orders above ₹500!',
    backgroundColor: '#4F46E5', // Indigo
    textColor: '#FFFFFF',
    position: 'top' // 'top' or 'bottom'
  },

  // Other Settings
  currency: {
    code: 'INR',
    symbol: '₹',
    position: 'before' // 'before' or 'after' amount
  },

  updatedAt: new Date().toISOString(),
  updatedBy: null
};

/**
 * Calculate complete order pricing breakdown
 * @param {Array} items - Cart items [{ price, quantity }]
 * @param {Object} config - Store configuration
 * @param {Object} options - Additional options { shippingZone, couponCode }
 * @returns {Object} Complete pricing breakdown
 */
export function calculateOrderPricing(items, config, options = {}) {
  const result = {
    items: items.length,
    itemDetails: items.map(item => ({
      name: item.productName || item.name,
      variant: item.combinationLabel || item.variantName || '',
      combination: item.combination || null,
      sku: item.sku || null,
      price: item.price,
      quantity: item.quantity,
      total: item.price * item.quantity
    })),

    // Step 1: Calculate subtotal (sum of all items)
    subtotal: 0,

    // Step 2: Apply product discount
    discount: {
      applied: false,
      type: null,
      value: 0,
      amount: 0,
      label: config.discount?.label || 'Discount'
    },

    // Discounted Subtotal
    discountedSubtotal: 0,

    // Step 3: Calculate shipping
    shipping: {
      fee: 0,
      zone: options.shippingZone || config.shipping?.defaultZone || 'Regional',
      freeShippingApplied: false,
      discount: {
        applied: false,
        type: null,
        value: 0,
        amount: 0,
        label: config.shippingDiscount?.label || 'Shipping Discount'
      },
      finalFee: 0
    },

    // Step 4: Calculate tax
    tax: {
      applied: false,
      type: null,
      rate: 0,
      amount: 0,
      label: config.tax?.label || 'Tax'
    },

    // Final Total
    total: 0,

    // Savings Summary
    savings: {
      productDiscount: 0,
      shippingDiscount: 0,
      total: 0
    }
  };

  // Step 1: Calculate Subtotal
  result.subtotal = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  result.discountedSubtotal = result.subtotal;

  // Step 2: Apply Product Discount
  if (config.discount?.enabled && result.subtotal >= (config.discount.minOrderAmount || 0)) {
    result.discount.applied = true;
    result.discount.type = config.discount.type;
    result.discount.value = config.discount.value;

    if (config.discount.type === 'percentage') {
      result.discount.amount = Math.round((result.subtotal * config.discount.value) / 100);
    } else {
      result.discount.amount = config.discount.value;
    }

    // Apply max discount cap if set
    if (config.discount.maxDiscountAmount > 0) {
      result.discount.amount = Math.min(result.discount.amount, config.discount.maxDiscountAmount);
    }

    result.discountedSubtotal = result.subtotal - result.discount.amount;
    result.savings.productDiscount = result.discount.amount;
  }

  // Step 3: Calculate Shipping
  if (config.shipping?.enabled) {
    // Check for free shipping threshold
    if (config.shipping.freeShippingThreshold > 0 &&
        result.discountedSubtotal >= config.shipping.freeShippingThreshold) {
      result.shipping.fee = 0;
      result.shipping.freeShippingApplied = true;
      result.shipping.finalFee = 0;
    } else {
      // Get shipping fee based on zone
      const zone = config.shipping.zones?.find(z => z.name === result.shipping.zone);
      result.shipping.fee = zone?.fee || config.shipping.defaultFee || 0;
      result.shipping.finalFee = result.shipping.fee;

      // Apply shipping discount
      if (config.shippingDiscount?.enabled && result.shipping.fee > 0) {
        result.shipping.discount.applied = true;
        result.shipping.discount.type = config.shippingDiscount.type;
        result.shipping.discount.value = config.shippingDiscount.value;

        if (config.shippingDiscount.type === 'percentage') {
          result.shipping.discount.amount = Math.round((result.shipping.fee * config.shippingDiscount.value) / 100);
        } else {
          result.shipping.discount.amount = Math.min(config.shippingDiscount.value, result.shipping.fee);
        }

        result.shipping.finalFee = result.shipping.fee - result.shipping.discount.amount;
        result.savings.shippingDiscount = result.shipping.discount.amount;
      }
    }
  }

  // Step 4: Calculate Tax (on discounted subtotal + shipping)
  if (config.tax?.enabled && config.tax.rate > 0) {
    result.tax.applied = true;
    result.tax.type = config.tax.type;
    result.tax.rate = config.tax.rate;
    const taxableAmount = result.discountedSubtotal + result.shipping.finalFee;
    result.tax.amount = Math.round((taxableAmount * config.tax.rate) / 100);
  }

  // Calculate Final Total
  result.total = result.discountedSubtotal + result.shipping.finalFee + result.tax.amount;

  // Calculate Total Savings
  result.savings.total = result.savings.productDiscount + result.savings.shippingDiscount;

  return result;
}

/**
 * Format currency according to config
 * @param {number} amount - Amount to format
 * @param {Object} currencyConfig - Currency configuration
 * @returns {string} Formatted currency string
 */
export function formatCurrency(amount, currencyConfig = DEFAULT_CONFIG.currency) {
  const formatted = amount.toFixed(2);
  return currencyConfig.position === 'before'
    ? `${currencyConfig.symbol}${formatted}`
    : `${formatted}${currencyConfig.symbol}`;
}
