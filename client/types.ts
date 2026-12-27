export type Role = 'seeker' | 'provider' | 'admin';
export type User = { id: number; name: string; email: string; role: Role };
export type Property = {
  id: number;
  title: string;
  location: string;
  address: string;
  type: string;
  transactionType: 'buy' | 'rent';
  price: number;
  bedrooms: number;
  bathrooms: number;
  area: number;
  description: string;
  amenities: string[];
  images: string[];
  status: 'available' | 'sold' | 'rented';
  active: boolean;
  featured?: boolean;
  owner?: User;
  ownerId?: number;
  ownerName?: string;
};
export type Catalog = { properties: Property[]; total: number; page: number; pages: number };
export type Inquiry = {
  id: number;
  property_id: number;
  title: string;
  location: string;
  images: string;
  message: string;
  reply: string | null;
  status: 'new' | 'replied' | 'closed';
  created_at: string;
  sender: string;
  email: string;
};
export const propertyTypes = ['Apartment', 'Villa', 'Plot', 'Commercial'];
export const money = (amount: number) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
export const price = (p: Property) =>
  `${money(p.price)}${p.transactionType === 'rent' ? ' / month' : ''}`;
