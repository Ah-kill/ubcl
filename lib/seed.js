import { v4 as uuidv4 } from 'uuid';

// ─── Categories ──────────────────────────────────────────────────────────────

export const seedCategories = [
  { id: uuidv4(), code: 'CAT-001', name: 'Food & Beverages', icon: '🍱', image: 'https://images.unsplash.com/photo-1606787366850-de6330128bfc?w=400&h=300&fit=crop', isActive: true, createdAt: new Date().toISOString() },
  { id: uuidv4(), code: 'CAT-002', name: 'Household Products', icon: '🧹', image: 'https://images.unsplash.com/photo-1585421514284-efb74c2b69ba?w=400&h=300&fit=crop', isActive: true, createdAt: new Date().toISOString() },
  { id: uuidv4(), code: 'CAT-003', name: 'Personal Care', icon: '🧴', image: 'https://images.unsplash.com/photo-1556228578-0d85b1a4d571?w=400&h=300&fit=crop', isActive: true, createdAt: new Date().toISOString() },
  { id: uuidv4(), code: 'CAT-004', name: 'Stationery & Office', icon: '📝', image: 'https://images.unsplash.com/photo-1586281380349-632531db7ed4?w=400&h=300&fit=crop', isActive: true, createdAt: new Date().toISOString() },
  { id: uuidv4(), code: 'CAT-005', name: 'Electronics & Accessories', icon: '🔌', image: 'https://images.unsplash.com/photo-1518770660439-4636190af475?w=400&h=300&fit=crop', isActive: true, createdAt: new Date().toISOString() },
];

// ─── Subcategory templates per category ──────────────────────────────────────

const subcategoryMap = {
  'Food & Beverages': ['Dairy Products', 'Beverages', 'Snacks & Dry Goods'],
  'Household Products': ['Cleaning Supplies', 'Laundry & Fabric Care', 'Kitchen Essentials'],
  'Personal Care': ['Hair Care', 'Skin Care', 'Oral Hygiene'],
  'Stationery & Office': ['Pens & Pencils', 'Paper & Notebooks', 'Desk Accessories'],
  'Electronics & Accessories': ['Cables & Chargers', 'Storage Devices', 'Batteries & Power'],
};

// ─── Product templates per subcategory ───────────────────────────────────────

