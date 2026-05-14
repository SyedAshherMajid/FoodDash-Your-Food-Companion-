import mongoose from 'mongoose';
import { config } from '../config';
import { User } from '../models/User';
import { Restaurant } from '../models/Restaurant';
import { MenuItem } from '../models/MenuItem';
import { Order } from '../models/Order';
import { Review } from '../models/Review';
import { Transaction } from '../models/Transaction';
import { Promotion } from '../models/Promotion';
import bcrypt from 'bcryptjs';

const rnd = (arr: any[]) => arr[Math.floor(Math.random() * arr.length)];
const randInt = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;
const daysAgo = (n: number, hoursOffset = 0) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  d.setHours(d.getHours() - hoursOffset);
  return d;
};

const seedDatabase = async () => {
  try {
    console.log('🔌 Connecting to database...');
    await mongoose.connect(config.mongodbUri);

    console.log('🗑️  Clearing old data...');
    await Promise.all([
      User.deleteMany({}), Restaurant.deleteMany({}), MenuItem.deleteMany({}),
      Order.deleteMany({}), Review.deleteMany({}), Transaction.deleteMany({}),
      Promotion.deleteMany({}),
    ]);

    console.log('👤 Creating users...');
    const pw = await bcrypt.hash('Password@123', 10);

    const [admin, chef1, chef2, chef3, customer, customer2] = await Promise.all([
      User.create({ name: 'Super Admin', email: 'admin@fooddash.com', password: pw, role: 'admin', phoneVerified: true, addresses: [] }),
      User.create({ name: 'Gordon Ramsay', email: 'gordon@fooddash.com', password: pw, role: 'chef', phoneVerified: true, addresses: [] }),
      User.create({ name: 'Jamie Oliver', email: 'jamie@fooddash.com', password: pw, role: 'chef', phoneVerified: true, addresses: [] }),
      User.create({ name: 'Massimo Bottura', email: 'massimo@fooddash.com', password: pw, role: 'chef', phoneVerified: true, addresses: [] }),
      User.create({
        name: 'John Customer', email: 'customer@fooddash.com', password: pw, role: 'customer', phoneVerified: true,
        addresses: [
          { label: 'home', street: '123 Main St', city: 'New York', state: 'NY', zipCode: '10001', country: 'USA', isDefault: true },
          { label: 'work', street: '450 Park Ave', city: 'New York', state: 'NY', zipCode: '10022', country: 'USA', isDefault: false },
        ],
      }),
      User.create({
        name: 'Sarah Smith', email: 'sarah@fooddash.com', password: pw, role: 'customer', phoneVerified: true,
        addresses: [{ label: 'home', street: '456 Broadway', city: 'New York', state: 'NY', zipCode: '10016', country: 'USA', isDefault: true }],
      }),
    ]);
    console.log('   ✓ 6 users created');

    console.log('🍽️  Creating restaurants...');
    const [r1, r2, r3, r4] = await Promise.all([
      Restaurant.create({
        name: "Hell's Kitchen Burgers",
        description: 'Premium handcrafted burgers made with the finest ingredients. Our signature beef patties are grilled to perfection with gourmet toppings and house-made sauces.',
        owner: chef1._id, cuisines: ['American', 'Burgers', 'Grill'],
        coverImage: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=800&q=80',
        address: { street: '350 W 46th St', city: 'New York', state: 'NY', zipCode: '10036', country: 'USA' },
        openingHours: { open: '11:00', close: '23:00' }, deliveryTime: '25-35 min', deliveryFee: 3.99, rating: 4.7, reviewCount: 0,
      }),
      Restaurant.create({
        name: "Jamie's Italian Kitchen",
        description: 'Authentic Italian cuisine with a modern twist. Fresh pasta made daily, wood-fired pizzas, and decadent Italian desserts sourced from Naples.',
        owner: chef2._id, cuisines: ['Italian', 'Pizza', 'Pasta'],
        coverImage: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=800&q=80',
        address: { street: '200 5th Ave', city: 'New York', state: 'NY', zipCode: '10010', country: 'USA' },
        openingHours: { open: '12:00', close: '22:00' }, deliveryTime: '30-45 min', deliveryFee: 4.99, rating: 4.5, reviewCount: 0,
      }),
      Restaurant.create({
        name: 'Sakura Sushi Bar',
        description: 'Experience the art of Japanese cuisine. Fresh sashimi, creative maki rolls, traditional ramen bowls and omakase selections.',
        owner: chef3._id, cuisines: ['Japanese', 'Sushi', 'Ramen'],
        coverImage: 'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&w=800&q=80',
        address: { street: '85 E 10th St', city: 'New York', state: 'NY', zipCode: '10003', country: 'USA' },
        openingHours: { open: '11:30', close: '22:30' }, deliveryTime: '20-30 min', deliveryFee: 2.99, rating: 4.8, reviewCount: 0,
      }),
      Restaurant.create({
        name: 'Spice Route',
        description: 'Bold flavors from the Indian subcontinent. Aromatic curries, tandoori specialties, freshly baked naan breads and artisan chai.',
        owner: chef1._id, cuisines: ['Indian', 'Curry', 'Tandoori'],
        coverImage: 'https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=800&q=80',
        address: { street: '120 E 28th St', city: 'New York', state: 'NY', zipCode: '10016', country: 'USA' },
        openingHours: { open: '11:00', close: '22:00' }, deliveryTime: '35-50 min', deliveryFee: 3.49, rating: 4.6, reviewCount: 0,
      }),
    ]);
    console.log('   ✓ 4 restaurants created');

    console.log('🍔 Creating menu items...');
    const menuR1 = await MenuItem.insertMany([
      { name: 'Classic Smash Burger', description: 'Double smashed beef patties, American cheese, pickles, onions, signature sauce on brioche bun.', price: 14.99, restaurant: r1._id, category: 'burger', image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=400&q=80', isAvailable: true },
      { name: 'Truffle Mushroom Burger', description: 'Wagyu beef, sautéed wild mushrooms, truffle aioli, gruyère, arugula.', price: 19.99, restaurant: r1._id, category: 'burger', image: 'https://images.unsplash.com/photo-1572802419224-296b0aeee15d?auto=format&fit=crop&w=400&q=80', isAvailable: true },
      { name: 'BBQ Bacon Burger', description: 'Smoked brisket patty, crispy bacon, BBQ sauce, cheddar, coleslaw.', price: 17.99, restaurant: r1._id, category: 'burger', image: 'https://images.unsplash.com/photo-1553979459-d2229ba7433a?auto=format&fit=crop&w=400&q=80', isAvailable: true },
      { name: 'Loaded Fries', description: 'Crispy golden fries with cheddar cheese sauce, bacon, jalapeños, sour cream.', price: 8.99, restaurant: r1._id, category: 'other', image: 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?auto=format&fit=crop&w=400&q=80', isAvailable: true },
      { name: 'Onion Rings', description: 'Beer-battered onion rings with spicy ketchup.', price: 6.99, restaurant: r1._id, category: 'other', image: 'https://images.unsplash.com/photo-1639024471283-03518883512d?auto=format&fit=crop&w=400&q=80', isAvailable: true },
      { name: 'Chocolate Milkshake', description: 'Rich and creamy chocolate milkshake with premium ice cream.', price: 7.49, restaurant: r1._id, category: 'drinks', image: 'https://images.unsplash.com/photo-1572490122747-3968b75cc699?auto=format&fit=crop&w=400&q=80', isAvailable: true },
    ]);

    const menuR2 = await MenuItem.insertMany([
      { name: 'Margherita Pizza', description: 'San Marzano tomato, fresh mozzarella, basil, olive oil on wood-fired crust.', price: 16.99, restaurant: r2._id, category: 'pizza', image: 'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=400&q=80', isAvailable: true },
      { name: 'Truffle Carbonara', description: 'Fresh spaghetti with guanciale, pecorino romano, black pepper, truffle oil.', price: 21.99, restaurant: r2._id, category: 'other', image: 'https://images.unsplash.com/photo-1612874742237-6526221588e3?auto=format&fit=crop&w=400&q=80', isAvailable: true },
      { name: 'Caprese Salad', description: 'Buffalo mozzarella, heirloom tomatoes, basil, balsamic reduction.', price: 12.99, restaurant: r2._id, category: 'salad', image: 'https://images.unsplash.com/photo-1608032077018-c9aad9565d29?auto=format&fit=crop&w=400&q=80', isAvailable: true },
      { name: 'Tiramisu', description: 'Classic Italian dessert with espresso-soaked ladyfingers and mascarpone cream.', price: 10.99, restaurant: r2._id, category: 'dessert', image: 'https://images.unsplash.com/photo-1571877227200-a0d98ea607e9?auto=format&fit=crop&w=400&q=80', isAvailable: true },
    ]);

    const menuR3 = await MenuItem.insertMany([
      { name: 'Dragon Roll', description: 'Shrimp tempura roll topped with avocado, eel sauce, sesame seeds.', price: 17.99, restaurant: r3._id, category: 'other', image: 'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&w=400&q=80', isAvailable: true },
      { name: 'Salmon Sashimi', description: '8 pieces of premium fresh Atlantic salmon with wasabi and pickled ginger.', price: 15.99, restaurant: r3._id, category: 'other', image: 'https://images.unsplash.com/photo-1534482421-64566f976cfa?auto=format&fit=crop&w=400&q=80', isAvailable: true },
      { name: 'Tonkotsu Ramen', description: 'Rich pork bone broth, chashu pork, soft-boiled egg, bamboo shoots, fresh noodles.', price: 16.99, restaurant: r3._id, category: 'other', image: 'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=400&q=80', isAvailable: true },
      { name: 'Green Tea Mochi', description: 'Soft mochi filled with matcha green tea ice cream.', price: 8.99, restaurant: r3._id, category: 'dessert', image: 'https://images.unsplash.com/photo-1563805042-7684c019e1cb?auto=format&fit=crop&w=400&q=80', isAvailable: true },
    ]);

    const menuR4 = await MenuItem.insertMany([
      { name: 'Butter Chicken', description: 'Tender chicken in creamy tomato-butter sauce with aromatic spices. Served with basmati rice.', price: 17.99, restaurant: r4._id, category: 'other', image: 'https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?auto=format&fit=crop&w=400&q=80', isAvailable: true },
      { name: 'Chicken Tikka Masala', description: 'Grilled chicken chunks in rich spiced masala gravy with cream.', price: 16.99, restaurant: r4._id, category: 'other', image: 'https://images.unsplash.com/photo-1565557623262-b51c2513a641?auto=format&fit=crop&w=400&q=80', isAvailable: true },
      { name: 'Garlic Naan', description: 'Freshly baked naan brushed with garlic butter and cilantro.', price: 4.99, restaurant: r4._id, category: 'sandwich', image: 'https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=400&q=80', isAvailable: true },
      { name: 'Mango Lassi', description: 'Sweet yogurt drink blended with Alphonso mangoes.', price: 5.49, restaurant: r4._id, category: 'drinks', image: 'https://images.unsplash.com/photo-1527661591475-527312dd65f5?auto=format&fit=crop&w=400&q=80', isAvailable: true },
    ]);
    console.log('   ✓ 18 menu items created');

    const addr1 = { street: '123 Main St', city: 'New York', state: 'NY', zipCode: '10001', country: 'USA' };
    const addr2 = { street: '456 Broadway', city: 'New York', state: 'NY', zipCode: '10016', country: 'USA' };

    // Helper to create an order
    const makeOrder = (idx: number, customer: any, restaurant: any, items: any[], status: string, daysBack: number, discount = 0) => {
      const subtotal = items.reduce((s: number, it: any) => s + it.itemTotal, 0);
      const tax = parseFloat((subtotal * 0.08).toFixed(2));
      const deliveryFee = restaurant.deliveryFee;
      const total = parseFloat((subtotal + tax + deliveryFee - discount).toFixed(2));
      return {
        orderId: `ORD-${String(idx).padStart(6, '0')}-${randInt(1000, 9999)}`,
        customer: customer._id,
        restaurant: restaurant._id,
        items,
        status,
        subtotal: parseFloat(subtotal.toFixed(2)),
        deliveryFee,
        tax,
        discount,
        total,
        deliveryAddress: idx % 3 === 0 ? addr2 : addr1,
        paymentMethod: 'cod',
        isDelivery: true,
        createdAt: daysAgo(daysBack, randInt(0, 8)),
      };
    };

    console.log('📦 Creating orders...');

    // ── Gordon (r1) orders ── variety of ALL statuses ──
    const gordonOrders = [
      // delivered (past 30 days — spread across months)
      makeOrder(101, customer, r1, [{ menuItem: menuR1[0]._id, quantity: 2, itemTotal: menuR1[0].price * 2 }, { menuItem: menuR1[3]._id, quantity: 1, itemTotal: menuR1[3].price }], 'delivered', 1),
      makeOrder(102, customer2, r1, [{ menuItem: menuR1[1]._id, quantity: 1, itemTotal: menuR1[1].price }, { menuItem: menuR1[5]._id, quantity: 2, itemTotal: menuR1[5].price * 2 }], 'delivered', 2),
      makeOrder(103, customer, r1, [{ menuItem: menuR1[2]._id, quantity: 1, itemTotal: menuR1[2].price }, { menuItem: menuR1[4]._id, quantity: 1, itemTotal: menuR1[4].price }], 'delivered', 3),
      makeOrder(104, customer, r1, [{ menuItem: menuR1[0]._id, quantity: 1, itemTotal: menuR1[0].price }], 'delivered', 5),
      makeOrder(105, customer2, r1, [{ menuItem: menuR1[1]._id, quantity: 2, itemTotal: menuR1[1].price * 2 }, { menuItem: menuR1[3]._id, quantity: 1, itemTotal: menuR1[3].price }], 'delivered', 6),
      makeOrder(106, customer, r1, [{ menuItem: menuR1[2]._id, quantity: 1, itemTotal: menuR1[2].price }, { menuItem: menuR1[5]._id, quantity: 1, itemTotal: menuR1[5].price }], 'delivered', 8),
      makeOrder(107, customer2, r1, [{ menuItem: menuR1[0]._id, quantity: 3, itemTotal: menuR1[0].price * 3 }], 'delivered', 9),
      makeOrder(108, customer, r1, [{ menuItem: menuR1[1]._id, quantity: 1, itemTotal: menuR1[1].price }, { menuItem: menuR1[4]._id, quantity: 2, itemTotal: menuR1[4].price * 2 }], 'delivered', 10),
      makeOrder(109, customer, r1, [{ menuItem: menuR1[2]._id, quantity: 2, itemTotal: menuR1[2].price * 2 }, { menuItem: menuR1[3]._id, quantity: 1, itemTotal: menuR1[3].price }], 'delivered', 13),
      makeOrder(110, customer2, r1, [{ menuItem: menuR1[0]._id, quantity: 1, itemTotal: menuR1[0].price }, { menuItem: menuR1[5]._id, quantity: 1, itemTotal: menuR1[5].price }], 'delivered', 14),
      makeOrder(111, customer, r1, [{ menuItem: menuR1[1]._id, quantity: 1, itemTotal: menuR1[1].price }], 'delivered', 17),
      makeOrder(112, customer2, r1, [{ menuItem: menuR1[0]._id, quantity: 2, itemTotal: menuR1[0].price * 2 }, { menuItem: menuR1[4]._id, quantity: 1, itemTotal: menuR1[4].price }], 'delivered', 20),
      makeOrder(113, customer, r1, [{ menuItem: menuR1[2]._id, quantity: 1, itemTotal: menuR1[2].price }, { menuItem: menuR1[3]._id, quantity: 2, itemTotal: menuR1[3].price * 2 }], 'delivered', 22),
      makeOrder(114, customer2, r1, [{ menuItem: menuR1[0]._id, quantity: 1, itemTotal: menuR1[0].price }, { menuItem: menuR1[1]._id, quantity: 1, itemTotal: menuR1[1].price }], 'delivered', 25),
      makeOrder(115, customer, r1, [{ menuItem: menuR1[2]._id, quantity: 2, itemTotal: menuR1[2].price * 2 }], 'delivered', 28),
      // last month
      makeOrder(116, customer2, r1, [{ menuItem: menuR1[0]._id, quantity: 1, itemTotal: menuR1[0].price }], 'delivered', 32),
      makeOrder(117, customer, r1, [{ menuItem: menuR1[1]._id, quantity: 1, itemTotal: menuR1[1].price }, { menuItem: menuR1[5]._id, quantity: 1, itemTotal: menuR1[5].price }], 'delivered', 35),
      makeOrder(118, customer2, r1, [{ menuItem: menuR1[2]._id, quantity: 1, itemTotal: menuR1[2].price }], 'delivered', 40),
      makeOrder(119, customer, r1, [{ menuItem: menuR1[0]._id, quantity: 2, itemTotal: menuR1[0].price * 2 }, { menuItem: menuR1[3]._id, quantity: 1, itemTotal: menuR1[3].price }], 'delivered', 45),
      makeOrder(120, customer2, r1, [{ menuItem: menuR1[1]._id, quantity: 1, itemTotal: menuR1[1].price }], 'delivered', 50),
      // active orders (preparing, placed, out_for_delivery)
      makeOrder(121, customer, r1, [{ menuItem: menuR1[0]._id, quantity: 2, itemTotal: menuR1[0].price * 2 }, { menuItem: menuR1[4]._id, quantity: 1, itemTotal: menuR1[4].price }], 'preparing', 0),
      makeOrder(122, customer2, r1, [{ menuItem: menuR1[2]._id, quantity: 1, itemTotal: menuR1[2].price }, { menuItem: menuR1[5]._id, quantity: 2, itemTotal: menuR1[5].price * 2 }], 'placed', 0),
      makeOrder(123, customer, r1, [{ menuItem: menuR1[1]._id, quantity: 1, itemTotal: menuR1[1].price }], 'out_for_delivery', 0),
      // cancelled
      makeOrder(124, customer, r1, [{ menuItem: menuR1[0]._id, quantity: 1, itemTotal: menuR1[0].price }], 'cancelled', 4),
      makeOrder(125, customer2, r1, [{ menuItem: menuR1[2]._id, quantity: 2, itemTotal: menuR1[2].price * 2 }], 'cancelled', 11),
    ];

    // ── Jamie (r2) orders ──
    const jamieOrders = [
      makeOrder(201, customer, r2, [{ menuItem: menuR2[0]._id, quantity: 1, itemTotal: menuR2[0].price }, { menuItem: menuR2[2]._id, quantity: 1, itemTotal: menuR2[2].price }], 'delivered', 3),
      makeOrder(202, customer, r2, [{ menuItem: menuR2[1]._id, quantity: 1, itemTotal: menuR2[1].price }, { menuItem: menuR2[3]._id, quantity: 1, itemTotal: menuR2[3].price }], 'delivered', 7),
      makeOrder(203, customer2, r2, [{ menuItem: menuR2[0]._id, quantity: 2, itemTotal: menuR2[0].price * 2 }], 'delivered', 12),
      makeOrder(204, customer, r2, [{ menuItem: menuR2[1]._id, quantity: 1, itemTotal: menuR2[1].price }], 'delivered', 18),
      makeOrder(205, customer2, r2, [{ menuItem: menuR2[0]._id, quantity: 1, itemTotal: menuR2[0].price }, { menuItem: menuR2[3]._id, quantity: 2, itemTotal: menuR2[3].price * 2 }], 'delivered', 24),
      makeOrder(206, customer, r2, [{ menuItem: menuR2[2]._id, quantity: 1, itemTotal: menuR2[2].price }, { menuItem: menuR2[1]._id, quantity: 1, itemTotal: menuR2[1].price }], 'delivered', 29),
      makeOrder(207, customer2, r2, [{ menuItem: menuR2[0]._id, quantity: 1, itemTotal: menuR2[0].price }], 'delivered', 33),
      makeOrder(208, customer, r2, [{ menuItem: menuR2[1]._id, quantity: 1, itemTotal: menuR2[1].price }, { menuItem: menuR2[2]._id, quantity: 1, itemTotal: menuR2[2].price }], 'delivered', 42),
      makeOrder(209, customer, r2, [{ menuItem: menuR2[0]._id, quantity: 1, itemTotal: menuR2[0].price }], 'preparing', 0),
      makeOrder(210, customer2, r2, [{ menuItem: menuR2[1]._id, quantity: 1, itemTotal: menuR2[1].price }], 'placed', 0),
      makeOrder(211, customer, r2, [{ menuItem: menuR2[3]._id, quantity: 2, itemTotal: menuR2[3].price * 2 }], 'cancelled', 6),
    ];

    // ── Massimo (r3) orders ──
    const massimoOrders = [
      makeOrder(301, customer, r3, [{ menuItem: menuR3[0]._id, quantity: 1, itemTotal: menuR3[0].price }, { menuItem: menuR3[2]._id, quantity: 1, itemTotal: menuR3[2].price }], 'delivered', 4),
      makeOrder(302, customer2, r3, [{ menuItem: menuR3[1]._id, quantity: 2, itemTotal: menuR3[1].price * 2 }], 'delivered', 10),
      makeOrder(303, customer, r3, [{ menuItem: menuR3[0]._id, quantity: 1, itemTotal: menuR3[0].price }, { menuItem: menuR3[3]._id, quantity: 1, itemTotal: menuR3[3].price }], 'delivered', 16),
      makeOrder(304, customer, r3, [{ menuItem: menuR3[2]._id, quantity: 2, itemTotal: menuR3[2].price * 2 }], 'delivered', 21),
      makeOrder(305, customer2, r3, [{ menuItem: menuR3[0]._id, quantity: 1, itemTotal: menuR3[0].price }], 'delivered', 27),
      makeOrder(306, customer, r3, [{ menuItem: menuR3[1]._id, quantity: 1, itemTotal: menuR3[1].price }, { menuItem: menuR3[3]._id, quantity: 2, itemTotal: menuR3[3].price * 2 }], 'delivered', 36),
      makeOrder(307, customer, r3, [{ menuItem: menuR3[2]._id, quantity: 1, itemTotal: menuR3[2].price }], 'out_for_delivery', 0),
      makeOrder(308, customer2, r3, [{ menuItem: menuR3[0]._id, quantity: 2, itemTotal: menuR3[0].price * 2 }], 'placed', 0),
      makeOrder(309, customer, r3, [{ menuItem: menuR3[1]._id, quantity: 1, itemTotal: menuR3[1].price }], 'cancelled', 8),
    ];

    // customer-specific spice route orders
    const spiceOrders = [
      makeOrder(401, customer, r4, [{ menuItem: menuR4[0]._id, quantity: 1, itemTotal: menuR4[0].price }, { menuItem: menuR4[2]._id, quantity: 2, itemTotal: menuR4[2].price * 2 }], 'delivered', 2),
      makeOrder(402, customer, r4, [{ menuItem: menuR4[1]._id, quantity: 1, itemTotal: menuR4[1].price }, { menuItem: menuR4[3]._id, quantity: 1, itemTotal: menuR4[3].price }], 'delivered', 15),
      makeOrder(403, customer, r4, [{ menuItem: menuR4[0]._id, quantity: 2, itemTotal: menuR4[0].price * 2 }], 'preparing', 0),
    ];

    const allOrders = await Order.insertMany([...gordonOrders, ...jamieOrders, ...massimoOrders, ...spiceOrders]);
    console.log(`   ✓ ${allOrders.length} orders created (all statuses: delivered, preparing, placed, out_for_delivery, cancelled)`);

    console.log('⭐ Creating reviews...');
    const comments = [
      'Amazing food! Will definitely order again. 5 stars easily.',
      'Fast delivery and everything was hot. Absolutely loved it!',
      'Great taste but portion sizes could be bigger. Otherwise great.',
      'Best burger in New York — hands down. Highly recommended!',
      'Premium quality ingredients, freshly made. Total 5 stars!',
      'Delivery was a bit slow but food was 100% worth the wait.',
      'Perfect meal — great packaging, amazing taste.',
      'Very tasty. Already recommended to all my friends.',
      'The truffle burger is absolutely incredible. Life-changing!',
      'Crispy fries, juicy burger — exactly what I needed tonight.',
    ];

    const reviewsToInsert: any[] = [];

    // Reviews for r1 (Hell's Kitchen)
    const r1Delivered = allOrders.filter((o: any) => o.restaurant.toString() === r1._id.toString() && o.status === 'delivered');
    r1Delivered.slice(0, 14).forEach((o: any, i: number) => {
      reviewsToInsert.push({
        user: o.customer, targetType: 'restaurant', target: r1._id,
        rating: rnd([4, 4, 5, 5, 5, 5, 4, 3, 5, 5]),
        comment: rnd(comments),
        reply: i < 6 ? 'Thank you so much for your kind words! We work hard every day to deliver excellence. Hope to see you again soon! 🍔' : undefined,
        repliedAt: i < 6 ? daysAgo(randInt(0, 3)) : undefined,
        createdAt: daysAgo(randInt(1, 25)),
      });
    });

    // Reviews for r2 (Jamie's)
    const r2Delivered = allOrders.filter((o: any) => o.restaurant.toString() === r2._id.toString() && o.status === 'delivered');
    r2Delivered.slice(0, 6).forEach((o: any, i: number) => {
      reviewsToInsert.push({
        user: o.customer, targetType: 'restaurant', target: r2._id,
        rating: rnd([4, 5, 5, 4, 3, 5, 5]),
        comment: rnd(comments),
        reply: i < 2 ? 'Grazie mille! Your feedback means the world to us.' : undefined,
        repliedAt: i < 2 ? daysAgo(1) : undefined,
        createdAt: daysAgo(randInt(1, 20)),
      });
    });

    // Reviews for r3 (Sakura)
    const r3Delivered = allOrders.filter((o: any) => o.restaurant.toString() === r3._id.toString() && o.status === 'delivered');
    r3Delivered.slice(0, 5).forEach((o: any) => {
      reviewsToInsert.push({
        user: o.customer, targetType: 'restaurant', target: r3._id,
        rating: rnd([5, 5, 4, 5, 4, 5]),
        comment: rnd(comments),
        createdAt: daysAgo(randInt(1, 15)),
      });
    });

    const savedReviews = await Review.insertMany(reviewsToInsert);

    // Update restaurant review counts and ratings
    for (const restaurant of [r1, r2, r3]) {
      const rRevs = savedReviews.filter((r: any) => r.target.toString() === restaurant._id.toString());
      if (rRevs.length > 0) {
        const avgRating = rRevs.reduce((s: number, r: any) => s + r.rating, 0) / rRevs.length;
        await Restaurant.findByIdAndUpdate(restaurant._id, {
          rating: Math.round(avgRating * 10) / 10,
          reviewCount: rRevs.length,
        });
      }
    }
    console.log(`   ✓ ${savedReviews.length} reviews created`);

    console.log('💰 Creating transactions...');
    const txToInsert: any[] = [];

    // Gordon's transactions (r1 delivered orders)
    const r1Delivered2 = allOrders.filter((o: any) => o.restaurant.toString() === r1._id.toString() && o.status === 'delivered');
    r1Delivered2.forEach((o: any) => {
      txToInsert.push({
        chef: chef1._id, type: 'credit',
        amount: parseFloat((o.total * 0.9).toFixed(2)),
        description: `Order #${o.orderId} payout`,
        status: 'completed',
      });
    });
    // Gordon's withdrawals — mix of completed and pending
    txToInsert.push({ chef: chef1._id, type: 'debit', amount: 800, description: 'Withdrawal to bank account ****4242', status: 'completed', bankAccount: '****4242' });
    txToInsert.push({ chef: chef1._id, type: 'debit', amount: 500, description: 'Withdrawal to bank account ****4242', status: 'completed', bankAccount: '****4242' });
    txToInsert.push({ chef: chef1._id, type: 'debit', amount: 350, description: 'Withdrawal to bank account ****4242', status: 'pending', bankAccount: '****4242' });
    txToInsert.push({ chef: chef1._id, type: 'debit', amount: 620, description: 'Withdrawal to bank account ****4242', status: 'pending', bankAccount: '****4242' });

    // Jamie's transactions
    const r2Delivered2 = allOrders.filter((o: any) => o.restaurant.toString() === r2._id.toString() && o.status === 'delivered');
    r2Delivered2.forEach((o: any) => {
      txToInsert.push({
        chef: chef2._id, type: 'credit',
        amount: parseFloat((o.total * 0.9).toFixed(2)),
        description: `Order #${o.orderId} payout`,
        status: 'completed',
      });
    });
    txToInsert.push({ chef: chef2._id, type: 'debit', amount: 300, description: 'Withdrawal to bank account ****8888', status: 'completed', bankAccount: '****8888' });
    txToInsert.push({ chef: chef2._id, type: 'debit', amount: 250, description: 'Withdrawal to bank account ****8888', status: 'pending', bankAccount: '****8888' });

    // Massimo's transactions
    const r3Delivered2 = allOrders.filter((o: any) => o.restaurant.toString() === r3._id.toString() && o.status === 'delivered');
    r3Delivered2.forEach((o: any) => {
      txToInsert.push({
        chef: chef3._id, type: 'credit',
        amount: parseFloat((o.total * 0.9).toFixed(2)),
        description: `Order #${o.orderId} payout`,
        status: 'completed',
      });
    });
    txToInsert.push({ chef: chef3._id, type: 'debit', amount: 180, description: 'Withdrawal to bank account ****1111', status: 'pending', bankAccount: '****1111' });

    await Transaction.insertMany(txToInsert);
    console.log(`   ✓ ${txToInsert.length} transactions created (including pending withdrawals for admin approval)`);

    console.log('🎟️  Creating promo codes...');
    await Promotion.insertMany([
      { code: 'WELCOME20', discountType: 'percentage', discountAmount: 20, minOrderAmount: 20, maxUsage: 100, currentUsage: 45, isActive: true, expiryDate: new Date(Date.now() + 30 * 86400000) },
      { code: 'SAVE5', discountType: 'fixed', discountAmount: 5, minOrderAmount: 25, maxUsage: 200, currentUsage: 88, isActive: true, expiryDate: new Date(Date.now() + 15 * 86400000) },
      { code: 'FOODDASH10', discountType: 'percentage', discountAmount: 10, minOrderAmount: 15, maxUsage: 500, currentUsage: 212, isActive: true, expiryDate: new Date(Date.now() + 60 * 86400000) },
    ]);

    // Summary
    const totalRevenue = allOrders
      .filter((o: any) => o.status === 'delivered')
      .reduce((s: number, o: any) => s + o.total, 0);

    console.log('\n✅ Database seeded successfully!\n');
    console.log('═'.repeat(55));
    console.log('  📋 TEST ACCOUNTS  (password: Password@123)');
    console.log('═'.repeat(55));
    console.log('  👤 Admin     admin@fooddash.com');
    console.log('  👨‍🍳 Gordon    gordon@fooddash.com   Hell\'s Kitchen Burgers');
    console.log('  👨‍🍳 Jamie     jamie@fooddash.com    Jamie\'s Italian Kitchen');
    console.log('  👨‍🍳 Massimo   massimo@fooddash.com  Sakura Sushi Bar');
    console.log('  🛒 Customer  customer@fooddash.com');
    console.log('  🛒 Sarah     sarah@fooddash.com');
    console.log('═'.repeat(55));
    console.log(`  🍔 4 restaurants | 18 menu items | ${allOrders.length} orders`);
    console.log(`  ⭐ ${savedReviews.length} reviews | 💰 ${txToInsert.length} transactions`);
    console.log(`  💵 Total platform revenue: $${totalRevenue.toFixed(2)}`);
    console.log('  🎟️  Promo codes: WELCOME20 | SAVE5 | FOODDASH10');
    console.log('  ⚠️  5 pending withdrawals for admin to approve');
    console.log('═'.repeat(55) + '\n');
    process.exit(0);
  } catch (error) {
    console.error('❌ Seed error:', error);
    process.exit(1);
  }
};

seedDatabase();
