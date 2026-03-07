import { v4 as uuidv4 } from 'uuid';

// ─── Categories ──────────────────────────────────────────────────────────────

export const seedCategories = [
  { id: uuidv4(), code: 'CAT-001', name: 'Puffs', icon: '🥐', image: 'https://images.unsplash.com/photo-1565299585323-38d6b0865b47?w=400&h=300&fit=crop', isActive: true, createdAt: new Date().toISOString() },
  { id: uuidv4(), code: 'CAT-002', name: 'Breads', icon: '🍞', image: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=400&h=300&fit=crop', isActive: true, createdAt: new Date().toISOString() },
  { id: uuidv4(), code: 'CAT-003', name: 'Toast & Khari', icon: '🍞', image: 'https://images.unsplash.com/photo-1484723091739-30a097e8f929?w=400&h=300&fit=crop', isActive: true, createdAt: new Date().toISOString() },
  { id: uuidv4(), code: 'CAT-004', name: 'Sweet Bakes', icon: '🍩', image: 'https://images.unsplash.com/photo-1551024601-bec78aea704b?w=400&h=300&fit=crop', isActive: true, createdAt: new Date().toISOString() },
  { id: uuidv4(), code: 'CAT-005', name: 'Muffins', icon: '🧁', image: 'https://images.unsplash.com/photo-1607478900766-efe13248b125?w=400&h=300&fit=crop', isActive: true, createdAt: new Date().toISOString() },
  { id: uuidv4(), code: 'CAT-006', name: 'Cookies', icon: '🍪', image: 'https://images.unsplash.com/photo-1499636136210-6f4ee915583e?w=400&h=300&fit=crop', isActive: true, createdAt: new Date().toISOString() },
  { id: uuidv4(), code: 'CAT-007', name: 'Cakes', icon: '🎂', image: 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=400&h=300&fit=crop', isActive: true, createdAt: new Date().toISOString() },
  { id: uuidv4(), code: 'CAT-008', name: 'Plum Cakes', icon: '🍰', image: 'https://images.unsplash.com/photo-1563729784474-d77dbb933a9e?w=400&h=300&fit=crop', isActive: true, createdAt: new Date().toISOString() },
  { id: uuidv4(), code: 'CAT-009', name: 'Snacks', icon: '🥟', image: 'https://images.unsplash.com/photo-1555072956-7758afb20e8f?w=400&h=300&fit=crop', isActive: true, createdAt: new Date().toISOString() },
  { id: uuidv4(), code: 'CAT-010', name: 'Special Items', icon: '✨', image: 'https://images.unsplash.com/photo-1611293388250-580b08c4a145?w=400&h=300&fit=crop', isActive: true, createdAt: new Date().toISOString() },
];

// ─── Product templates per category ──────────────────────────────────────────

const PUFF_IMG = 'https://images.unsplash.com/photo-1565299585323-38d6b0865b47?w=400&h=300&fit=crop';
const BREAD_IMG = 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=400&h=300&fit=crop';
const TOAST_IMG = 'https://images.unsplash.com/photo-1484723091739-30a097e8f929?w=400&h=300&fit=crop';
const SWEET_IMG = 'https://images.unsplash.com/photo-1551024601-bec78aea704b?w=400&h=300&fit=crop';
const MUFFIN_IMG = 'https://images.unsplash.com/photo-1607478900766-efe13248b125?w=400&h=300&fit=crop';
const COOKIE_IMG = 'https://images.unsplash.com/photo-1499636136210-6f4ee915583e?w=400&h=300&fit=crop';
const CAKE_IMG = 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=400&h=300&fit=crop';
const PLUM_IMG = 'https://images.unsplash.com/photo-1563729784474-d77dbb933a9e?w=400&h=300&fit=crop';
const SNACK_IMG = 'https://images.unsplash.com/photo-1555072956-7758afb20e8f?w=400&h=300&fit=crop';
const SPECIAL_IMG = 'https://images.unsplash.com/photo-1611293388250-580b08c4a145?w=400&h=300&fit=crop';
const BROWNIE_IMG = 'https://images.unsplash.com/photo-1606313564200-e75d5e30476c?w=400&h=300&fit=crop';
const DONUT_IMG = 'https://images.unsplash.com/photo-1551024601-bec78aea704b?w=400&h=300&fit=crop';
const CREAM_IMG = 'https://images.unsplash.com/photo-1571175443880-49e1d25b2bc5?w=400&h=300&fit=crop';
const SWISS_IMG = 'https://images.unsplash.com/photo-1562440499-64c9a111f713?w=400&h=300&fit=crop';

const productMap = {
  'Puffs': [
    { name: 'Veg. Puff', description: 'Crispy pastry puff filled with spiced vegetables, baked fresh daily.', price: 12, sku: 'PUFF-VEG', image: PUFF_IMG, gstSlab: 5 },
    { name: 'Egg Puff', description: 'Flaky pastry puff with a whole boiled egg inside, lightly spiced.', price: 13, sku: 'PUFF-EGG', image: PUFF_IMG, gstSlab: 5 },
    { name: 'Full Egg Puff', description: 'Generous whole egg puff with extra filling, a customer favourite.', price: 18, sku: 'PUFF-FEGG', image: PUFF_IMG, gstSlab: 5 },
    { name: 'Paneer Puff', description: 'Golden pastry puff stuffed with seasoned cottage cheese.', price: 18, sku: 'PUFF-PNR', image: PUFF_IMG, gstSlab: 5 },
    { name: 'Chicken Puff', description: 'Buttery puff pastry filled with spiced minced chicken.', price: 18, sku: 'PUFF-CHK', image: PUFF_IMG, gstSlab: 5 },
    { name: 'Veg. Puff Roll', description: 'Rolled puff pastry with a generous spiced vegetable filling.', price: 23, sku: 'PUFF-RVEG', image: PUFF_IMG, gstSlab: 5 },
    { name: 'Paneer Puff Roll', description: 'Rolled puff pastry filled with herbed paneer masala.', price: 30, sku: 'PUFF-RPNR', image: PUFF_IMG, gstSlab: 5 },
    { name: 'Chicken Puff Roll', description: 'Crispy rolled puff with spiced chicken, great for snacking.', price: 30, sku: 'PUFF-RCHK', image: PUFF_IMG, gstSlab: 5 },
  ],

  'Breads': [
    { name: 'Burger Bun (4 Nos)', description: 'Soft sesame burger buns, pack of 4. Perfect for burgers and sliders.', price: 42, sku: 'BRD-BRGR', image: BREAD_IMG, gstSlab: 5 },
    { name: 'Hot Dog Bun (4 Nos)', description: 'Soft elongated hot dog buns, pack of 4.', price: 42, sku: 'BRD-HTDG', image: BREAD_IMG, gstSlab: 5 },
    { name: 'Pav (6 Pcs)', description: 'Soft dinner rolls (pav), pack of 6. Ideal for pav bhaji and vada pav.', price: 26, sku: 'BRD-PAV', image: BREAD_IMG, gstSlab: 5 },
    { name: 'White Pizza Base 8" (2 Nos)', description: 'Ready-to-use 8-inch white pizza bases, pack of 2.', price: 30, sku: 'BRD-WPZB8', image: BREAD_IMG, gstSlab: 5 },
    { name: 'Mini Pizza Base 4" (2 Nos)', description: 'Mini 4-inch pizza bases for personal pizzas, pack of 2.', price: 20, sku: 'BRD-MPZB4', image: BREAD_IMG, gstSlab: 5 },
    { name: 'Sheermal (2 Nos)', description: 'Traditional saffron-flavoured sweet bread, pack of 2.', price: 30, sku: 'BRD-SHML', image: BREAD_IMG, gstSlab: 5 },
    { name: 'Milk Bread 400gms', description: 'Soft and fluffy milk bread loaf, approx 400gms.', price: 30, sku: 'BRD-MLK400', image: BREAD_IMG, gstSlab: 0 },
    { name: 'Milk Bread 800gms', description: 'Large soft milk bread loaf, approx 800gms.', price: 55, sku: 'BRD-MLK800', image: BREAD_IMG, gstSlab: 0 },
    { name: 'Plain Bread 180gms', description: 'Small plain white bread loaf, approx 180gms.', price: 15, sku: 'BRD-PLN180', image: BREAD_IMG, gstSlab: 0 },
    { name: 'Plain Bread 400gms', description: 'Standard plain white bread loaf, approx 400gms.', price: 28, sku: 'BRD-PLN400', image: BREAD_IMG, gstSlab: 0 },
    { name: 'Plain Bread 800gms', description: 'Large plain white bread loaf, approx 800gms.', price: 55, sku: 'BRD-PLN800', image: BREAD_IMG, gstSlab: 0 },
    { name: 'Sandwich Bread 500gms', description: 'Pre-sliced sandwich bread loaf, approx 500gms.', price: 38, sku: 'BRD-SAND', image: BREAD_IMG, gstSlab: 0 },
    { name: 'Wheat Bread 200gms', description: 'Wholesome wheat bread, approx 200gms.', price: 20, sku: 'BRD-WHT200', image: BREAD_IMG, gstSlab: 0 },
    { name: 'Wheat Bread 400gms', description: 'Wholesome wheat bread loaf, approx 400gms.', price: 32, sku: 'BRD-WHT400', image: BREAD_IMG, gstSlab: 0 },
    { name: 'Fruit Bread 200gms', description: 'Sweet fruit bread with mixed dry fruits, approx 200gms.', price: 22, sku: 'BRD-FRT200', image: BREAD_IMG, gstSlab: 5 },
    { name: 'Fruit Bread 400gms', description: 'Generous fruit bread loaf with dry fruits, approx 400gms.', price: 34, sku: 'BRD-FRT400', image: BREAD_IMG, gstSlab: 5 },
  ],

  'Toast & Khari': [
    { name: 'Plain Toast 200gms', description: 'Crisp plain toast rusks, approx 200gms.', price: 32, sku: 'TST-PLN', image: TOAST_IMG, gstSlab: 5 },
    { name: 'Milk Toast 200gms', description: 'Lightly sweetened milk toast rusks, approx 200gms.', price: 32, sku: 'TST-MLK', image: TOAST_IMG, gstSlab: 5 },
    { name: 'Fruit Toast 200gms', description: 'Fruit-flavoured toast rusks, approx 200gms.', price: 32, sku: 'TST-FRT', image: TOAST_IMG, gstSlab: 5 },
    { name: 'Cake Rusk 250gms', description: 'Classic tea-time cake rusk, approx 250gms.', price: 65, sku: 'TST-RUSK', image: TOAST_IMG, gstSlab: 5 },
    { name: 'Bombay Khari 200gms', description: 'Flaky, buttery Bombay-style khari biscuit, 200gms.', price: 37, sku: 'KHR-BOMB200', image: TOAST_IMG, gstSlab: 5 },
    { name: 'Bombay Khari in Box', description: 'Bombay khari in a retail gift box.', price: 47, sku: 'KHR-BOMB-BOX', image: TOAST_IMG, gstSlab: 5 },
    { name: 'Tie Biscuit 200gms', description: 'Traditional tie-shaped khari biscuit, 200gms.', price: 34, sku: 'KHR-TIE200', image: TOAST_IMG, gstSlab: 5 },
    { name: 'Tie Biscuit in Box', description: 'Tie biscuit in a retail gift box.', price: 47, sku: 'KHR-TIE-BOX', image: TOAST_IMG, gstSlab: 5 },
    { name: 'Zeera Khari 200gms', description: 'Cumin-flavoured flaky khari biscuit, 200gms.', price: 37, sku: 'KHR-ZER200', image: TOAST_IMG, gstSlab: 5 },
    { name: 'Zeera Khari in Box', description: 'Zeera khari in a retail gift box.', price: 47, sku: 'KHR-ZER-BOX', image: TOAST_IMG, gstSlab: 5 },
  ],

  'Sweet Bakes': [
    { name: 'Cream Bun', description: 'Soft bun filled with light whipped cream, a classic favourite.', price: 13, sku: 'SW-CRMBUN', image: CREAM_IMG, gstSlab: 5 },
    { name: 'Cream Roll', description: 'Flaky pastry roll filled with sweet cream.', price: 13, sku: 'SW-CRMROLL', image: CREAM_IMG, gstSlab: 5 },
    { name: 'Dilkhuskh', description: 'Soft sweet bun with a lightly flavoured filling.', price: 12, sku: 'SW-DILKHSH', image: CREAM_IMG, gstSlab: 5 },
    { name: 'Dilpasand', description: 'Round sweet pastry filled with coconut and dry fruits.', price: 60, sku: 'SW-DILPSD', image: CREAM_IMG, gstSlab: 5 },
    { name: 'Kaju Dilpasand', description: 'Premium dilpasand enriched with cashew filling.', price: 130, sku: 'SW-KAJDIL', image: CREAM_IMG, gstSlab: 5 },
    { name: 'Big Dilpasand', description: 'Large-size dilpasand with rich coconut-dry fruit filling.', price: 120, sku: 'SW-BIGDIL', image: CREAM_IMG, gstSlab: 5 },
    { name: 'Donut', description: 'Soft, glazed donut — a classic tea-time treat.', price: 20, sku: 'SW-DONUT', image: DONUT_IMG, gstSlab: 5 },
    { name: 'Chocolate Donut', description: 'Soft donut dipped in rich chocolate glaze.', price: 22, sku: 'SW-CHOCDNT', image: DONUT_IMG, gstSlab: 5 },
    { name: 'Donut Topping Box (2 Nos)', description: 'Box of 2 assorted topped donuts.', price: 48, sku: 'SW-DNTBOX2', image: DONUT_IMG, gstSlab: 5 },
    { name: 'Swiss Strawberry Roll', description: 'Light sponge roll with strawberry cream filling.', price: 14, sku: 'SW-SWISSST', image: SWISS_IMG, gstSlab: 5 },
    { name: 'Swiss Chocolate Roll', description: 'Chocolate sponge roll with silky chocolate cream.', price: 14, sku: 'SW-SWISSCH', image: SWISS_IMG, gstSlab: 5 },
  ],

  'Muffins': [
    { name: 'Vanilla Muffin (6 Pcs)', description: 'Pack of 6 soft vanilla muffins, light and fluffy.', price: 49, sku: 'MUF-VAN6', image: MUFFIN_IMG, gstSlab: 5 },
    { name: 'Chocolate Muffin (6 Pcs)', description: 'Pack of 6 moist chocolate muffins.', price: 55, sku: 'MUF-CHOC6', image: MUFFIN_IMG, gstSlab: 5 },
    { name: 'Fruit Muffin (6 Pcs)', description: 'Pack of 6 fruit muffins loaded with mixed fruits.', price: 53, sku: 'MUF-FRT6', image: MUFFIN_IMG, gstSlab: 5 },
    { name: 'Cream Muffin (4 Pcs)', description: 'Pack of 4 cream-topped muffins.', price: 70, sku: 'MUF-CRM4', image: MUFFIN_IMG, gstSlab: 5 },
    { name: 'Vanilla Muffin (1 Pc)', description: 'Single soft vanilla muffin.', price: 17, sku: 'MUF-VAN1', image: MUFFIN_IMG, gstSlab: 5 },
    { name: 'Chocolate Muffin (1 Pc)', description: 'Single moist chocolate muffin.', price: 20, sku: 'MUF-CHOC1', image: MUFFIN_IMG, gstSlab: 5 },
    { name: 'Fruit Muffin (1 Pc)', description: 'Single fruit muffin with mixed dry fruits.', price: 17, sku: 'MUF-FRT1', image: MUFFIN_IMG, gstSlab: 5 },
  ],

  'Cookies': [
    { name: 'Salt Cookies (Box)', description: 'Lightly salted crisp cookies in a retail box.', price: 50, sku: 'CKY-SALT-BOX', image: COOKIE_IMG, gstSlab: 5 },
    { name: 'Salt Cookies 1kg', description: 'Bulk 1kg pack of salted crisp cookies.', price: 180, sku: 'CKY-SALT-1KG', image: COOKIE_IMG, gstSlab: 5 },
    { name: 'Fruit Cookies (Box)', description: 'Cookies loaded with mixed fruits, in a retail box.', price: 60, sku: 'CKY-FRT-BOX', image: COOKIE_IMG, gstSlab: 5 },
    { name: 'Fruit Cookies 1kg', description: 'Bulk 1kg pack of fruit cookies.', price: 210, sku: 'CKY-FRT-1KG', image: COOKIE_IMG, gstSlab: 5 },
    { name: 'Kaju Cookies (Box)', description: 'Cashew-rich cookies in a retail box.', price: 65, sku: 'CKY-KAJU-BOX', image: COOKIE_IMG, gstSlab: 5 },
    { name: 'Kaju Cookies 1kg', description: 'Bulk 1kg pack of cashew cookies.', price: 220, sku: 'CKY-KAJU-1KG', image: COOKIE_IMG, gstSlab: 5 },
    { name: 'Osmania Cookies (Box)', description: 'Classic Hyderabadi Osmania biscuits in a retail box.', price: 55, sku: 'CKY-OSM-BOX', image: COOKIE_IMG, gstSlab: 5 },
    { name: 'Osmania Cookies 1kg', description: 'Bulk 1kg pack of Osmania biscuits.', price: 180, sku: 'CKY-OSM-1KG', image: COOKIE_IMG, gstSlab: 5 },
    { name: 'Chand Cookies (Box)', description: 'Moon-shaped Chand biscuits in a retail box.', price: 55, sku: 'CKY-CHAND-BOX', image: COOKIE_IMG, gstSlab: 5 },
    { name: 'Chand Cookies 1kg', description: 'Bulk 1kg pack of Chand biscuits.', price: 185, sku: 'CKY-CHAND-1KG', image: COOKIE_IMG, gstSlab: 5 },
    { name: 'Chocolate Chip Cookies (Box)', description: 'Rich chocolate chip cookies in a retail box.', price: 65, sku: 'CKY-CCHP-BOX', image: COOKIE_IMG, gstSlab: 5 },
    { name: 'Chocolate Chip Cookies 1kg', description: 'Bulk 1kg pack of chocolate chip cookies.', price: 270, sku: 'CKY-CCHP-1KG', image: COOKIE_IMG, gstSlab: 5 },
    { name: 'Coconut Almond Cookies (Box)', description: 'Crunchy coconut and almond cookies in a retail box.', price: 75, sku: 'CKY-COAL-BOX', image: COOKIE_IMG, gstSlab: 5 },
    { name: 'Coconut Almond Cookies 1kg', description: 'Bulk 1kg pack of coconut almond cookies.', price: 270, sku: 'CKY-COAL-1KG', image: COOKIE_IMG, gstSlab: 5 },
    { name: 'Zeera Biscuit (Box)', description: 'Cumin-flavoured crisp biscuits in a retail box.', price: 55, sku: 'CKY-ZER-BOX', image: COOKIE_IMG, gstSlab: 5 },
    { name: 'Zeera Biscuit 1kg', description: 'Bulk 1kg pack of zeera biscuits.', price: 180, sku: 'CKY-ZER-1KG', image: COOKIE_IMG, gstSlab: 5 },
    { name: 'Chocolate Kaju Cookies (Box)', description: 'Chocolate cashew cookies in a retail box.', price: 68, sku: 'CKY-CHKJ-BOX', image: COOKIE_IMG, gstSlab: 5 },
    { name: 'Chocolate Kaju Cookies 1kg', description: 'Bulk 1kg pack of chocolate cashew cookies.', price: 235, sku: 'CKY-CHKJ-1KG', image: COOKIE_IMG, gstSlab: 5 },
    { name: 'Butter Scotch Cookies (Box)', description: 'Butterscotch-flavoured cookies in a retail box.', price: 70, sku: 'CKY-BTSC-BOX', image: COOKIE_IMG, gstSlab: 5 },
    { name: 'Butter Scotch Cookies 1kg', description: 'Bulk 1kg pack of butterscotch cookies.', price: 235, sku: 'CKY-BTSC-1KG', image: COOKIE_IMG, gstSlab: 5 },
    { name: 'Almond Stick (Box)', description: 'Crispy almond sticks in a retail box.', price: 65, sku: 'CKY-ALMST-BOX', image: COOKIE_IMG, gstSlab: 5 },
    { name: 'Cinnamon Stick (Box)', description: 'Aromatic cinnamon sticks in a retail box.', price: 55, sku: 'CKY-CINST-BOX', image: COOKIE_IMG, gstSlab: 5 },
    { name: 'Orange Cookies (Box)', description: 'Zesty orange-flavoured cookies in a retail box.', price: 60, sku: 'CKY-ORG-BOX', image: COOKIE_IMG, gstSlab: 5 },
    { name: 'Orange Cookies 1kg', description: 'Bulk 1kg pack of orange cookies.', price: 210, sku: 'CKY-ORG-1KG', image: COOKIE_IMG, gstSlab: 5 },
    { name: 'Fine Biscuit (2 Nos)', description: 'Fine textured biscuits, pack of 2.', price: 20, sku: 'CKY-FINE2', image: COOKIE_IMG, gstSlab: 5 },
    { name: 'Milk Kaju Cookies (Box)', description: 'Milk and cashew cookies in a retail box.', price: 60, sku: 'CKY-MLKJ-BOX', image: COOKIE_IMG, gstSlab: 5 },
    { name: 'Coconut Sesame Cookies (Box)', description: 'Crunchy coconut sesame cookies in a retail box.', price: 75, sku: 'CKY-COSE-BOX', image: COOKIE_IMG, gstSlab: 5 },
  ],

  'Cakes': [
    { name: 'Vanilla Sponge 6" (½kg)', description: 'Classic vanilla sponge cake, 6-inch / ½kg.', price: 60, sku: 'CK-VAN6', image: CAKE_IMG, gstSlab: 5 },
    { name: 'Vanilla Sponge 8" (1kg)', description: 'Classic vanilla sponge cake, 8-inch / 1kg.', price: 105, sku: 'CK-VAN8', image: CAKE_IMG, gstSlab: 5 },
    { name: 'Vanilla Sponge 12"', description: 'Large vanilla sponge cake, 12-inch.', price: 185, sku: 'CK-VAN12', image: CAKE_IMG, gstSlab: 5 },
    { name: 'Vanilla Sponge Laadi', description: 'Full slab (laadi) of vanilla sponge cake.', price: 390, sku: 'CK-VANL', image: CAKE_IMG, gstSlab: 5 },
    { name: 'Chocolate Sponge 6" (½kg)', description: 'Rich chocolate sponge cake, 6-inch / ½kg.', price: 80, sku: 'CK-CHOC6', image: CAKE_IMG, gstSlab: 5 },
    { name: 'Chocolate Sponge 8" (1kg)', description: 'Rich chocolate sponge cake, 8-inch / 1kg.', price: 140, sku: 'CK-CHOC8', image: CAKE_IMG, gstSlab: 5 },
    { name: 'Chocolate Sponge 1.5kg', description: 'Extra-large chocolate sponge cake, 1.5kg.', price: 260, sku: 'CK-CHOC15', image: CAKE_IMG, gstSlab: 5 },
    { name: 'Chocolate Sponge Laadi', description: 'Full slab (laadi) of chocolate sponge cake.', price: 510, sku: 'CK-CHOCL', image: CAKE_IMG, gstSlab: 5 },
    { name: 'Red Velvet 6" (½kg)', description: 'Velvety red cake with cream cheese notes, 6-inch.', price: 105, sku: 'CK-RV6', image: CAKE_IMG, gstSlab: 5 },
    { name: 'Red Velvet 8" (1kg)', description: 'Velvety red cake with cream cheese notes, 8-inch.', price: 185, sku: 'CK-RV8', image: CAKE_IMG, gstSlab: 5 },
    { name: 'Red Velvet Laadi', description: 'Full slab (laadi) of red velvet cake.', price: 740, sku: 'CK-RVL', image: CAKE_IMG, gstSlab: 5 },
    { name: 'Caramel Vanilla Laadi', description: 'Full slab of caramel vanilla sponge cake.', price: 400, sku: 'CK-CARVL', image: CAKE_IMG, gstSlab: 5 },
    { name: 'Egg Free Vanilla 6" (½kg)', description: 'Eggless vanilla sponge cake, 6-inch / ½kg.', price: 92, sku: 'CK-EFVAN6', image: CAKE_IMG, gstSlab: 5 },
    { name: 'Egg Free Vanilla 8" (1kg)', description: 'Eggless vanilla sponge cake, 8-inch / 1kg.', price: 195, sku: 'CK-EFVAN8', image: CAKE_IMG, gstSlab: 5 },
    { name: 'Egg Free Vanilla Laadi', description: 'Full slab of eggless vanilla sponge cake.', price: 720, sku: 'CK-EFVANL', image: CAKE_IMG, gstSlab: 5 },
    { name: 'Egg Free Chocolate 6" (½kg)', description: 'Eggless chocolate sponge cake, 6-inch / ½kg.', price: 98, sku: 'CK-EFCHOC6', image: CAKE_IMG, gstSlab: 5 },
    { name: 'Egg Free Chocolate 8" (1kg)', description: 'Eggless chocolate sponge cake, 8-inch / 1kg.', price: 195, sku: 'CK-EFCHOC8', image: CAKE_IMG, gstSlab: 5 },
    { name: 'Egg Free Chocolate Laadi', description: 'Full slab of eggless chocolate sponge cake.', price: 780, sku: 'CK-EFCHOCL', image: CAKE_IMG, gstSlab: 5 },
  ],

  'Plum Cakes': [
    { name: 'Plum Slice 30gms', description: 'Individual plum cake slice, approx 30gms.', price: 16, sku: 'PLM-SL30', image: PLUM_IMG, gstSlab: 5 },
    { name: 'Plum Slice 50gms', description: 'Individual plum cake slice, approx 50gms.', price: 20, sku: 'PLM-SL50', image: PLUM_IMG, gstSlab: 5 },
    { name: 'Plum Cake 150gms', description: 'Individually packed plum cake, approx 150gms.', price: 50, sku: 'PLM-150', image: PLUM_IMG, gstSlab: 5 },
    { name: 'Plum Cake 300gms', description: 'Rich plum cake with dry fruits, approx 300gms.', price: 95, sku: 'PLM-300', image: PLUM_IMG, gstSlab: 5 },
    { name: 'Plum Cake 400gms', description: 'Rich plum cake with dry fruits, approx 400gms.', price: 140, sku: 'PLM-400', image: PLUM_IMG, gstSlab: 5 },
    { name: 'Plum Cake 800gms', description: 'Large plum cake loaf with dry fruits, approx 800gms.', price: 280, sku: 'PLM-800', image: PLUM_IMG, gstSlab: 5 },
    { name: 'Plum Cake Laadi', description: 'Full slab (laadi) of rich plum cake.', price: 900, sku: 'PLM-LAADI', image: PLUM_IMG, gstSlab: 5 },
    { name: 'Plum Cake Muffin', description: 'Plum cake in muffin form, perfect single serving.', price: 59, sku: 'PLM-MUF', image: PLUM_IMG, gstSlab: 5 },
    { name: 'Plum Cake Silver Foil 70gms', description: 'Plum cake wrapped in silver foil, approx 70gms.', price: 22, sku: 'PLM-FOIL70', image: PLUM_IMG, gstSlab: 5 },
    { name: 'Fruit Cake 150gms', description: 'Classic fruit cake with mixed dry fruits, 150gms.', price: 45, sku: 'FRC-150', image: PLUM_IMG, gstSlab: 5 },
    { name: 'Fruit Cake 300gms', description: 'Classic fruit cake with mixed dry fruits, 300gms.', price: 90, sku: 'FRC-300', image: PLUM_IMG, gstSlab: 5 },
    { name: 'Plum Cake 1kg', description: 'Bulk 1kg plum cake slab.', price: 350, sku: 'PLM-1KG', image: PLUM_IMG, gstSlab: 5 },
    { name: 'Chocolate Brownie', description: 'Dense, fudgy chocolate brownie baked fresh daily.', price: 35, sku: 'PLM-BROWNIE', image: BROWNIE_IMG, gstSlab: 5 },
  ],

  'Snacks': [
    { name: 'Chicken Cheese Roll', description: 'Crispy roll stuffed with chicken and melted cheese.', price: 32, sku: 'SNK-CHKCR', image: SNACK_IMG, gstSlab: 5 },
    { name: 'Paneer Cheese Roll', description: 'Crispy roll stuffed with spiced paneer and cheese.', price: 32, sku: 'SNK-PNRCR', image: SNACK_IMG, gstSlab: 5 },
    { name: 'Veg Cheese Roll', description: 'Crispy roll stuffed with mixed vegetables and cheese.', price: 32, sku: 'SNK-VEGCR', image: SNACK_IMG, gstSlab: 5 },
    { name: 'Chicken Hot Dog', description: 'Chicken sausage in a soft bun, ready to serve.', price: 32, sku: 'SNK-CHKHD', image: SNACK_IMG, gstSlab: 5 },
    { name: 'Paneer Hot Dog', description: 'Spiced paneer filling in a soft hot dog bun.', price: 32, sku: 'SNK-PNRHD', image: SNACK_IMG, gstSlab: 5 },
    { name: 'Veg Hot Dog', description: 'Veggie sausage in a soft bun.', price: 32, sku: 'SNK-VEGHD', image: SNACK_IMG, gstSlab: 5 },
    { name: 'Butter Chicken Cheese Wheel', description: 'Round pastry wheel filled with butter chicken and cheese.', price: 42, sku: 'SNK-BCCW', image: SNACK_IMG, gstSlab: 5 },
    { name: 'Butter Paneer Cheese Wheel', description: 'Round pastry wheel filled with butter paneer and cheese.', price: 42, sku: 'SNK-BPCW', image: SNACK_IMG, gstSlab: 5 },
    { name: 'Mini Chicken Pizza', description: 'Individual-sized mini pizza topped with chicken.', price: 40, sku: 'SNK-MCHKPZ', image: SNACK_IMG, gstSlab: 5 },
  ],

  'Special Items': [
    { name: 'Swiss Strawberry Roll (6 Pcs)', description: 'Pack of 6 light sponge rolls with strawberry cream.', price: 40, sku: 'SP-SWSTRAW6', image: SWISS_IMG, gstSlab: 5 },
    { name: 'Chocolate Vanilla Cupcake (6 Pcs)', description: 'Pack of 6 chocolate-vanilla swirl cupcakes.', price: 47, sku: 'SP-CVCP6', image: MUFFIN_IMG, gstSlab: 5 },
    { name: 'Vanilla Cake (Box)', description: 'Retail box of vanilla sponge cake slices.', price: 40, sku: 'SP-VANBOX', image: CAKE_IMG, gstSlab: 5 },
    { name: 'Mava Cake (Box)', description: 'Traditional mava (khoya) cake in a retail box.', price: 68, sku: 'SP-MAVABOX', image: CAKE_IMG, gstSlab: 5 },
    { name: 'Ghee Slice Cake (Box)', description: 'Rich ghee-based slice cake in a retail box.', price: 68, sku: 'SP-GHEEBOX', image: CAKE_IMG, gstSlab: 5 },
    { name: 'Jack Fruit Cake (Box)', description: 'Unique jackfruit-flavoured cake in a retail box.', price: 68, sku: 'SP-JFKBOX', image: CAKE_IMG, gstSlab: 5 },
    { name: 'Date & Carrot Slice Cake (Box)', description: 'Healthy date and carrot cake in a retail box.', price: 68, sku: 'SP-DCBOX', image: CAKE_IMG, gstSlab: 5 },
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
      description: template.description || '',
      price: template.price,
      gstSlab: template.gstSlab ?? 5,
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