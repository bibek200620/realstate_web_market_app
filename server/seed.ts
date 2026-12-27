import { db } from './db';
import { hashPassword } from './security';

const neighbourhoods = [
  'Whitefield',
  'Indiranagar',
  'Koramangala',
  'JP Nagar',
  'Sarjapur',
  'Hebbal',
  'Yelahanka',
  'Electronic City',
  'Bannerghatta Road',
  'HSR Layout',
  'Marathahalli',
  'Jayanagar',
  'Rajajinagar',
  'Malleshwaram',
  'Basavanagudi',
  'Bellandur',
  'Brookefield',
  'Hennur',
  'Thanisandra',
  'Devanahalli',
  'Kengeri',
  'Banashankari',
  'BTM Layout',
  'Vijayanagar',
  'RT Nagar',
  'Jakkur',
  'Mahadevapura',
  'Kadubeesanahalli',
  'Hosur Road',
];
const types = ['Apartment', 'Villa', 'Plot', 'Commercial'];
const photos = [
  'apartment.jpg',
  'villa.jpg',
  'land.jpg',
  'office.jpg',
  'house.jpg',
  'living.jpg',
  'garden.jpg',
  'pool.jpg',
  'building.jpg',
  'interior.jpg',
];
const names = [
  'Palm Grove Residence',
  'The Green Courtyard',
  'Indiranagar Garden Flat',
  'Lakeview House',
  'Cedar Park Apartment',
  'Banyan Business Suite',
  'Quiet Corner Plot',
  'Riverside Garden Home',
  'Cityline Residences',
  'The Poolside Retreat',
  'Morning Light Plot',
  'Maplewood Villa',
  'Parkside Terraces',
  'Bengaluru Garden Plot',
  'The Workroom',
  'Sunrise Heights',
  'Olive Tree Residence',
  'Sandalwood House',
  'South End Studio',
  'Lakewood Villas',
  'The Courtyard Office',
  'Fernhill Apartment',
  'Bluebell Residency',
  'Greenway Plot',
  'The Canopy House',
  'Garden City Homes',
  'Orchid Business Centre',
  'The Quiet Residence',
  'Cypress Grove Villa',
  'New Chapter Apartments',
];
// These examples apply only when creating a fresh demo catalogue.
const starterListings = new Map([
  ['Quiet Corner Plot', { price: 200_000, photos: ['garden.jpg', 'land.jpg', 'building.jpg'] }],
  ['Morning Light Plot', { price: 300_000, photos: ['land.jpg', 'garden.jpg', 'house.jpg'] }],
  [
    'Cedar Park Apartment',
    { price: 15_000, photos: ['living.jpg', 'apartment.jpg', 'interior.jpg'] },
  ],
  ['Parkside Terraces', { price: 20_000, photos: ['interior.jpg', 'building.jpg', 'living.jpg'] }],
]);
const descriptions = [
  'A bright, thoughtfully planned home with welcoming living spaces, natural light and convenient access to everyday essentials.',
  'An inviting property in a leafy community, with generous rooms, practical finishes and space to make your own.',
  'A well-connected address with a calm residential feel, nearby parks and easy access to shops and transit.',
  'A contemporary space with an open layout, comfortable bedrooms and a lovely outlook across the neighbourhood.',
];

export function seedDatabase() {
  const seeded = db.prepare("SELECT value FROM app_meta WHERE key = 'seed_version'").get() as
    { value: string } | undefined;
  const rentPriceMigration = db
    .prepare("SELECT value FROM app_meta WHERE key = 'rent_price_migration_v1'")
    .get() as { value: string } | undefined;
  if (!rentPriceMigration) {
    const updateSeedPrice = db.prepare(
      `UPDATE properties SET price = ?
       WHERE id = ? AND title = ? AND transaction_type = 'rent' AND price = ?`,
    );
    const migrateRentPrices = db.transaction(() => {
      for (let index = 0; index < 30; index++) {
        if (index % 5 !== 2 && index % 5 !== 4) continue;
        const type = types[index % types.length];
        const base =
          type === 'Villa'
            ? 21000000
            : type === 'Plot'
              ? 7200000
              : type === 'Commercial'
                ? 14500000
                : 8800000;
        const legacyPrice =
          Math.round((base + (index % 7) * (type === 'Commercial' ? 1600000 : 950000)) / 1000) *
          1000;
        updateSeedPrice.run(30000 + (index % 7) * 10000, index + 1, names[index], legacyPrice);
      }
      db.prepare("INSERT INTO app_meta (key, value) VALUES ('rent_price_migration_v1', '1')").run();
    });
    migrateRentPrices();
  }
  if (seeded) return;
  const seed = db.transaction(() => {
    const addUser = db.prepare(
      'INSERT OR IGNORE INTO users (id, name, email, password_hash, role) VALUES (?, ?, ?, ?, ?)',
    );
    addUser.run(
      1,
      'EstateHub Admin',
      'admin@estatehub.local',
      hashPassword('EstateHub123!'),
      'admin',
    );
    addUser.run(
      2,
      'Aarav Mehta',
      'provider@estatehub.local',
      hashPassword('EstateHub123!'),
      'provider',
    );
    addUser.run(
      3,
      'Riya Sharma',
      'seeker@estatehub.local',
      hashPassword('EstateHub123!'),
      'seeker',
    );

    const insert = db.prepare(`INSERT INTO properties
      (id, owner_id, title, location, address, type, transaction_type, price, bedrooms, bathrooms,
       area, description, amenities, images, status, active, featured)
      VALUES (?, 2, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'available', 1, ?)`);
    for (let index = 0; index < 30; index++) {
      const type = types[index % types.length];
      const location = neighbourhoods[index % neighbourhoods.length];
      const transaction = index % 5 === 2 || index % 5 === 4 ? 'rent' : 'buy';
      const base =
        type === 'Villa'
          ? 21000000
          : type === 'Plot'
            ? 7200000
            : type === 'Commercial'
              ? 14500000
              : 8800000;
      const standardPrice =
        transaction === 'rent'
          ? 30000 + (index % 7) * 10000
          : Math.round((base + (index % 7) * (type === 'Commercial' ? 1600000 : 950000)) / 1000) *
            1000;
      const starter = starterListings.get(names[index]);
      const gallery =
        starter?.photos ?? [0, 2, 4].map((offset) => photos[(index + offset) % photos.length]);
      insert.run(
        index + 1,
        names[index],
        location,
        `${location}, Bengaluru`,
        type,
        transaction,
        starter?.price ?? standardPrice,
        type === 'Plot' || type === 'Commercial' ? 0 : 2 + (index % 3),
        type === 'Plot' ? 0 : 1 + (index % 3),
        900 + (index % 9) * 210,
        `${descriptions[index % descriptions.length]} ${type === 'Plot' ? 'The site is ready for your own plans.' : 'The listing includes parking, security and natural light.'}`,
        JSON.stringify([
          'Parking',
          'Security',
          'Natural light',
          ...(index % 2 ? ['Community garden'] : []),
        ]),
        JSON.stringify(gallery.map((photo) => `/images/${photo}`)),
        index < 6 ? 1 : 0,
      );
    }
    db.prepare("INSERT INTO app_meta (key, value) VALUES ('seed_version', '1')").run();
  });
  seed();
}
