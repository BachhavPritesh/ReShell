export type UserProfile = {
  id: string;
  name: string;
  email: string;
  phone: string;
  city: string;
  state: string;
  bio?: string;
  avatarUrl?: string;
  memberSince: string;
  rating: number;
  reviewCount: number;
  verified: boolean;
};

export type PendingRegistration = {
  name: string;
  email: string;
  phone: string;
  password: string;
};
