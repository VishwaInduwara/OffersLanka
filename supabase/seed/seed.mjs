// Development seed for OffersLanka.
// Every offer, merchant and installment plan created here is fictional demo data
// and is flagged with is_demo = true. Never run against production.
//
// Usage: node supabase/seed/seed.mjs
import pg from 'pg'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const envFile = path.join(root, '.env.development.local')
try {
  for (const line of readFileSync(envFile, 'utf8').split('\n')) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/)
    if (m) process.env[m[1]] ??= m[2].replace(/^["']|["']$/g, '')
  }
} catch {}

const raw = process.env.POSTGRES_URL_NON_POOLING || process.env.POSTGRES_URL
const url = new URL(raw)
url.searchParams.delete('sslmode')
const client = new pg.Client({ connectionString: url.toString(), ssl: { rejectUnauthorized: false } })

// ---------- date helpers (relative to today, Asia/Colombo) ----------
const DAY = 86400000
const todayLK = () => {
  const now = new Date(Date.now() + 5.5 * 3600000)
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()))
}
const TODAY = todayLK()
const iso = (d) => d.toISOString().slice(0, 10)
const addDays = (d, n) => new Date(d.getTime() + n * DAY)
const day = (offset) => iso(addDays(TODAY, offset))

// ---------- reference data ----------
const DISTRICTS = [
  'Colombo', 'Gampaha', 'Kalutara', 'Kandy', 'Matale', 'Nuwara Eliya', 'Galle', 'Matara',
  'Hambantota', 'Jaffna', 'Kilinochchi', 'Mannar', 'Vavuniya', 'Mullaitivu', 'Batticaloa',
  'Ampara', 'Trincomalee', 'Kurunegala', 'Puttalam', 'Anuradhapura', 'Polonnaruwa', 'Badulla',
  'Monaragala', 'Ratnapura', 'Kegalle',
]
const slugify = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')

const CITIES = [
  ['Colombo', 'Colombo', 6.9271, 79.8612],
  ['Dehiwala', 'Colombo', 6.8511, 79.8655],
  ['Nugegoda', 'Colombo', 6.8649, 79.8997],
  ['Negombo', 'Gampaha', 7.2083, 79.8358],
  ['Gampaha', 'Gampaha', 7.0917, 79.9997],
  ['Kalutara', 'Kalutara', 6.5854, 79.9607],
  ['Kandy', 'Kandy', 7.2906, 80.6337],
  ['Matale', 'Matale', 7.4675, 80.6234],
  ['Nuwara Eliya', 'Nuwara Eliya', 6.9497, 80.7891],
  ['Galle', 'Galle', 6.0535, 80.221],
  ['Matara', 'Matara', 5.9485, 80.5353],
  ['Hambantota', 'Hambantota', 6.1429, 81.1212],
  ['Jaffna', 'Jaffna', 9.6615, 80.0255],
  ['Vavuniya', 'Vavuniya', 8.7514, 80.4971],
  ['Batticaloa', 'Batticaloa', 7.7102, 81.6924],
  ['Ampara', 'Ampara', 7.2975, 81.6747],
  ['Trincomalee', 'Trincomalee', 8.5874, 81.2152],
  ['Kurunegala', 'Kurunegala', 7.4863, 80.3623],
  ['Puttalam', 'Puttalam', 8.0362, 79.8283],
  ['Anuradhapura', 'Anuradhapura', 8.3114, 80.4037],
  ['Polonnaruwa', 'Polonnaruwa', 7.9403, 81.0188],
  ['Badulla', 'Badulla', 6.9934, 81.055],
  ['Monaragala', 'Monaragala', 6.8728, 81.3507],
  ['Ratnapura', 'Ratnapura', 6.6828, 80.3992],
  ['Kegalle', 'Kegalle', 7.2513, 80.3464],
  ['Embilipitiya', 'Ratnapura', 6.3439, 80.85],
]

const CATEGORIES = [
  ['fashion', 'Fashion', 'විලාසිතා', 'ஆடை', 'shirt'],
  ['electronics', 'Electronics', 'ඉලෙක්ට්‍රොනික', 'மின்னணுவியல்', 'laptop'],
  ['mobile-phones', 'Mobile Phones', 'ජංගම දුරකථන', 'மொபைல் போன்கள்', 'smartphone'],
  ['groceries', 'Groceries', 'සිල්ලර බඩු', 'மளிகை', 'shopping-basket'],
  ['restaurants', 'Restaurants', 'අවන්හල්', 'உணவகங்கள்', 'utensils'],
  ['food-delivery', 'Food Delivery', 'ආහාර බෙදාහැරීම', 'உணவு டெலிவரி', 'bike'],
  ['hotels', 'Hotels', 'හෝටල්', 'ஹோட்டல்கள்', 'hotel'],
  ['travel', 'Travel', 'සංචාර', 'பயணம்', 'plane'],
  ['fuel', 'Fuel', 'ඉන්ධන', 'எரிபொருள்', 'fuel'],
  ['entertainment', 'Entertainment', 'විනෝදාස්වාදය', 'பொழுதுபோக்கு', 'film'],
  ['education', 'Education', 'අධ්‍යාපනය', 'கல்வி', 'graduation-cap'],
  ['healthcare', 'Healthcare', 'සෞඛ්‍ය', 'சுகாதாரம்', 'heart-pulse'],
  ['online-shopping', 'Online Shopping', 'ඔන්ලයින් සාප්පු', 'ஆன்லைன் ஷாப்பிங்', 'shopping-cart'],
  ['home-appliances', 'Home Appliances', 'ගෘහ උපකරණ', 'வீட்டு உபகரணங்கள்', 'washing-machine'],
  ['furniture', 'Furniture', 'ගෘහ භාණ්ඩ', 'தளவாடங்கள்', 'sofa'],
  ['automobile', 'Automobile', 'මෝටර් රථ', 'மோட்டார் வாகனம்', 'car'],
  ['beauty', 'Beauty & Personal Care', 'සුන්දරත්වය', 'அழகு', 'sparkles'],
  ['installment-plans', 'Installment Plans', 'වාරික සැලසුම්', 'தவணை திட்டங்கள்', 'credit-card'],
]