const productMap = {
  'Dairy Products': [
    { name: 'Full Cream Milk', variants: [{ name: '500ml', price: 45, unit: 'bottle' }, { name: '1L', price: 85, unit: 'bottle' }, { name: '5L', price: 380, unit: 'can' }] },
    { name: 'Salted Butter', variants: [{ name: '100g', price: 55, unit: 'pack' }, { name: '250g', price: 120, unit: 'pack' }, { name: '500g', price: 220, unit: 'block' }] },
    { name: 'Plain Yoghurt', variants: [{ name: '200g', price: 35, unit: 'cup' }, { name: '500g', price: 75, unit: 'tub' }, { name: '1kg', price: 140, unit: 'tub' }] },
    { name: 'Cheddar Cheese', variants: [{ name: '200g', price: 95, unit: 'block' }, { name: '500g', price: 220, unit: 'block' }, { name: '1kg', price: 420, unit: 'block' }] },
  ],
  'Beverages': [
    { name: 'Mineral Water', variants: [{ name: '500ml x12', price: 120, unit: 'case' }, { name: '1.5L x6', price: 150, unit: 'case' }, { name: '5L', price: 65, unit: 'bottle' }] },
    { name: 'Orange Juice', variants: [{ name: '250ml', price: 28, unit: 'carton' }, { name: '1L', price: 85, unit: 'carton' }, { name: '2L', price: 155, unit: 'bottle' }] },
    { name: 'Black Tea Bags', variants: [{ name: '25 bags', price: 55, unit: 'box' }, { name: '100 bags', price: 195, unit: 'box' }, { name: '500 bags', price: 880, unit: 'box' }] },
    { name: 'Instant Coffee', variants: [{ name: '50g', price: 75, unit: 'jar' }, { name: '200g', price: 265, unit: 'jar' }, { name: '500g', price: 620, unit: 'jar' }] },
  ],
  'Snacks & Dry Goods': [
    { name: 'Basmati Rice', variants: [{ name: '1kg', price: 65, unit: 'bag' }, { name: '5kg', price: 295, unit: 'bag' }, { name: '25kg', price: 1350, unit: 'sack' }] },
    { name: 'Wheat Flour', variants: [{ name: '1kg', price: 45, unit: 'bag' }, { name: '5kg', price: 200, unit: 'bag' }, { name: '10kg', price: 385, unit: 'bag' }] },
    { name: 'Mixed Nuts', variants: [{ name: '200g', price: 125, unit: 'pack' }, { name: '500g', price: 290, unit: 'pack' }, { name: '1kg', price: 550, unit: 'bag' }] },
    { name: 'Cooking Oil', variants: [{ name: '1L', price: 95, unit: 'bottle' }, { name: '2L', price: 175, unit: 'bottle' }, { name: '5L', price: 420, unit: 'can' }] },
  ],
  'Cleaning Supplies': [
    { name: 'Multi-Surface Cleaner', variants: [{ name: '500ml', price: 55, unit: 'bottle' }, { name: '1L', price: 95, unit: 'bottle' }, { name: '5L', price: 380, unit: 'can' }] },
    { name: 'Dishwashing Liquid', variants: [{ name: '500ml', price: 45, unit: 'bottle' }, { name: '1L', price: 80, unit: 'bottle' }, { name: '5L', price: 320, unit: 'can' }] },
    { name: 'Microfiber Cloths', variants: [{ name: '5-pack', price: 85, unit: 'pack' }, { name: '10-pack', price: 155, unit: 'pack' }, { name: '20-pack', price: 290, unit: 'pack' }] },
    { name: 'Floor Mop', variants: [{ name: 'Standard', price: 145, unit: 'unit' }, { name: 'Heavy Duty', price: 245, unit: 'unit' }, { name: 'Spin Mop Set', price: 495, unit: 'set' }] },
  ],
  'Laundry & Fabric Care': [
    { name: 'Washing Powder', variants: [{ name: '1kg', price: 75, unit: 'box' }, { name: '3kg', price: 195, unit: 'box' }, { name: '10kg', price: 580, unit: 'drum' }] },
    { name: 'Fabric Softener', variants: [{ name: '500ml', price: 55, unit: 'bottle' }, { name: '1L', price: 95, unit: 'bottle' }, { name: '3L', price: 260, unit: 'can' }] },
    { name: 'Stain Remover Spray', variants: [{ name: '300ml', price: 65, unit: 'bottle' }, { name: '500ml', price: 95, unit: 'bottle' }, { name: '1L', price: 170, unit: 'bottle' }] },
    { name: 'Laundry Bags', variants: [{ name: 'Small (30x40)', price: 35, unit: 'unit' }, { name: 'Medium (40x50)', price: 55, unit: 'unit' }, { name: 'Large (50x70)', price: 75, unit: 'unit' }] },
  ],
  'Kitchen Essentials': [
    { name: 'Cling Wrap', variants: [{ name: '30m', price: 35, unit: 'roll' }, { name: '100m', price: 95, unit: 'roll' }, { name: '300m', price: 250, unit: 'roll' }] },
    { name: 'Aluminium Foil', variants: [{ name: '10m', price: 45, unit: 'roll' }, { name: '30m', price: 110, unit: 'roll' }, { name: '100m', price: 320, unit: 'roll' }] },
    { name: 'Zip-lock Bags', variants: [{ name: 'Small x50', price: 55, unit: 'pack' }, { name: 'Medium x50', price: 75, unit: 'pack' }, { name: 'Large x25', price: 65, unit: 'pack' }] },
    { name: 'Paper Towels', variants: [{ name: '2-roll pack', price: 45, unit: 'pack' }, { name: '6-roll pack', price: 125, unit: 'pack' }, { name: '12-roll pack', price: 235, unit: 'pack' }] },
  ],
  'Hair Care': [
    { name: 'Shampoo', variants: [{ name: '200ml', price: 65, unit: 'bottle' }, { name: '400ml', price: 115, unit: 'bottle' }, { name: '1L pump', price: 245, unit: 'bottle' }] },
    { name: 'Conditioner', variants: [{ name: '200ml', price: 75, unit: 'bottle' }, { name: '400ml', price: 130, unit: 'bottle' }, { name: '1L pump', price: 265, unit: 'bottle' }] },
    { name: 'Hair Gel', variants: [{ name: '150ml', price: 55, unit: 'tube' }, { name: '300ml', price: 95, unit: 'jar' }, { name: '500ml', price: 145, unit: 'jar' }] },
    { name: 'Hair Oil', variants: [{ name: '100ml', price: 85, unit: 'bottle' }, { name: '200ml', price: 155, unit: 'bottle' }, { name: '500ml', price: 350, unit: 'bottle' }] },
  ],
  'Skin Care': [
    { name: 'Moisturising Lotion', variants: [{ name: '200ml', price: 95, unit: 'bottle' }, { name: '400ml', price: 175, unit: 'pump' }, { name: '1L', price: 385, unit: 'pump' }] },
    { name: 'Hand Wash', variants: [{ name: '250ml', price: 55, unit: 'bottle' }, { name: '500ml pump', price: 95, unit: 'bottle' }, { name: '1L refill', price: 165, unit: 'pouch' }] },
    { name: 'Sunscreen SPF50', variants: [{ name: '50ml', price: 125, unit: 'tube' }, { name: '100ml', price: 220, unit: 'tube' }, { name: '200ml', price: 395, unit: 'bottle' }] },
    { name: 'Facial Wipes', variants: [{ name: '20-pack', price: 45, unit: 'pack' }, { name: '50-pack', price: 95, unit: 'pack' }, { name: '100-pack', price: 175, unit: 'pack' }] },
  ],
  'Oral Hygiene': [
    { name: 'Toothpaste', variants: [{ name: '75ml', price: 35, unit: 'tube' }, { name: '150ml', price: 60, unit: 'tube' }, { name: '250ml', price: 95, unit: 'tube' }] },
    { name: 'Toothbrush', variants: [{ name: 'Soft', price: 25, unit: 'unit' }, { name: 'Medium', price: 25, unit: 'unit' }, { name: '4-pack', price: 85, unit: 'pack' }] },
    { name: 'Mouthwash', variants: [{ name: '250ml', price: 65, unit: 'bottle' }, { name: '500ml', price: 115, unit: 'bottle' }, { name: '1L', price: 195, unit: 'bottle' }] },
    { name: 'Dental Floss', variants: [{ name: '30m', price: 35, unit: 'unit' }, { name: '50m', price: 55, unit: 'unit' }, { name: '3-pack', price: 120, unit: 'pack' }] },
  ],
  'Pens & Pencils': [
    { name: 'Ballpoint Pens', variants: [{ name: '10-pack blue', price: 45, unit: 'pack' }, { name: '10-pack black', price: 45, unit: 'pack' }, { name: '50-pack mixed', price: 185, unit: 'box' }] },
    { name: 'HB Pencils', variants: [{ name: '12-pack', price: 55, unit: 'pack' }, { name: '24-pack', price: 95, unit: 'pack' }, { name: '72-pack', price: 255, unit: 'box' }] },
    { name: 'Permanent Markers', variants: [{ name: '4-pack', price: 65, unit: 'pack' }, { name: '10-pack', price: 145, unit: 'pack' }, { name: '30-pack', price: 395, unit: 'box' }] },
    { name: 'Highlighters', variants: [{ name: '5-pack', price: 55, unit: 'pack' }, { name: '10-pack', price: 95, unit: 'pack' }, { name: '20-pack', price: 175, unit: 'pack' }] },
  ],
  'Paper & Notebooks': [
    { name: 'A4 Copy Paper', variants: [{ name: '100 sheets', price: 35, unit: 'pack' }, { name: '500 sheets (1 ream)', price: 145, unit: 'ream' }, { name: '2500 sheets (5 reams)', price: 680, unit: 'box' }] },
    { name: 'Spiral Notebook A5', variants: [{ name: '100 pages', price: 55, unit: 'unit' }, { name: '200 pages', price: 95, unit: 'unit' }, { name: '5-pack', price: 265, unit: 'pack' }] },
    { name: 'Sticky Notes', variants: [{ name: '100 sheets 75x75', price: 35, unit: 'pad' }, { name: '4-colour pack', price: 95, unit: 'pack' }, { name: '12-pad value pack', price: 245, unit: 'pack' }] },
    { name: 'Index Cards', variants: [{ name: '100-pack', price: 45, unit: 'pack' }, { name: '200-pack', price: 75, unit: 'pack' }, { name: '500-pack', price: 165, unit: 'pack' }] },
  ],
  'Desk Accessories': [
    { name: 'Stapler', variants: [{ name: 'Mini (26/6)', price: 85, unit: 'unit' }, { name: 'Standard (24/6)', price: 145, unit: 'unit' }, { name: 'Heavy Duty', price: 295, unit: 'unit' }] },
    { name: 'Staples', variants: [{ name: '26/6 x1000', price: 35, unit: 'box' }, { name: '24/6 x1000', price: 35, unit: 'box' }, { name: '24/6 x5000', price: 145, unit: 'box' }] },
    { name: 'Tape Dispenser + 3 Rolls', variants: [{ name: 'Small', price: 75, unit: 'set' }, { name: 'Medium', price: 115, unit: 'set' }, { name: 'Heavy Duty', price: 195, unit: 'set' }] },
    { name: 'Scissors', variants: [{ name: '17cm', price: 45, unit: 'unit' }, { name: '21cm', price: 65, unit: 'unit' }, { name: '3-pack', price: 145, unit: 'pack' }] },
  ],
  'Cables & Chargers': [
    { name: 'USB-C Cable', variants: [{ name: '1m', price: 95, unit: 'unit' }, { name: '2m', price: 145, unit: 'unit' }, { name: '3-pack 1m', price: 245, unit: 'pack' }] },
    { name: 'Wall Charger 65W', variants: [{ name: 'Single port', price: 195, unit: 'unit' }, { name: 'Dual port', price: 295, unit: 'unit' }, { name: 'GaN 3-port', price: 495, unit: 'unit' }] },
    { name: 'Extension Cord', variants: [{ name: '3 outlets 1.8m', price: 145, unit: 'unit' }, { name: '4 outlets + USB 3m', price: 265, unit: 'unit' }, { name: '6 outlets + surge 5m', price: 445, unit: 'unit' }] },
    { name: 'HDMI Cable', variants: [{ name: '1.5m 4K', price: 125, unit: 'unit' }, { name: '3m 4K', price: 195, unit: 'unit' }, { name: '5m 4K', price: 295, unit: 'unit' }] },
  ],
  'Storage Devices': [
    { name: 'USB Flash Drive', variants: [{ name: '16GB', price: 145, unit: 'unit' }, { name: '32GB', price: 195, unit: 'unit' }, { name: '64GB', price: 295, unit: 'unit' }] },
    { name: 'External Hard Drive 1TB', variants: [{ name: 'USB 3.0', price: 895, unit: 'unit' }, { name: 'USB-C', price: 995, unit: 'unit' }, { name: 'SSD portable', price: 1495, unit: 'unit' }] },
    { name: 'MicroSD Card', variants: [{ name: '32GB Class 10', price: 145, unit: 'unit' }, { name: '64GB UHS-I', price: 225, unit: 'unit' }, { name: '128GB UHS-I', price: 395, unit: 'unit' }] },
    { name: 'SD Card', variants: [{ name: '32GB', price: 165, unit: 'unit' }, { name: '64GB', price: 265, unit: 'unit' }, { name: '128GB', price: 445, unit: 'unit' }] },
  ],
  'Batteries & Power': [
    { name: 'AA Batteries', variants: [{ name: '4-pack', price: 55, unit: 'pack' }, { name: '8-pack', price: 95, unit: 'pack' }, { name: '20-pack', price: 215, unit: 'pack' }] },
    { name: 'AAA Batteries', variants: [{ name: '4-pack', price: 55, unit: 'pack' }, { name: '8-pack', price: 95, unit: 'pack' }, { name: '20-pack', price: 215, unit: 'pack' }] },
    { name: 'Rechargeable AA + Charger', variants: [{ name: '4-pack + charger', price: 295, unit: 'set' }, { name: '8-pack + charger', price: 495, unit: 'set' }, { name: 'Pro charger only', price: 395, unit: 'unit' }] },
    { name: 'Portable Power Bank', variants: [{ name: '10000mAh', price: 495, unit: 'unit' }, { name: '20000mAh', price: 795, unit: 'unit' }, { name: '30000mAh', price: 1195, unit: 'unit' }] },
  ],
};

