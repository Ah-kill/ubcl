import { v4 as uuidv4 } from 'uuid';

// ─── Categories ──────────────────────────────────────────────────────────────

export const seedCategories = [
  { id: uuidv4(), code: 'CAT-001', name: 'Food & Beverages', icon: '🍱', image: 'https://images.unsplash.com/photo-1606787366850-de6330128bfc?w=400&h=300&fit=crop', isActive: true, createdAt: new Date().toISOString() },
  { id: uuidv4(), code: 'CAT-002', name: 'Household Products', icon: '🧹', image: 'https://images.unsplash.com/photo-1585421514284-efb74c2b69ba?w=400&h=300&fit=crop', isActive: true, createdAt: new Date().toISOString() },
  { id: uuidv4(), code: 'CAT-003', name: 'Personal Care', icon: '🧴', image: 'https://images.unsplash.com/photo-1556228578-0d85b1a4d571?w=400&h=300&fit=crop', isActive: true, createdAt: new Date().toISOString() },
  { id: uuidv4(), code: 'CAT-004', name: 'Stationery & Office', icon: '📝', image: 'https://images.unsplash.com/photo-1586281380349-632531db7ed4?w=400&h=300&fit=crop', isActive: true, createdAt: new Date().toISOString() },
  { id: uuidv4(), code: 'CAT-005', name: 'Electronics & Accessories', icon: '🔌', image: 'https://images.unsplash.com/photo-1518770660439-4636190af475?w=400&h=300&fit=crop', isActive: true, createdAt: new Date().toISOString() },
];

// ─── Product templates per category ──────────────────────────────────────────

