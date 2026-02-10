import { v4 as uuidv4 } from 'uuid';

export const seedCategories = [
  {
    id: uuidv4(),
    name: 'Electrical',
    description: 'Electrical supplies and equipment',
    image: 'https://images.unsplash.com/photo-1621905251918-48416bd8575a?w=400',
    isActive: true,
    createdAt: new Date().toISOString()
  },
  {
    id: uuidv4(),
    name: 'Furniture',
    description: 'Office and home furniture',
    image: 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=400',
    isActive: true,
    createdAt: new Date().toISOString()
  },
  {
    id: uuidv4(),
    name: 'Inverter',
    description: 'Power inverters and UPS systems',
    image: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400',
    isActive: true,
    createdAt: new Date().toISOString()
  },
  {
    id: uuidv4(),
    name: 'Cooler',
    description: 'Air coolers and cooling solutions',
    image: 'https://images.unsplash.com/photo-1585771724684-38269d6639fd?w=400',
    isActive: true,
    createdAt: new Date().toISOString()
  }
];

export function generateSubcategories(categoryId, categoryName) {
  const subcategoriesMap = {
    'Electrical': ['FLS', 'LMS', 'Pole Set', 'LED Bulb', 'Flood Light', 'Wire'],
    'Furniture': ['Office Chair', 'Office Desk', 'Cabinet', 'Sofa', 'Table', 'Rack'],
    'Inverter': ['Home UPS', 'Solar Inverter', 'Industrial UPS', 'Battery', 'Charger', 'Controller'],
    'Cooler': ['Desert Cooler', 'Personal Cooler', 'Tower Cooler', 'Window Cooler', 'Commercial Cooler', 'Cooler Parts']
  };

  const subcats = subcategoriesMap[categoryName] || [];
  return subcats.map(name => ({
    id: uuidv4(),
    categoryId,
    name,
    description: `${name} products`,
    isActive: true,
    createdAt: new Date().toISOString()
  }));
}

export function generateProducts(subcategoryId, subcategoryName) {
  const variantData = [
    { name: 'LSD', desc: 'Light Standard Duty - Ideal for light usage and basic applications', image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400' },
    { name: 'LOD', desc: 'Light Occasional Duty - Perfect for occasional use with moderate load', image: 'https://images.unsplash.com/photo-1583394838336-acd977736f90?w=400' },
    { name: 'MSD', desc: 'Medium Standard Duty - Balanced performance for regular use', image: 'https://images.unsplash.com/photo-1484704849700-f032a568e944?w=400' },
    { name: 'HSD', desc: 'Heavy Standard Duty - Built for demanding applications', image: 'https://images.unsplash.com/photo-1572569511254-d8f925fe2cbb?w=400' },
    { name: 'HDD', desc: 'Heavy Duty Deluxe - Premium quality for industrial applications', image: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400' }
  ];
  const products = [];
  
  for (let i = 1; i <= 3; i++) {
    const productId = uuidv4();
    const basePrice = Math.floor(Math.random() * 5000) + 500;
    
    products.push({
      id: productId,
      subcategoryId,
      name: `${subcategoryName} Product ${i}`,
      description: `High quality ${subcategoryName.toLowerCase()} product with excellent durability`,
      image: `https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400`,
      variants: variantData.map((v, idx) => ({
        id: uuidv4(),
        name: v.name,
        description: v.desc,
        image: v.image,
        price: basePrice + (idx * 200),
        stock: Math.floor(Math.random() * 100) + 10
      })),
      isActive: true,
      createdAt: new Date().toISOString()
    });
  }
  
  return products;
}
