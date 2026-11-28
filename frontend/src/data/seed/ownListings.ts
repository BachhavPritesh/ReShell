import type { Product } from '@/types';
import { daysAgo, unsplash } from './time';

export const SEED_OWN_LISTINGS: Product[] = [
  {
    id: 'l_noise_watch',
    title: 'Noise ColorFit Pro 4 Smartwatch',
    description:
      'Midnight black smartwatch with a bright AMOLED display. Battery lasts about five days. Includes the original charger and box. Selling because I upgraded.',
    price: 1800,
    originalPrice: 3999,
    category: 'electronics',
    brand: 'Noise',
    condition: 'Good',
    images: [
      unsplash('photo-1523275335684-37898b6baf30'),
      unsplash('photo-1508685096489-7aacd43bd3b1'),
    ],
    location: { city: 'Mumbai', state: 'Maharashtra' },
    postedAt: daysAgo(3),
    views: 42,
    sellerId: 'me',
    status: 'active',
    isFeatured: false,
    specs: [
      { label: 'Display', value: '1.85" AMOLED' },
      { label: 'Battery', value: 'Up to 5 days' },
      { label: 'Box', value: 'Included' },
    ],
  },
  {
    id: 'l_air_fryer',
    title: 'Philips Air Fryer 4.1L',
    description:
      'Compact air fryer in excellent working condition. Non-stick basket cleaned thoroughly. Comes with the original manual. Great for quick, low-oil meals.',
    price: 3200,
    originalPrice: 6999,
    category: 'more',
    brand: 'Philips',
    condition: 'Excellent',
    images: [
      unsplash('photo-1585515320310-259814833e62'),
      unsplash('photo-1556911220-bff31c812dba'),
    ],
    location: { city: 'Mumbai', state: 'Maharashtra' },
    postedAt: daysAgo(5),
    views: 31,
    sellerId: 'me',
    status: 'active',
    isFeatured: false,
    specs: [
      { label: 'Capacity', value: '4.1 L' },
      { label: 'Power', value: '1400 W' },
      { label: 'Manual', value: 'Included' },
    ],
  },
  {
    id: 'l_study_chair',
    title: 'Ergonomic Study Chair',
    description:
      'Mesh-back study chair with adjustable height and lumbar support. Sturdy wheels. Some wear on the armrests, otherwise solid.',
    price: 4500,
    originalPrice: 9000,
    category: 'furniture',
    brand: 'Godrej',
    condition: 'Good',
    images: [
      unsplash('photo-1580480055273-228ff5388ef8'),
      unsplash('photo-1503602642458-232111445657'),
    ],
    location: { city: 'Mumbai', state: 'Maharashtra' },
    postedAt: daysAgo(10),
    views: 88,
    sellerId: 'me',
    status: 'sold',
    isFeatured: false,
    specs: [
      { label: 'Back', value: 'Mesh' },
      { label: 'Adjustable', value: 'Height + armrest' },
      { label: 'Wheels', value: 'Yes' },
    ],
  },
  {
    id: 'l_boat_speaker',
    title: 'boAt Stone 350 Bluetooth Speaker',
    description:
      'Portable speaker with punchy sound and IPX7 water resistance. Charging cable included. Battery holds charge well.',
    price: 1500,
    originalPrice: 2999,
    category: 'electronics',
    brand: 'boAt',
    condition: 'Good',
    images: [
      unsplash('photo-1608043152269-423dbba4e7e1'),
      unsplash('photo-1589003077984-894e133dabab'),
    ],
    location: { city: 'Mumbai', state: 'Maharashtra' },
    postedAt: daysAgo(15),
    views: 25,
    sellerId: 'me',
    status: 'inactive',
    isFeatured: false,
    specs: [
      { label: 'Battery', value: '10 hours' },
      { label: 'Water resistance', value: 'IPX7' },
    ],
  },
];