const productMap = {
  'Food & Beverages': [
    { name: 'Full Cream Milk', price: 85, sku: 'MILK-1L', image: 'https://images.unsplash.com/photo-1628088062854-d1870b4553da?w=400&h=300&fit=crop' },
    { name: 'Mineral Water (1.5L ×6)', price: 150, sku: 'WATR-1.5X6', image: 'https://images.unsplash.com/photo-1544145945-f90425340c7e?w=400&h=300&fit=crop' },
    { name: 'Basmati Rice 5kg', price: 295, sku: 'RICE-5KG', image: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=400&h=300&fit=crop' },
    { name: 'Cooking Oil 5L', price: 420, sku: 'OIL-5L', image: 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=400&h=300&fit=crop' },
    { name: 'Instant Coffee 200g', price: 265, sku: 'COFF-200G', image: 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=400&h=300&fit=crop' },
    { name: 'Black Tea Bags 100-pack', price: 195, sku: 'TEA-100', image: 'https://images.unsplash.com/photo-1544145945-f90425340c7e?w=400&h=300&fit=crop' },
  ],
  'Household Products': [
    { name: 'Multi-Surface Cleaner 5L', price: 380, sku: 'CLNR-5L', image: 'https://images.unsplash.com/photo-1585421514284-efb74c2b69ba?w=400&h=300&fit=crop' },
    { name: 'Dishwashing Liquid 5L', price: 320, sku: 'DISH-5L', image: 'https://images.unsplash.com/photo-1585421514284-efb74c2b69ba?w=400&h=300&fit=crop' },
    { name: 'Washing Powder 3kg', price: 195, sku: 'WASH-3KG', image: 'https://images.unsplash.com/photo-1582735689369-4fe89db7114c?w=400&h=300&fit=crop' },
    { name: 'Microfiber Cloths 10-pack', price: 155, sku: 'CLOTH-10', image: 'https://images.unsplash.com/photo-1585421514284-efb74c2b69ba?w=400&h=300&fit=crop' },
    { name: 'Paper Towels 6-roll pack', price: 125, sku: 'PTOWL-6', image: 'https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=400&h=300&fit=crop' },
    { name: 'Aluminium Foil 30m', price: 110, sku: 'FOIL-30M', image: 'https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=400&h=300&fit=crop' },
  ],
  'Personal Care': [
    { name: 'Shampoo 400ml', price: 115, sku: 'SHMP-400', image: 'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=400&h=300&fit=crop' },
    { name: 'Conditioner 400ml', price: 130, sku: 'COND-400', image: 'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=400&h=300&fit=crop' },
    { name: 'Hand Wash 500ml', price: 95, sku: 'HWASH-500', image: 'https://images.unsplash.com/photo-1556228578-0d85b1a4d571?w=400&h=300&fit=crop' },
    { name: 'Toothpaste 150ml', price: 60, sku: 'TPASTE-150', image: 'https://images.unsplash.com/photo-1559671299-7f5b3e5d5492?w=400&h=300&fit=crop' },
    { name: 'Mouthwash 500ml', price: 115, sku: 'MWASH-500', image: 'https://images.unsplash.com/photo-1559671299-7f5b3e5d5492?w=400&h=300&fit=crop' },
    { name: 'Sunscreen SPF50 100ml', price: 220, sku: 'SUNS-100', image: 'https://images.unsplash.com/photo-1556228578-0d85b1a4d571?w=400&h=300&fit=crop' },
  ],
  'Stationery & Office': [
    { name: 'Ballpoint Pens 50-pack Blue', price: 185, sku: 'PEN-50B', image: 'https://images.unsplash.com/photo-1513542789411-b6a5d4f31634?w=400&h=300&fit=crop' },
    { name: 'A4 Copy Paper 500 sheets', price: 145, sku: 'A4-500', image: 'https://images.unsplash.com/photo-1531346878377-a5be20888e57?w=400&h=300&fit=crop' },
    { name: 'Spiral Notebook A5 200pg', price: 95, sku: 'NB-A5-200', image: 'https://images.unsplash.com/photo-1531346878377-a5be20888e57?w=400&h=300&fit=crop' },
    { name: 'Sticky Notes 4-colour pack', price: 95, sku: 'STKY-4C', image: 'https://images.unsplash.com/photo-1586281380349-632531db7ed4?w=400&h=300&fit=crop' },
    { name: 'Stapler Standard (24/6)', price: 145, sku: 'STPL-STD', image: 'https://images.unsplash.com/photo-1586281380349-632531db7ed4?w=400&h=300&fit=crop' },
    { name: 'Highlighters 10-pack', price: 95, sku: 'HLTR-10', image: 'https://images.unsplash.com/photo-1513542789411-b6a5d4f31634?w=400&h=300&fit=crop' },
  ],
  'Electronics & Accessories': [
    { name: 'USB-C Cable 2m Braided', price: 195, sku: 'USBC-2M-B', image: 'https://images.unsplash.com/photo-1558618666-fcd25c85f82e?w=400&h=300&fit=crop' },
    { name: 'Wall Charger 45W Dual', price: 295, sku: 'CHRG-45W-D', image: 'https://images.unsplash.com/photo-1558618666-fcd25c85f82e?w=400&h=300&fit=crop' },
    { name: 'USB Flash Drive 64GB', price: 295, sku: 'USB-64GB', image: 'https://images.unsplash.com/photo-1597872200969-2b65d56bd16b?w=400&h=300&fit=crop' },
    { name: 'AA Batteries 20-pack', price: 215, sku: 'AA-20', image: 'https://images.unsplash.com/photo-1619641805634-98e5c7f040ec?w=400&h=300&fit=crop' },
    { name: 'Portable Power Bank 20000mAh', price: 995, sku: 'PBNK-20K', image: 'https://images.unsplash.com/photo-1619641805634-98e5c7f040ec?w=400&h=300&fit=crop' },
    { name: 'HDMI Cable 3m 4K', price: 195, sku: 'HDMI-3M', image: 'https://images.unsplash.com/photo-1558618666-fcd25c85f82e?w=400&h=300&fit=crop' },
  ],
};

// ─── Generator ───────────────────────────────────────────────────────────────

let _prodCodeCounter = 0;

export function generateProducts(categoryId, categoryName) {
  const templates = productMap[categoryName] || [];
  return templates.map(template => {
    _prodCodeCounter++;
    return {
      id: uuidv4(),
      code: `PRD-${String(_prodCodeCounter).padStart(3, '0')}`,
      categoryId,
      categoryName,
      name: template.name,
      description: '',
      price: template.price,
      sku: template.sku || null,
      image: template.image || null,
      isActive: true,
      createdAt: new Date().toISOString(),
    };
  });
}

// Reset counters (call before seeding to ensure clean state)
export function resetSeedCounters() {
  _prodCodeCounter = 0;
}
