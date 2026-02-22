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

// ─── Product templates per subcategory (new multi-dimensional variant schema) ─

// Helper: build variants from a 1D attribute (simple size/quantity variants)
const size1D = (attrName, items) => ({
  attributes: [{ name: attrName, values: items.map(i => i.value) }],
  variants: items.map(i => ({ combination: { [attrName]: i.value }, price: i.price, sku: i.sku || null, image: null })),
});

// Helper: build variants from 2 attributes (full permutations provided explicitly)
const size2D = (attr1, attr2, combos) => ({
  attributes: [
    { name: attr1.name, values: attr1.values },
    { name: attr2.name, values: attr2.values },
  ],
  variants: combos.map(c => ({
    combination: { [attr1.name]: c[0], [attr2.name]: c[1] },
    price: c[2],
    sku: c[3] || null,
    image: null,
  })),
});

const productMap = {
  'Dairy Products': [
    {
      name: 'Full Cream Milk',
      ...size1D('Size', [
        { value: '500ml', price: 45 },
        { value: '1L', price: 85 },
        { value: '5L', price: 380 },
      ]),
    },
    {
      name: 'Salted Butter',
      // 2D: Size × Type — not all combinations available (unsalted not in 500g)
      ...size2D(
        { name: 'Size', values: ['100g', '250g', '500g'] },
        { name: 'Type', values: ['Salted', 'Unsalted'] },
        [
          ['100g', 'Salted', 55], ['100g', 'Unsalted', 58],
          ['250g', 'Salted', 120], ['250g', 'Unsalted', 125],
          ['500g', 'Salted', 220], // 500g Unsalted intentionally missing → unclickable
        ]
      ),
    },
    {
      name: 'Plain Yoghurt',
      ...size1D('Size', [
        { value: '200g', price: 35 },
        { value: '500g', price: 75 },
        { value: '1kg', price: 140 },
      ]),
    },
    {
      name: 'Cheddar Cheese',
      ...size1D('Size', [
        { value: '200g', price: 95 },
        { value: '500g', price: 220 },
        { value: '1kg', price: 420 },
      ]),
    },
  ],
  'Beverages': [
    {
      name: 'Mineral Water',
      ...size1D('Pack', [
        { value: '500ml ×12', price: 120 },
        { value: '1.5L ×6', price: 150 },
        { value: '5L', price: 65 },
      ]),
    },
    {
      name: 'Orange Juice',
      ...size1D('Size', [
        { value: '250ml', price: 28 },
        { value: '1L', price: 85 },
        { value: '2L', price: 155 },
      ]),
    },
    {
      name: 'Black Tea Bags',
      // 2D: Count × Brand — some combos missing
      ...size2D(
        { name: 'Count', values: ['25 bags', '100 bags', '500 bags'] },
        { name: 'Brand', values: ['Brooke Bond', 'Lipton'] },
        [
          ['25 bags', 'Brooke Bond', 55], ['25 bags', 'Lipton', 58],
          ['100 bags', 'Brooke Bond', 195], ['100 bags', 'Lipton', 205],
          ['500 bags', 'Brooke Bond', 880], // Lipton 500 bags missing
        ]
      ),
    },
    {
      name: 'Instant Coffee',
      ...size1D('Size', [
        { value: '50g', price: 75 },
        { value: '200g', price: 265 },
        { value: '500g', price: 620 },
      ]),
    },
  ],
  'Snacks & Dry Goods': [
    {
      name: 'Basmati Rice',
      ...size1D('Weight', [
        { value: '1kg', price: 65 },
        { value: '5kg', price: 295 },
        { value: '25kg', price: 1350 },
      ]),
    },
    {
      name: 'Wheat Flour',
      ...size1D('Weight', [
        { value: '1kg', price: 45 },
        { value: '5kg', price: 200 },
        { value: '10kg', price: 385 },
      ]),
    },
    {
      name: 'Mixed Nuts',
      ...size1D('Weight', [
        { value: '200g', price: 125 },
        { value: '500g', price: 290 },
        { value: '1kg', price: 550 },
      ]),
    },
    {
      name: 'Cooking Oil',
      // 2D: Volume × Type
      ...size2D(
        { name: 'Volume', values: ['1L', '2L', '5L'] },
        { name: 'Type', values: ['Sunflower', 'Groundnut', 'Olive'] },
        [
          ['1L', 'Sunflower', 95], ['1L', 'Groundnut', 110], ['1L', 'Olive', 320],
          ['2L', 'Sunflower', 175], ['2L', 'Groundnut', 205],
          ['5L', 'Sunflower', 420], ['5L', 'Groundnut', 490],
          // Olive only available in 1L
        ]
      ),
    },
  ],
  'Cleaning Supplies': [
    {
      name: 'Multi-Surface Cleaner',
      ...size1D('Size', [
        { value: '500ml', price: 55 },
        { value: '1L', price: 95 },
        { value: '5L', price: 380 },
      ]),
    },
    {
      name: 'Dishwashing Liquid',
      ...size1D('Size', [
        { value: '500ml', price: 45 },
        { value: '1L', price: 80 },
        { value: '5L', price: 320 },
      ]),
    },
    {
      name: 'Microfiber Cloths',
      ...size1D('Pack', [
        { value: '5-pack', price: 85 },
        { value: '10-pack', price: 155 },
        { value: '20-pack', price: 290 },
      ]),
    },
    {
      name: 'Floor Mop',
      ...size1D('Type', [
        { value: 'Standard', price: 145 },
        { value: 'Heavy Duty', price: 245 },
        { value: 'Spin Mop Set', price: 495 },
      ]),
    },
  ],
  'Laundry & Fabric Care': [
    {
      name: 'Washing Powder',
      ...size1D('Weight', [
        { value: '1kg', price: 75 },
        { value: '3kg', price: 195 },
        { value: '10kg', price: 580 },
      ]),
    },
    {
      name: 'Fabric Softener',
      ...size1D('Size', [
        { value: '500ml', price: 55 },
        { value: '1L', price: 95 },
        { value: '3L', price: 260 },
      ]),
    },
    {
      name: 'Stain Remover Spray',
      ...size1D('Size', [
        { value: '300ml', price: 65 },
        { value: '500ml', price: 95 },
        { value: '1L', price: 170 },
      ]),
    },
    {
      name: 'Laundry Bags',
      ...size1D('Size', [
        { value: 'Small (30×40)', price: 35 },
        { value: 'Medium (40×50)', price: 55 },
        { value: 'Large (50×70)', price: 75 },
      ]),
    },
  ],
  'Kitchen Essentials': [
    {
      name: 'Cling Wrap',
      ...size1D('Length', [
        { value: '30m', price: 35 },
        { value: '100m', price: 95 },
        { value: '300m', price: 250 },
      ]),
    },
    {
      name: 'Aluminium Foil',
      ...size1D('Length', [
        { value: '10m', price: 45 },
        { value: '30m', price: 110 },
        { value: '100m', price: 320 },
      ]),
    },
    {
      name: 'Zip-lock Bags',
      ...size1D('Size', [
        { value: 'Small ×50', price: 55 },
        { value: 'Medium ×50', price: 75 },
        { value: 'Large ×25', price: 65 },
      ]),
    },
    {
      name: 'Paper Towels',
      ...size1D('Pack', [
        { value: '2-roll pack', price: 45 },
        { value: '6-roll pack', price: 125 },
        { value: '12-roll pack', price: 235 },
      ]),
    },
  ],
  'Hair Care': [
    {
      name: 'Shampoo',
      // 2D: Size × Hair Type — not all sizes have all types
      ...size2D(
        { name: 'Size', values: ['200ml', '400ml', '1L'] },
        { name: 'Hair Type', values: ['Normal', 'Dandruff', 'Oily'] },
        [
          ['200ml', 'Normal', 65], ['200ml', 'Dandruff', 70], ['200ml', 'Oily', 68],
          ['400ml', 'Normal', 115], ['400ml', 'Dandruff', 125], ['400ml', 'Oily', 118],
          ['1L', 'Normal', 245], ['1L', 'Dandruff', 265],
          // 1L Oily intentionally missing
        ]
      ),
    },
    {
      name: 'Conditioner',
      ...size1D('Size', [
        { value: '200ml', price: 75 },
        { value: '400ml', price: 130 },
        { value: '1L', price: 265 },
      ]),
    },
    {
      name: 'Hair Gel',
      ...size1D('Size', [
        { value: '150ml', price: 55 },
        { value: '300ml', price: 95 },
        { value: '500ml', price: 145 },
      ]),
    },
    {
      name: 'Hair Oil',
      ...size1D('Size', [
        { value: '100ml', price: 85 },
        { value: '200ml', price: 155 },
        { value: '500ml', price: 350 },
      ]),
    },
  ],
  'Skin Care': [
    {
      name: 'Moisturising Lotion',
      ...size1D('Size', [
        { value: '200ml', price: 95 },
        { value: '400ml', price: 175 },
        { value: '1L', price: 385 },
      ]),
    },
    {
      name: 'Hand Wash',
      ...size1D('Size', [
        { value: '250ml', price: 55 },
        { value: '500ml pump', price: 95 },
        { value: '1L refill', price: 165 },
      ]),
    },
    {
      name: 'Sunscreen SPF50',
      ...size1D('Size', [
        { value: '50ml', price: 125 },
        { value: '100ml', price: 220 },
        { value: '200ml', price: 395 },
      ]),
    },
    {
      name: 'Facial Wipes',
      ...size1D('Count', [
        { value: '20-pack', price: 45 },
        { value: '50-pack', price: 95 },
        { value: '100-pack', price: 175 },
      ]),
    },
  ],
  'Oral Hygiene': [
    {
      name: 'Toothpaste',
      ...size1D('Size', [
        { value: '75ml', price: 35 },
        { value: '150ml', price: 60 },
        { value: '250ml', price: 95 },
      ]),
    },
    {
      name: 'Toothbrush',
      // 2D: Bristle × Count — some combos missing
      ...size2D(
        { name: 'Bristle', values: ['Soft', 'Medium', 'Hard'] },
        { name: 'Pack', values: ['Single', '4-pack'] },
        [
          ['Soft', 'Single', 25], ['Soft', '4-pack', 85],
          ['Medium', 'Single', 25], ['Medium', '4-pack', 85],
          ['Hard', 'Single', 25],
          // Hard 4-pack intentionally missing
        ]
      ),
    },
    {
      name: 'Mouthwash',
      ...size1D('Size', [
        { value: '250ml', price: 65 },
        { value: '500ml', price: 115 },
        { value: '1L', price: 195 },
      ]),
    },
    {
      name: 'Dental Floss',
      ...size1D('Length', [
        { value: '30m', price: 35 },
        { value: '50m', price: 55 },
        { value: '3-pack', price: 120 },
      ]),
    },
  ],
  'Pens & Pencils': [
    {
      name: 'Ballpoint Pens',
      // 2D: Count × Colour
      ...size2D(
        { name: 'Count', values: ['10-pack', '50-pack'] },
        { name: 'Colour', values: ['Blue', 'Black', 'Red'] },
        [
          ['10-pack', 'Blue', 45], ['10-pack', 'Black', 45], ['10-pack', 'Red', 45],
          ['50-pack', 'Blue', 185], ['50-pack', 'Black', 185],
          // 50-pack Red intentionally missing
        ]
      ),
    },
    {
      name: 'HB Pencils',
      ...size1D('Pack', [
        { value: '12-pack', price: 55 },
        { value: '24-pack', price: 95 },
        { value: '72-pack', price: 255 },
      ]),
    },
    {
      name: 'Permanent Markers',
      ...size1D('Pack', [
        { value: '4-pack', price: 65 },
        { value: '10-pack', price: 145 },
        { value: '30-pack', price: 395 },
      ]),
    },
    {
      name: 'Highlighters',
      ...size1D('Pack', [
        { value: '5-pack', price: 55 },
        { value: '10-pack', price: 95 },
        { value: '20-pack', price: 175 },
      ]),
    },
  ],
  'Paper & Notebooks': [
    {
      name: 'A4 Copy Paper',
      ...size1D('Quantity', [
        { value: '100 sheets', price: 35 },
        { value: '500 sheets (1 ream)', price: 145 },
        { value: '2500 sheets (5 reams)', price: 680 },
      ]),
    },
    {
      name: 'Spiral Notebook A5',
      ...size1D('Pages', [
        { value: '100 pages', price: 55 },
        { value: '200 pages', price: 95 },
        { value: '5-pack', price: 265 },
      ]),
    },
    {
      name: 'Sticky Notes',
      ...size1D('Pack', [
        { value: '100 sheets 75×75', price: 35 },
        { value: '4-colour pack', price: 95 },
        { value: '12-pad value pack', price: 245 },
      ]),
    },
    {
      name: 'Index Cards',
      ...size1D('Count', [
        { value: '100-pack', price: 45 },
        { value: '200-pack', price: 75 },
        { value: '500-pack', price: 165 },
      ]),
    },
  ],
  'Desk Accessories': [
    {
      name: 'Stapler',
      ...size1D('Type', [
        { value: 'Mini (26/6)', price: 85 },
        { value: 'Standard (24/6)', price: 145 },
        { value: 'Heavy Duty', price: 295 },
      ]),
    },
    {
      name: 'Staples',
      ...size1D('Pack', [
        { value: '26/6 ×1000', price: 35 },
        { value: '24/6 ×1000', price: 35 },
        { value: '24/6 ×5000', price: 145 },
      ]),
    },
    {
      name: 'Tape Dispenser + 3 Rolls',
      ...size1D('Type', [
        { value: 'Small', price: 75 },
        { value: 'Medium', price: 115 },
        { value: 'Heavy Duty', price: 195 },
      ]),
    },
    {
      name: 'Scissors',
      ...size1D('Size', [
        { value: '17cm', price: 45 },
        { value: '21cm', price: 65 },
        { value: '3-pack', price: 145 },
      ]),
    },
  ],
  'Cables & Chargers': [
    {
      name: 'USB-C Cable',
      // 2D: Length × Type
      ...size2D(
        { name: 'Length', values: ['1m', '2m', '3m'] },
        { name: 'Type', values: ['Standard', 'Braided'] },
        [
          ['1m', 'Standard', 95], ['1m', 'Braided', 145],
          ['2m', 'Standard', 145], ['2m', 'Braided', 195],
          ['3m', 'Standard', 195],
          // 3m Braided intentionally missing
        ]
      ),
    },
    {
      name: 'Wall Charger',
      // 2D: Wattage × Ports
      ...size2D(
        { name: 'Wattage', values: ['18W', '45W', '65W'] },
        { name: 'Ports', values: ['Single', 'Dual', 'Triple GaN'] },
        [
          ['18W', 'Single', 145], ['18W', 'Dual', 225],
          ['45W', 'Single', 195], ['45W', 'Dual', 295],
          ['65W', 'Single', 295], ['65W', 'Dual', 395], ['65W', 'Triple GaN', 595],
        ]
      ),
    },
    {
      name: 'Extension Cord',
      ...size1D('Type', [
        { value: '3 outlets 1.8m', price: 145 },
        { value: '4 outlets + USB 3m', price: 265 },
        { value: '6 outlets + surge 5m', price: 445 },
      ]),
    },
    {
      name: 'HDMI Cable',
      ...size1D('Length', [
        { value: '1.5m 4K', price: 125 },
        { value: '3m 4K', price: 195 },
        { value: '5m 4K', price: 295 },
      ]),
    },
  ],
  'Storage Devices': [
    {
      name: 'USB Flash Drive',
      // 2D: Capacity × Interface — not all combos exist
      ...size2D(
        { name: 'Capacity', values: ['16GB', '32GB', '64GB', '128GB'] },
        { name: 'Interface', values: ['USB-A', 'USB-C'] },
        [
          ['16GB', 'USB-A', 145],
          ['32GB', 'USB-A', 195], ['32GB', 'USB-C', 225],
          ['64GB', 'USB-A', 295], ['64GB', 'USB-C', 345],
          ['128GB', 'USB-A', 495], ['128GB', 'USB-C', 545],
        ]
      ),
    },
    {
      name: 'External Hard Drive',
      // 2D: Capacity × Interface
      ...size2D(
        { name: 'Capacity', values: ['500GB', '1TB', '2TB'] },
        { name: 'Interface', values: ['USB 3.0', 'USB-C', 'SSD'] },
        [
          ['500GB', 'USB 3.0', 545], ['500GB', 'USB-C', 645],
          ['1TB', 'USB 3.0', 895], ['1TB', 'USB-C', 995], ['1TB', 'SSD', 1495],
          ['2TB', 'USB 3.0', 1595], ['2TB', 'USB-C', 1795],
          // 2TB SSD intentionally missing
        ]
      ),
    },
    {
      name: 'MicroSD Card',
      ...size1D('Capacity', [
        { value: '32GB Class 10', price: 145 },
        { value: '64GB UHS-I', price: 225 },
        { value: '128GB UHS-I', price: 395 },
      ]),
    },
    {
      name: 'SD Card',
      ...size1D('Capacity', [
        { value: '32GB', price: 165 },
        { value: '64GB', price: 265 },
        { value: '128GB', price: 445 },
      ]),
    },
  ],
  'Batteries & Power': [
    {
      name: 'AA Batteries',
      ...size1D('Pack', [
        { value: '4-pack', price: 55 },
        { value: '8-pack', price: 95 },
        { value: '20-pack', price: 215 },
      ]),
    },
    {
      name: 'AAA Batteries',
      ...size1D('Pack', [
        { value: '4-pack', price: 55 },
        { value: '8-pack', price: 95 },
        { value: '20-pack', price: 215 },
      ]),
    },
    {
      name: 'Rechargeable AA + Charger',
      ...size1D('Pack', [
        { value: '4-pack + charger', price: 295 },
        { value: '8-pack + charger', price: 495 },
        { value: 'Pro charger only', price: 395 },
      ]),
    },
    {
      name: 'Portable Power Bank',
      // 2D: Capacity × Charging
      ...size2D(
        { name: 'Capacity', values: ['10000mAh', '20000mAh', '30000mAh'] },
        { name: 'Charging', values: ['Standard', 'Fast Charge'] },
        [
          ['10000mAh', 'Standard', 495], ['10000mAh', 'Fast Charge', 645],
          ['20000mAh', 'Standard', 795], ['20000mAh', 'Fast Charge', 995],
          ['30000mAh', 'Fast Charge', 1395],
          // 30000mAh Standard intentionally missing
        ]
      ),
    },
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

// Track subcategory and product code counters during generation
let _subCodeCounter = 0;
let _prodCodeCounter = 0;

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
      // New multi-dimensional variant schema
      attributes: template.attributes,
      variants: template.variants.map(v => ({
        ...v,
        id: uuidv4(),
        isActive: true,
      })),
      isActive: true,
      createdAt: new Date().toISOString(),
    };
  });
}

// Reset counters (call before seeding to ensure clean state)
export function resetSeedCounters() {
  _subCodeCounter = 0;
  _prodCodeCounter = 0;
}