// ─── Generators ──────────────────────────────────────────────────────────────

// Subcategory images
const subcategoryImageMap = {
  'Dairy Products': 'https://images.unsplash.com/photo-1628088062854-d1870b4553da?w=400&h=300&fit=crop',
  'Beverages': 'https://images.unsplash.com/photo-1544145945-f90425340c7e?w=400&h=300&fit=crop',
  'Snacks & Dry Goods': 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=400&h=300&fit=crop',
  'Cleaning Supplies': 'https://images.unsplash.com/photo-1585421514284-efb74c2b69ba?w=400&h=300&fit=crop',
  'Laundry & Fabric Care': 'https://images.unsplash.com/photo-1582735689369-4fe89db7114c?w=400&h=300&fit=crop',
  'Kitchen Essentials': 'https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=400&h=300&fit=crop',
  'Hair Care': 'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=400&h=300&fit=crop',
  'Skin Care': 'https://images.unsplash.com/photo-1556228578-0d85b1a4d571?w=400&h=300&fit=crop',
  'Oral Hygiene': 'https://images.unsplash.com/photo-1559671299-7f5b3e5d5492?w=400&h=300&fit=crop',
  'Pens & Pencils': 'https://images.unsplash.com/photo-1513542789411-b6a5d4f31634?w=400&h=300&fit=crop',
  'Paper & Notebooks': 'https://images.unsplash.com/photo-1531346878377-a5be20888e57?w=400&h=300&fit=crop',
  'Desk Accessories': 'https://images.unsplash.com/photo-1586281380349-632531db7ed4?w=400&h=300&fit=crop',
  'Cables & Chargers': 'https://images.unsplash.com/photo-1558618666-fcd25c85f82e?w=400&h=300&fit=crop',
  'Storage Devices': 'https://images.unsplash.com/photo-1597872200969-2b65d56bd16b?w=400&h=300&fit=crop',
  'Batteries & Power': 'https://images.unsplash.com/photo-1619641805634-98e5c7f040ec?w=400&h=300&fit=crop',
};