const BANKS = [
  ['boc', 'Bank of Ceylon', 'BOC', '#1e40af'],
  ['lolc', 'LOLC Finance', 'LOLC', '#0f766e'],
  ['commercial-bank', 'Commercial Bank of Ceylon', 'ComBank', '#7c2d12'],
  ['sampath', 'Sampath Bank', 'Sampath', '#9a3412'],
  ['hnb', 'Hatton National Bank', 'HNB', '#166534'],
  ['seylan', 'Seylan Bank', 'Seylan', '#1d4ed8'],
  ['peoples', "People's Bank", 'People\'s', '#b91c1c'],
  ['ntb', 'Nations Trust Bank', 'NTB', '#0e7490'],
  ['dfcc', 'DFCC Bank', 'DFCC', '#4338ca'],
  ['ndb', 'NDB Bank', 'NDB', '#be185d'],
  ['panasia', 'Pan Asia Bank', 'Pan Asia', '#a16207'],
  ['amana', 'Amana Bank', 'Amana', '#047857'],
]

// card product blueprints per bank: [kind, network, tier, label]
const CARD_BLUEPRINTS = [
  ['credit', 'visa', 'Platinum', 'Visa Platinum Credit'],
  ['credit', 'mastercard', 'Gold', 'Mastercard Gold Credit'],
  ['debit', 'visa', null, 'Visa Debit'],
  ['credit', 'mastercard', 'World', 'World Mastercard Credit'],
  ['debit', 'mastercard', null, 'Mastercard Debit'],
]

const MERCHANTS = [
  { slug: 'ceylon-threads', name: 'Ceylon Threads', category: 'fashion', description: 'Contemporary Sri Lankan clothing and fabrics.', cities: ['Colombo', 'Kandy', 'Galle'] },
  { slug: 'island-gadget-hub', name: 'Island Gadget Hub', category: 'electronics', description: 'Laptops, TVs and smart devices with islandwide delivery.', cities: ['Colombo', 'Nugegoda', 'Kandy'] },
  { slug: 'island-mobile-mart', name: 'Island Mobile Mart', category: 'mobile-phones', description: 'Smartphones, tablets and accessories.', cities: ['Colombo', 'Negombo', 'Matara', 'Jaffna'] },
  { slug: 'green-basket', name: 'Green Basket Supermarket', category: 'groceries', description: 'Fresh produce and household groceries.', cities: ['Colombo', 'Dehiwala', 'Nugegoda', 'Gampaha', 'Kandy'] },
  { slug: 'spice-route-kitchen', name: 'Spice Route Kitchen', category: 'restaurants', description: 'Sri Lankan and South Indian dining.', cities: ['Colombo', 'Nugegoda', 'Kandy', 'Galle'] },
  { slug: 'quickbite-express', name: 'QuickBite Express', category: 'food-delivery', description: 'Food delivery from partner restaurants.', cities: ['Colombo', 'Dehiwala', 'Nugegoda'] },
  { slug: 'serendib-escapes', name: 'Serendib Escapes', category: 'travel', description: 'Holiday packages and domestic flights.', cities: ['Colombo'] },
  { slug: 'ceylon-stay-hotels', name: 'Ceylon Stay Hotels', category: 'hotels', description: 'Boutique hotels across the island.', cities: ['Kandy', 'Nuwara Eliya', 'Galle', 'Matara', 'Trincomalee'] },
  { slug: 'autocare-lanka', name: 'AutoCare Lanka', category: 'fuel', description: 'Fuel stations and vehicle servicing.', cities: ['Colombo', 'Gampaha', 'Kurunegala', 'Kandy'] },
  { slug: 'cinemalanka', name: 'CinemaLanka', category: 'entertainment', description: 'Cinemas and family entertainment centres.', cities: ['Colombo', 'Nugegoda', 'Kandy'] },
  { slug: 'brightminds-academy', name: 'BrightMinds Academy', category: 'education', description: 'IT and professional skills courses.', cities: ['Colombo', 'Nugegoda'] },
  { slug: 'medicare-plus', name: 'MediCare Plus Pharmacy', category: 'healthcare', description: 'Pharmacies and health products.', cities: ['Colombo', 'Dehiwala', 'Kandy', 'Galle', 'Matara'] },
  { slug: 'homestyle-furniture', name: 'HomeStyle Furniture', category: 'furniture', description: 'Furniture and home decor.', cities: ['Colombo', 'Gampaha', 'Kandy'] },
  { slug: 'glow-beauty-bar', name: 'Glow Beauty Bar', category: 'beauty', description: 'Salon services and personal care.', cities: ['Colombo', 'Nugegoda', 'Kandy'] },
  { slug: 'shoplk-online', name: 'ShopLK Online', category: 'online-shopping', description: 'Online marketplace for electronics, fashion and more.', cities: ['Colombo'] },
]

const CATEGORY_OF_MERCHANT = Object.fromEntries(MERCHANTS.map((m) => [m.slug, m.category]))

