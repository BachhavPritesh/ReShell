import type { UserProfile } from '@/types';
import { unsplash } from './time';

export const SEED_PROFILE: UserProfile = {
  id: 'me',
  name: 'Riya Kapoor',
  email: 'demo@resell.app',
  phone: '+91 98765 43210',
  city: 'Mumbai',
  state: 'Maharashtra',
  bio: 'Curating pre-loved tech, books, and furniture. Quick replies, honest descriptions.',
  avatarUrl: unsplash('photo-1494790108377-be9c29b29330', 300),
  memberSince: '2023-08-14T00:00:00.000Z',
  rating: 4.9,
  reviewCount: 27,
  verified: true,
};