// Track subcategory code counter during generation
let _subCodeCounter = 0;
export function generateSubcategories(categoryId, categoryName) {
  const names = subcategoryMap[categoryName] || [];
  return names.map(name => {
    _subCodeCounter++;
    return {
      id: uuidv4(),
      code: `SUB-${String(_subCodeCounter).padStart(3, '0')}`,
      categoryId,
      categoryName,
      name,
      image: subcategoryImageMap[name] || 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400&h=300&fit=crop',
      isActive: true,
      createdAt: new Date().toISOString(),
    };
  });
}

// Generic product images by subcategory
const productImageMap = {
  'Dairy Products': 'https://images.unsplash.com/photo-1628088062854-d1870b4553da?w=400&h=300&fit=crop',
  'Beverages': 'https://images.unsplash.com/photo-1544145945-f90425340c7e?w=400&h=300&fit=crop',
  'Snacks & Dry Goods': 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=400&h=300&fit=crop',
  'Cleaning Supplies': 'https://images.unsplash.com/photo-1585421514284-efb74c2b69ba?w=400&h=300&fit=crop',
  'Laundry & Fabric Care': 'https://images.unsplash.com/photo-1582735689369-4fe89db7114c?w=400&h=300&fit=crop',
  'Kitchen Essentials': 'https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=400&h=300&fit=crop',
  'Hair Care': 'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=400&h=300&fit=crop',
  'Skin Care': 'https://images.unsplash.com/photo-1556228578-0d85b1a4d571?w=400&h=300&fit=crop',
  'Oral Hygiene': 'https://images.unsplash.com/photo-1559671299-7f5b3e5d5492?w=400&h=300&fit=crop',
  'Pens & Pencils': 'https://images.unsplash.com/photo-1513542789411-b6a5d4f31634?w=400&h=300&fit=crop',
  'Paper & Notebooks': 'https://images.unsplash.com/photo-1531346878377-a5be20888e57?w=400&h=300&fit=crop',
  'Desk Accessories': 'https://images.unsplash.com/photo-1586281380349-632531db7ed4?w=400&h=300&fit=crop',
  'Cables & Chargers': 'https://images.unsplash.com/photo-1558618666-fcd25c85f82e?w=400&h=300&fit=crop',
  'Storage Devices': 'https://images.unsplash.com/photo-1597872200969-2b65d56bd16b?w=400&h=300&fit=crop',
  'Batteries & Power': 'https://images.unsplash.com/photo-1619641805634-98e5c7f040ec?w=400&h=300&fit=crop',
};

// Track product and variant code counters during generation
let _prodCodeCounter = 0;
let _varCodeCounter = 0;
export function generateProducts(subcategoryId, subcategoryName) {
  const templates = productMap[subcategoryName] || [];
  const fallbackImage = productImageMap[subcategoryName] || 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400&h=300&fit=crop';
  return templates.map(template => {
    _prodCodeCounter++;
    return {
      id: uuidv4(),
      code: `PRD-${String(_prodCodeCounter).padStart(3, '0')}`,
      subcategoryId,
      subcategoryName,
      name: template.name,
      image: fallbackImage,
      variants: template.variants.map(v => {
        _varCodeCounter++;
        return { ...v, code: `VAR-${String(_varCodeCounter).padStart(3, '0')}`, id: uuidv4() };
      }),
      isActive: true,
      createdAt: new Date().toISOString(),
    };
  });
}

// Reset counters (call before seeding to ensure clean state)
export function resetSeedCounters() {
  _subCodeCounter = 0;
  _prodCodeCounter = 0;
  _varCodeCounter = 0;
}