// ---------- offers ----------
// endOffset: days from today (negative = already expired)
const OFFERS = [
  // --- percentage, capped, active ---
  { slug: 'ceylon-threads-visa-weekend-25', title: '25% off fashion with Visa credit cards', merchant: 'ceylon-threads', bank: 'commercial-bank', type: 'percentage', percent: 25, max: 5000, min: 6000, start: -10, end: 21, weekdays: [5, 6, 0], verified: true, featured: true, cards: { kind: 'credit', network: 'visa' }, cities: ['Colombo', 'Kandy'], cats: ['fashion', 'online-shopping'], terms: 'Maximum discount Rs. 5,000. Valid on full-priced items only. Saturdays, Sundays and Fridays.' },
  { slug: 'island-gadget-hub-boc-15', title: '15% off laptops and TVs with BOC cards', merchant: 'island-gadget-hub', bank: 'boc', type: 'percentage', percent: 15, max: 12000, min: 25000, start: -20, end: 45, verified: true, featured: true, allBankCards: true, cities: ['Colombo', 'Nugegoda', 'Kandy'], cats: ['electronics'], terms: 'Maximum discount Rs. 12,000. Minimum spend Rs. 25,000.' },
  { slug: 'green-basket-sampath-10', title: '10% off groceries with Sampath cards', merchant: 'green-basket', bank: 'sampath', type: 'percentage', percent: 10, max: 2500, min: 3000, start: -15, end: 30, weekdays: [1, 2, 3, 4, 5], verified: true, allBankCards: true, cities: ['Colombo', 'Dehiwala', 'Nugegoda', 'Gampaha', 'Kandy'], cats: ['groceries'], terms: 'Maximum discount Rs. 2,500 per day. Weekdays only.' },
  { slug: 'spice-route-hnb-dine-20', title: '20% off dining with HNB credit cards', merchant: 'spice-route-kitchen', bank: 'hnb', type: 'percentage', percent: 20, max: 3000, min: 2000, start: -5, end: 40, verified: true, cards: { kind: 'credit' }, cities: ['Colombo', 'Nugegoda', 'Kandy', 'Galle'], cats: ['restaurants'], terms: 'Dine-in only. Maximum discount Rs. 3,000 per bill.' },
  { slug: 'quickbite-peoples-rs400', title: 'Rs. 400 off food delivery orders', merchant: 'quickbite-express', bank: 'peoples', type: 'fixed', fixed: 400, min: 2000, start: -12, end: 18, verified: true, onlineOnly: true, promo: 'QUICK400', allBankCards: true, cities: ['Colombo', 'Dehiwala', 'Nugegoda'], cats: ['food-delivery'], terms: 'Minimum order Rs. 2,000. Once per user per week.' },
  { slug: 'ceylon-stay-seylan-cashback-15', title: '15% cashback on hotel stays with Seylan cards', merchant: 'ceylon-stay-hotels', bank: 'seylan', type: 'cashback', percent: 15, max: 15000, min: 20000, start: -8, end: 60, verified: true, cards: { kind: 'credit', network: 'visa' }, cities: ['Kandy', 'Nuwara Eliya', 'Galle', 'Matara', 'Trincomalee'], cats: ['hotels', 'travel'], terms: 'Cashback credited within 45 days of checkout. Stays booked directly with the hotel.' },
  { slug: 'island-mobile-mart-ntb-12', title: '12% off smartphones with NTB credit cards', merchant: 'island-mobile-mart', bank: 'ntb', type: 'percentage', percent: 12, max: 10000, min: 20000, start: -4, end: 25, verified: true, cards: { kind: 'credit' }, cities: ['Colombo', 'Negombo', 'Matara', 'Jaffna'], cats: ['mobile-phones'], terms: 'Maximum discount Rs. 10,000. Selected models only.' },
  { slug: 'autocare-dfcc-fuel-rs1000', title: 'Rs. 1,000 off fuel with DFCC debit cards', merchant: 'autocare-lanka', bank: 'dfcc', type: 'fixed', fixed: 1000, min: 10000, start: -30, end: 15, verified: true, cards: { kind: 'debit' }, cities: ['Colombo', 'Gampaha', 'Kurunegala', 'Kandy'], cats: ['fuel', 'automobile'], terms: 'Valid on fuel purchases of Rs. 10,000 or more. One redemption per card per month.' },
  { slug: 'cinemalanka-ndb-buy-one-get-one', title: 'Buy one get one free movie tickets', merchant: 'cinemalanka', bank: 'ndb', type: 'percentage', percent: 50, max: 1500, min: 1500, start: -9, end: 35, weekdays: [1, 2, 3], verified: true, allBankCards: true, cities: ['Colombo', 'Nugegoda', 'Kandy'], cats: ['entertainment'], terms: 'Second ticket of equal value is free. Maximum discount Rs. 1,500. Mondays to Wednesdays.' },
  { slug: 'glow-beauty-panasia-18', title: '18% off salon services with Pan Asia cards', merchant: 'glow-beauty-bar', bank: 'panasia', type: 'percentage', percent: 18, max: 3500, min: 2500, start: -6, end: 50, verified: true, allBankCards: true, cities: ['Colombo', 'Nugegoda', 'Kandy'], cats: ['beauty'], terms: 'Excludes bridal packages.' },
  { slug: 'homestyle-amana-15', title: '15% off furniture with Amana Bank cards', merchant: 'homestyle-furniture', bank: 'amana', type: 'percentage', percent: 15, max: 20000, min: 30000, start: -3, end: 28, verified: true, allBankCards: true, cities: ['Colombo', 'Gampaha', 'Kandy'], cats: ['furniture'], terms: 'Maximum discount Rs. 20,000.' },
  { slug: 'shoplk-lolc-10', title: '10% off online orders with LOLC cards', merchant: 'shoplk-online', bank: 'lolc', type: 'percentage', percent: 10, max: 4000, min: 5000, start: -14, end: 22, verified: true, onlineOnly: true, promo: 'SHOPLK10', allBankCards: true, cats: ['online-shopping', 'electronics', 'fashion'], terms: 'Maximum discount Rs. 4,000. Use promo code at checkout.' },
  // --- merchant-wide (no bank) ---
  { slug: 'ceylon-threads-avurudu-collection', title: 'Avurudu collection: up to 30% off', merchant: 'ceylon-threads', bank: null, type: 'percentage', percent: 30, max: 4500, min: 0, start: -2, end: 12, verified: true, featured: true, cities: ['Colombo', 'Kandy', 'Galle'], cats: ['fashion'], terms: 'Discount varies by product. No minimum spend.' },
  { slug: 'green-basket-fresh-produce-rs200', title: 'Rs. 200 off fresh produce baskets', merchant: 'green-basket', bank: null, type: 'fixed', fixed: 200, min: 1500, start: -7, end: 20, verified: true, cities: ['Colombo', 'Nugegoda'], cats: ['groceries'], terms: 'Valid on baskets of Rs. 1,500 or more.' },
  { slug: 'spice-route-lunch-rs750', title: 'Weekday lunch: Rs. 750 off your bill', merchant: 'spice-route-kitchen', bank: null, type: 'fixed', fixed: 750, min: 4000, start: -11, end: 16, weekdays: [1, 2, 3, 4, 5], verified: true, cities: ['Colombo', 'Nugegoda'], cats: ['restaurants'], terms: 'Valid 11:30 AM to 3:00 PM on weekdays.' },
  { slug: 'quickbite-first-order-500', title: 'Rs. 500 off your first delivery order', merchant: 'quickbite-express', bank: null, type: 'fixed', fixed: 500, min: 1500, start: -20, end: 30, verified: true, onlineOnly: true, promo: 'WELCOME500', cities: ['Colombo', 'Dehiwala', 'Nugegoda'], cats: ['food-delivery'], terms: 'New customers only. One use per account.' },
  { slug: 'serendib-weekend-escapes-15', title: 'Weekend escapes: 15% off holiday packages', merchant: 'serendib-escapes', bank: null, type: 'percentage', percent: 15, max: 25000, min: 50000, start: -18, end: 24, weekdays: [5, 6, 0], verified: true, onlineOnly: true, cities: ['Colombo'], cats: ['travel', 'hotels'], terms: 'Maximum discount Rs. 25,000. Bookings made Friday to Sunday.' },
  { slug: 'autocare-service-10', title: '10% off vehicle servicing', merchant: 'autocare-lanka', bank: null, type: 'percentage', percent: 10, max: 5000, min: 8000, start: -25, end: 14, verified: true, cities: ['Colombo', 'Gampaha', 'Kurunegala'], cats: ['automobile'], terms: 'Maximum discount Rs. 5,000. Labour only.' },
  { slug: 'brightminds-early-bird-10', title: 'Early bird: 10% off course fees', merchant: 'brightminds-academy', bank: null, type: 'percentage', percent: 10, max: 8000, min: 15000, start: -1, end: 19, verified: true, onlineOnly: true, cities: ['Colombo', 'Nugegoda'], cats: ['education'], terms: 'Valid for registrations completed online.' },
  { slug: 'medicare-wellness-12', title: '12% off wellness products', merchant: 'medicare-plus', bank: null, type: 'percentage', percent: 12, max: 2000, min: 2000, start: -10, end: 27, verified: true, cities: ['Colombo', 'Dehiwala', 'Kandy', 'Galle', 'Matara'], cats: ['healthcare'], terms: 'Excludes prescription medicines.' },
  { slug: 'cinemalanka-family-rs1000', title: 'Rs. 1,000 off family combo pack', merchant: 'cinemalanka', bank: null, type: 'fixed', fixed: 1000, min: 5000, start: -3, end: 17, verified: true, cities: ['Colombo', 'Nugegoda'], cats: ['entertainment'], terms: 'Includes 4 tickets, popcorn and drinks.' },
  // --- cashback offers ---
  { slug: 'island-gadget-hub-weekend-cashback-2500', title: 'Rs. 2,500 cashback on weekend electronics', merchant: 'island-gadget-hub', bank: 'boc', type: 'cashback', fixed: 2500, min: 40000, start: -10, end: 23, weekdays: [6, 0], verified: true, allBankCards: true, cities: ['Colombo', 'Nugegoda'], cats: ['electronics'], terms: 'Cashback credited to the card statement within 30 days.' },
  { slug: 'ceylon-threads-cashback-10', title: '10% cashback on orders over Rs. 10,000', merchant: 'ceylon-threads', bank: 'sampath', type: 'cashback', percent: 10, max: 3000, min: 10000, start: -13, end: 26, verified: true, onlineOnly: true, cards: { kind: 'credit' }, cats: ['fashion', 'online-shopping'], terms: 'Maximum cashback Rs. 3,000. Online orders only.' },
  // --- zero interest installments ---
  { slug: 'island-mobile-mart-0-interest-24', title: '0% interest: 24-month smartphone installments', merchant: 'island-mobile-mart', bank: 'commercial-bank', type: 'installment', percent: 0, min: 50000, start: -15, end: 45, verified: true, cards: { kind: 'credit', network: 'visa' }, cities: ['Colombo', 'Negombo', 'Matara', 'Jaffna'], cats: ['mobile-phones', 'installment-plans'], installments: { title: '0% installment — 12 / 24 months', min: 50000, months: [12, 24], method: 'zero', rate: 0, fee: 0, basis: 'charged' }, terms: 'Installment plan on final charged amount. Minimum installment transaction Rs. 50,000.' },
  { slug: 'homestyle-0-interest-12', title: '0% interest: 12-month furniture installments', merchant: 'homestyle-furniture', bank: 'hnb', type: 'installment', percent: 0, min: 25000, start: -12, end: 35, verified: true, allBankCards: true, cities: ['Colombo', 'Gampaha', 'Kandy'], cats: ['furniture', 'installment-plans'], installments: { title: '0% installment — 6 / 12 months', min: 25000, months: [6, 12], method: 'zero', rate: 0, fee: 0, basis: 'charged' }, terms: 'Minimum installment transaction Rs. 25,000.' },
  { slug: 'island-gadget-hub-0-interest-36', title: '0% interest: 36-month home appliance plans', merchant: 'island-gadget-hub', bank: 'ndb', type: 'installment', percent: 0, min: 75000, start: -9, end: 40, verified: true, cards: { kind: 'credit' }, cities: ['Colombo', 'Nugegoda', 'Kandy'], cats: ['electronics', 'home-appliances', 'installment-plans'], installments: { title: '0% installment — 12 / 24 / 36 months', min: 75000, months: [12, 24, 36], method: 'zero', rate: 0, fee: 0, basis: 'charged' }, terms: 'Minimum installment transaction Rs. 75,000.' },
  { slug: 'homestyle-12-discount-6m-installment', title: '12% off + 6-month installment plan', merchant: 'homestyle-furniture', bank: 'seylan', type: 'percentage', percent: 12, max: 15000, min: 20000, start: -6, end: 30, verified: true, cards: { kind: 'credit' }, cities: ['Colombo', 'Gampaha', 'Kandy'], cats: ['furniture', 'installment-plans'], installments: { title: 'Flat-rate installment — 6 months', min: 10000, months: [6], method: 'flat', rate: 14, fee: 500, basis: 'charged' }, terms: 'Installment minimum applies to the amount charged after the discount.' },
  { slug: 'island-gadget-hub-24-reducing', title: '24-month reducing-balance installment on laptops', merchant: 'island-gadget-hub', bank: 'commercial-bank', type: 'percentage', percent: 8, max: 9000, min: 30000, start: -7, end: 33, verified: true, cards: { kind: 'credit' }, cities: ['Colombo', 'Nugegoda'], cats: ['electronics', 'installment-plans'], installments: { title: 'Reducing-balance installment — 24 months', min: 10000, months: [12, 24], method: 'reducing', rate: 16, fee: 1000, basis: 'charged' }, terms: 'Interest calculated on the reducing balance. Processing fee Rs. 1,000.' },
  // --- expiring soon (within 3 days) ---
  { slug: 'spice-route-dessert-15-ending', title: '15% off desserts', merchant: 'spice-route-kitchen', bank: null, type: 'percentage', percent: 15, max: 1000, min: 1000, start: -20, end: 2, verified: true, weekdays: [1, 2, 3, 4, 5], cities: ['Colombo', 'Nugegoda'], cats: ['restaurants'], terms: 'Valid on desserts only.' },
  { slug: 'medicare-vitamins-rs500-ending', title: 'Rs. 500 off vitamin purchases', merchant: 'medicare-plus', bank: null, type: 'fixed', fixed: 500, min: 3000, start: -25, end: 3, verified: true, cities: ['Colombo', 'Dehiwala', 'Kandy', 'Galle', 'Matara'], cats: ['healthcare'], terms: 'Valid on vitamin and supplement products.' },
  { slug: 'glow-beauty-mens-grooming-20-ending', title: '20% off men\'s grooming', merchant: 'glow-beauty-bar', bank: 'peoples', type: 'percentage', percent: 20, max: 2000, min: 2500, start: -18, end: 1, verified: true, cards: { kind: 'debit' }, cities: ['Colombo', 'Nugegoda'], cats: ['beauty'], terms: 'Valid on grooming services.' },
  // --- upcoming (start in future) ---
  { slug: 'island-mobile-mart-accessory-sale-20', title: '20% off accessories: next month', merchant: 'island-mobile-mart', bank: 'boc', type: 'percentage', percent: 20, max: 3000, min: 2000, start: 5, end: 35, verified: true, allBankCards: true, cities: ['Colombo', 'Negombo', 'Jaffna'], cats: ['mobile-phones'], terms: 'Starts next week.' },
  { slug: 'green-basket-bulk-week-18', title: '18% off bulk grocery orders', merchant: 'green-basket', bank: null, type: 'percentage', percent: 18, max: 3000, min: 8000, start: 7, end: 37, verified: true, cities: ['Colombo', 'Nugegoda', 'Gampaha'], cats: ['groceries'], terms: 'Bulk orders only.' },
  { slug: 'cinemalanka-premiere-30', title: '30% off premiere week tickets', merchant: 'cinemalanka', bank: null, type: 'percentage', percent: 30, max: 1200, min: 1000, start: 3, end: 24, verified: true, cities: ['Colombo', 'Nugegoda'], cats: ['entertainment'], terms: 'Premiere week only.' },
  { slug: 'shoplk-flash-sale-25', title: '25% off flash sale (pending review)', merchant: 'shoplk-online', bank: 'sampath', type: 'percentage', percent: 25, max: 5000, min: 6000, start: 10, end: 17, verified: false, onlineOnly: true, allBankCards: true, cats: ['online-shopping'], terms: 'Flash sale pricing applies during the campaign window.', pending: true },
  { slug: 'ceylon-stay-offseason-30', title: '30% off off-season stays (pending review)', merchant: 'ceylon-stay-hotels', bank: null, type: 'percentage', percent: 30, max: 20000, min: 25000, start: 14, end: 60, verified: false, cities: ['Kandy', 'Nuwara Eliya', 'Trincomalee'], cats: ['hotels', 'travel'], terms: 'Off-season bookings only.', pending: true },
  // --- expired ---
  { slug: 'ceylon-threads-new-year-flash-40', title: '40% off New Year clearance (expired)', merchant: 'ceylon-threads', bank: null, type: 'percentage', percent: 40, max: 6000, min: 5000, start: -60, end: -10, verified: true, cities: ['Colombo', 'Kandy'], cats: ['fashion'], terms: 'Clearance sale.' },
  { slug: 'island-gadget-hub-mega-sale-20', title: 'Mega electronics sale 20% (expired)', merchant: 'island-gadget-hub', bank: 'boc', type: 'percentage', percent: 20, max: 15000, min: 20000, start: -45, end: -5, verified: true, allBankCards: true, cities: ['Colombo'], cats: ['electronics'], terms: 'Mega sale.' },
  { slug: 'green-basket-weekly-cashback-5', title: '5% grocery cashback (expired)', merchant: 'green-basket', bank: 'hnb', type: 'cashback', percent: 5, max: 1000, min: 2000, start: -50, end: -2, verified: true, allBankCards: true, cities: ['Colombo'], cats: ['groceries'], terms: 'Weekly cashback.' },
  // --- more active variety ---
  { slug: 'island-mobile-mart-boc-rs2000', title: 'Rs. 2,000 off phone accessories with BOC cards', merchant: 'island-mobile-mart', bank: 'boc', type: 'fixed', fixed: 2000, min: 8000, start: -2, end: 26, verified: true, allBankCards: true, cities: ['Colombo', 'Kandy', 'Galle', 'Matara'], cats: ['mobile-phones'], terms: 'Minimum spend Rs. 8,000 on accessories.' },
  { slug: 'green-basket-weekend-15', title: '15% off weekend grocery baskets', merchant: 'green-basket', bank: null, type: 'percentage', percent: 15, max: 1800, min: 2500, start: -5, end: 20, weekdays: [6, 0], verified: true, cities: ['Colombo', 'Dehiwala', 'Nugegoda', 'Gampaha', 'Kandy'], cats: ['groceries'], terms: 'Saturdays and Sundays only. Maximum discount Rs. 1,800.' },
  { slug: 'quickbite-lolc-cashback-10', title: '10% cashback on food delivery with LOLC cards', merchant: 'quickbite-express', bank: 'lolc', type: 'cashback', percent: 10, max: 1200, min: 1200, start: -8, end: 21, verified: true, onlineOnly: true, allBankCards: true, cities: ['Colombo', 'Dehiwala', 'Nugegoda'], cats: ['food-delivery'], terms: 'Maximum cashback Rs. 1,200 per month.' },
  { slug: 'autocare-dfcc-lubricants-20', title: '20% off lubricants with DFCC credit cards', merchant: 'autocare-lanka', bank: 'dfcc', type: 'percentage', percent: 20, max: 4000, min: 5000, start: -16, end: 29, verified: true, cards: { kind: 'credit' }, cities: ['Colombo', 'Gampaha', 'Kurunegala', 'Kandy'], cats: ['automobile'], terms: 'Valid on engine oil and lubricants.' },
  { slug: 'serendib-ndb-airfare-12', title: '12% off domestic airfares with NDB cards', merchant: 'serendib-escapes', bank: 'ndb', type: 'percentage', percent: 12, max: 18000, min: 30000, start: -11, end: 31, verified: true, cards: { kind: 'credit', network: 'mastercard' }, onlineOnly: true, cities: ['Colombo'], cats: ['travel'], terms: 'Maximum discount Rs. 18,000.' },
  { slug: 'brightminds-ntb-cashback-8000', title: 'Rs. 8,000 cashback on IT courses with NTB cards', merchant: 'brightminds-academy', bank: 'ntb', type: 'cashback', fixed: 8000, min: 60000, start: -9, end: 42, verified: true, allBankCards: true, cities: ['Colombo', 'Nugegoda'], cats: ['education'], terms: 'Cashback applied after course enrolment is confirmed.' },
  { slug: 'cinemalanka-sampath-combo-15', title: '15% off snacks combo with Sampath cards', merchant: 'cinemalanka', bank: 'sampath', type: 'percentage', percent: 15, max: 800, min: 1000, start: -4, end: 15, verified: true, cards: { kind: 'debit' }, cities: ['Colombo', 'Nugegoda', 'Kandy', 'Galle'], cats: ['entertainment'], terms: 'Valid at snack counters only.' },
  { slug: 'shoplk-amana-rs1500', title: 'Rs. 1,500 off first app order with Amana cards', merchant: 'shoplk-online', bank: 'amana', type: 'fixed', fixed: 1500, min: 7500, start: -13, end: 19, verified: true, onlineOnly: true, allBankCards: true, cats: ['online-shopping'], terms: 'First order via the ShopLK mobile app.' },
  { slug: 'glow-beauty-avurudu-hair-25', title: '25% off hair treatments for Avurudu', merchant: 'glow-beauty-bar', bank: null, type: 'percentage', percent: 25, max: 5000, min: 4000, start: -1, end: 13, verified: true, cities: ['Colombo', 'Nugegoda', 'Kandy'], cats: ['beauty'], terms: 'Valid on hair treatments.' },
  { slug: 'medicare-eye-care-rs300', title: 'Rs. 300 off eye-care products', merchant: 'medicare-plus', bank: null, type: 'fixed', fixed: 300, min: 2000, start: -3, end: 24, verified: true, cities: ['Colombo', 'Dehiwala', 'Kandy', 'Galle', 'Matara'], cats: ['healthcare'], terms: 'Valid on eye-care products only.' },
  { slug: 'serendib-hotel-weekend-25', title: '25% off weekend hotel bookings with Commercial Bank cards', merchant: 'serendib-escapes', bank: 'commercial-bank', type: 'percentage', percent: 25, max: 20000, min: 30000, start: -6, end: 27, weekdays: [5, 6, 0], verified: true, cards: { kind: 'credit' }, onlineOnly: true, cities: ['Colombo'], cats: ['travel', 'hotels'], terms: 'Weekend bookings only, Friday to Sunday.' },
  { slug: 'homestyle-panasia-cashback-5', title: '5% cashback on home decor with Pan Asia cards', merchant: 'homestyle-furniture', bank: 'panasia', type: 'cashback', percent: 5, max: 6000, min: 15000, start: -17, end: 23, verified: true, allBankCards: true, cities: ['Colombo', 'Gampaha'], cats: ['furniture'], terms: 'Maximum cashback Rs. 6,000.' },
  { slug: 'green-basket-installment-6m', title: 'Groceries on 6-month 0% installments', merchant: 'green-basket', bank: null, type: 'installment', percent: 0, min: 10000, start: -2, end: 40, verified: true, cities: ['Colombo', 'Nugegoda'], cats: ['groceries', 'installment-plans'], installments: { title: '0% installment — 3 / 6 months', min: 10000, months: [3, 6], method: 'zero', rate: 0, fee: 0, basis: 'charged' }, terms: 'Minimum installment transaction Rs. 10,000.' },
]

const INSTALLMENT_PLANS = [
  { bank: 'boc', merchant: 'island-gadget-hub', title: 'BOC 0% installment — 6 / 12 / 24 months', min: 25000, months: [6, 12, 24], method: 'zero', rate: 0, fee: 0, basis: 'charged', terms: 'Minimum installment transaction Rs. 25,000. Based on final charged amount.' },
  { bank: 'commercial-bank', merchant: 'island-gadget-hub', title: 'Commercial Bank 0% installment — 12 / 24 months', min: 50000, months: [12, 24], method: 'zero', rate: 0, fee: 0, basis: 'charged', terms: 'Minimum installment transaction Rs. 50,000.' },
  { bank: 'hnb', merchant: 'homestyle-furniture', title: 'HNB flat-rate installment — 6 / 12 months', min: 10000, months: [6, 12], method: 'flat', rate: 14, fee: 500, basis: 'charged', terms: 'Flat annual rate 14%. Processing fee Rs. 500.' },
  { bank: 'sampath', merchant: 'island-gadget-hub', title: 'Sampath reducing-balance plan — 24 months', min: 20000, months: [12, 24], method: 'reducing', rate: 16.5, fee: 1000, basis: 'original', terms: 'Reducing balance at 16.5% p.a. Minimum applies to the original purchase.' },
  { bank: 'seylan', merchant: 'homestyle-furniture', title: 'Seylan flat-rate plan — 12 / 24 / 36 months', min: 15000, months: [12, 24, 36], method: 'flat', rate: 12, fee: 800, basis: 'charged', terms: 'Flat annual rate 12%.' },
  { bank: 'ndb', merchant: 'island-mobile-mart', title: 'NDB 0% installment — 12 / 24 months', min: 10000, months: [12, 24], method: 'zero', rate: 0, fee: null, basis: 'charged', terms: 'Processing fee not disclosed in the demo terms.' },
]

const SOURCES = [
  { name: 'Demo fixture: bank offer listing (HTML)', institution: 'Demo Fixture Feed', url: 'https://fixtures.offerslanka.lk/demo-bank-offers.html', domain: 'fixtures.offerslanka.lk', type: 'html', permission: 'approved', method: 'cheerio-adapter', active: true, demo: true },
  { name: 'Demo fixture: merchant promos (JSON)', institution: 'Demo Fixture Feed', url: 'https://fixtures.offerslanka.lk/demo-merchant-promos.json', domain: 'fixtures.offerslanka.lk', type: 'json', permission: 'approved', method: 'json-adapter', active: true, demo: true },
  { name: 'Example bank promotions page (not enabled)', institution: 'Example Bank', url: 'https://example.invalid/promotions', domain: 'example.invalid', type: 'html', permission: 'pending', method: 'cheerio-adapter', active: false, demo: false },
]

async function main() {
  await client.connect()
  try {
    await client.query('begin')

    // reset demo data only
    await client.query(`delete from public.offers where is_demo = true`)
    await client.query(`delete from public.installment_plans where is_demo = true`)
    await client.query(`delete from public.merchants where is_demo = true`)
    await client.query(`delete from public.card_products`)
    await client.query(`delete from public.banks`)
    await client.query(`delete from public.categories`)
    await client.query(`delete from public.cities`)
    await client.query(`delete from public.districts`)
    await client.query(`delete from public.source_registry where is_demo = true`)

    // districts
    const districtIds = {}
    for (const name of DISTRICTS) {
      const slug = slugify(name)
      const { rows } = await client.query(`insert into public.districts (slug, name) values ($1,$2) returning id`, [slug, name])
      districtIds[name] = rows[0].id
    }

    // cities
    const cityIds = {}
    for (const [name, district, lat, lng] of CITIES) {
      const { rows } = await client.query(
        `insert into public.cities (district_id, slug, name, latitude, longitude) values ($1,$2,$3,$4,$5) returning id`,
        [districtIds[district], slugify(name), name, lat, lng],
      )
      cityIds[name] = { id: rows[0].id, district: districtIds[district], lat, lng }
    }

    // categories
    const categoryIds = {}
    for (let i = 0; i < CATEGORIES.length; i++) {
      const [slug, name, si, ta, icon] = CATEGORIES[i]
      const { rows } = await client.query(
        `insert into public.categories (slug, name, name_si, name_ta, icon, sort_order) values ($1,$2,$3,$4,$5,$6) returning id`,
        [slug, name, si, ta, icon, i],
      )
      categoryIds[slug] = rows[0].id
    }

    // banks
    const bankIds = {}
    for (const [slug, name, short, color] of BANKS) {
      const { rows } = await client.query(
        `insert into public.banks (slug, name, short_name, accent_color) values ($1,$2,$3,$4) returning id`,
        [slug, name, short, color],
      )
      bankIds[slug] = rows[0].id
    }

    // card products
    const cardIdsByBank = {}
    for (const [bankSlug] of BANKS) {
      cardIdsByBank[bankSlug] = []
      for (const [kind, network, tier, label] of CARD_BLUEPRINTS) {
        const slug = `${bankSlug}-${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`
        const { rows } = await client.query(
          `insert into public.card_products (bank_id, slug, name, kind, network, tier) values ($1,$2,$3,$4,$5,$6) returning id, kind, network, tier, slug, name`,
          [bankIds[bankSlug], slug, label, kind, network, tier],
        )
        cardIdsByBank[bankSlug].push(rows[0])
      }
    }

    // merchants + branches
    const merchantIds = {}
    const branchIds = {}
    for (const m of MERCHANTS) {
      const { rows } = await client.query(
        `insert into public.merchants (slug, name, description, category_id, is_demo) values ($1,$2,$3,$4,true) returning id`,
        [m.slug, m.name, m.description, categoryIds[m.category]],
      )
      merchantIds[m.slug] = rows[0].id
      branchIds[m.slug] = []
      for (const cityName of m.cities) {
        const c = cityIds[cityName]
        const jitter = (Math.random() - 0.5) * 0.01
        const { rows: b } = await client.query(
          `insert into public.merchant_branches (merchant_id, name, city_id, district_id, address, latitude, longitude)
           values ($1,$2,$3,$4,$5,$6,$7) returning id`,
          [merchantIds[m.slug], `${m.name} — ${cityName}`, c.id, c.district, `${cityName}`, (c.lat + jitter).toFixed(6), (c.lng + jitter).toFixed(6)],
        )
        branchIds[m.slug].push({ id: b[0].id, city: cityName, idx: branchIds[m.slug].length })
      }
    }

    // offers
    let offerCount = 0
    for (const o of OFFERS) {
      const merchantCat = o.cats?.length ? o.cats : [CATEGORY_OF_MERCHANT[o.merchant]]
      const status = o.pending ? 'pending_review' : 'published'
      const verification = o.verified === false ? 'unverified' : 'verified'
      const { rows } = await client.query(
        `insert into public.offers (
          slug, title, description, merchant_id, bank_id, discount_type, discount_percent, fixed_amount, cashback_amount,
          max_discount, min_purchase, start_date, end_date, valid_weekdays, valid_from, valid_to, online_only,
          promo_code, terms, redemption_instructions, status, verification_status, verified_at, last_checked_at,
          is_demo, is_featured, published_at
        ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,true,$25,$26)
        returning id`,
        [
          o.slug, o.title,
          `${o.title} at ${MERCHANTS.find((m) => m.slug === o.merchant).name}. Demo offer for development preview only — not a real promotion.`,
          merchantIds[o.merchant], o.bank ? bankIds[o.bank] : null, o.type,
          o.percent && o.percent > 0 ? o.percent : null, o.fixed ?? null, o.fixed ?? null,
          o.max ?? null, o.min ?? 0, day(o.start), day(o.end), o.weekdays ?? [0, 1, 2, 3, 4, 5, 6],
          o.weekdays ? '11:30' : null, o.weekdays ? '22:30' : null, o.onlineOnly ?? false,
          o.promo ?? null, o.terms ?? null,
          'Present the offer at checkout or apply the promo code online. Demo data — terms are illustrative.',
          status, verification, verification === 'verified' ? new Date().toISOString() : null,
          new Date(Date.now() - 86400000).toISOString(), o.featured ?? false,
          status === 'published' ? new Date(Date.now() - 3 * 86400000).toISOString() : null,
        ],
      )
      const offerId = rows[0].id
      offerCount++

      // eligible cards
      if (o.bank) {
        const cards = cardIdsByBank[o.bank]
        const pick = cards.filter((c) => {
          if (o.cards) {
            if (o.cards.kind && c.kind !== o.cards.kind) return false
            if (o.cards.network && c.network !== o.cards.network) return false
            return true
          }
          return true
        })
        for (const c of pick) {
          await client.query(`insert into public.offer_cards (offer_id, card_product_id) values ($1,$2) on conflict do nothing`, [offerId, c.id])
        }
      }

      // categories
      for (const cat of new Set(merchantCat)) {
        await client.query(`insert into public.offer_categories (offer_id, category_id) values ($1,$2) on conflict do nothing`, [offerId, categoryIds[cat]])
      }

      // locations: offer-level cities (include all branches of merchant in those cities)
      const cities = o.cities ?? MERCHANTS.find((m) => m.slug === o.merchant).cities
      for (const branch of branchIds[o.merchant]) {
        if (cities.includes(branch.city)) {
          await client.query(`insert into public.offer_locations (offer_id, branch_id, city_id, district_id) values ($1,$2,$3,$4)`, [offerId, branch.id, cityIds[branch.city].id, cityIds[branch.city].district])
        }
      }

      // installment plan attached to offer
      if (o.installments) {
        const i = o.installments
        await client.query(
          `insert into public.installment_plans (offer_id, bank_id, merchant_id, title, min_amount, interest_method, annual_rate, months, processing_fee, amount_basis, terms, is_demo)
           values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,true)`,
          [offerId, o.bank ? bankIds[o.bank] : bankIds['commercial-bank'], merchantIds[o.merchant], i.title, i.min, i.method, i.rate, i.months, i.fee, i.basis, o.terms ?? null],
        )
      }
    }

    for (const p of INSTALLMENT_PLANS) {
      await client.query(
        `insert into public.installment_plans (bank_id, merchant_id, title, min_amount, interest_method, annual_rate, months, processing_fee, amount_basis, terms, is_demo)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,true)`,
        [bankIds[p.bank], merchantIds[p.merchant], p.title, p.min, p.method, p.rate, p.months, p.fee, p.basis, p.terms],
      )
    }

    for (const s of SOURCES) {
      await client.query(
        `insert into public.source_registry (name, institution, url, allowed_domain, source_type, permission_status, collection_method, schedule, is_active, status, is_demo)
         values ($1,$2,$3,$4,$5,$6,$7,'daily',$8,$9,$10)`,
        [s.name, s.institution, s.url, s.domain, s.type, s.permission, s.method, s.active, s.demo ? 'healthy' : 'idle', s.demo],
      )
    }

    await client.query(
      `insert into public.application_settings (key, value) values ('recommendation_weights', '{"savings":40,"location":25,"category":20,"urgency":10,"preferences":5}'::jsonb)
       on conflict (key) do nothing`,
    )

    await client.query('commit')
    console.log(`Seeded ${DISTRICTS.length} districts, ${CITIES.length} cities, ${CATEGORIES.length} categories, ${BANKS.length} banks, ${MERCHANTS.length} merchants, ${offerCount} offers.`)
  } catch (e) {
    await client.query('rollback').catch(() => {})
    console.error('SEED ERROR:', e.message, e.detail ?? '')
    process.exitCode = 1
  } finally {
    await client.end()
  }
}

main()
