export type ThemeMode = 'day' | 'night';

export type Category = 'All' | 'Travel' | 'Tech' | 'Lifestyle' | 'Education' | 'Food' | 'Arts';

export interface Creator {
  id: string;
  handle: string;
  name: string;
  category: 'Travel' | 'Tech' | 'Lifestyle' | 'Education' | 'Food' | 'Arts';
  reach: string;
  followersCount: number;
  city: string;
  initial: string;
  image: string;
  bio: string;
  engagement: string;
  featuredWork: string;
  tags: string[];
}

export interface Campaign {
  id: string;
  brand: string;
  brandLogo?: string;
  title: string;
  category: 'Travel' | 'Tech' | 'Lifestyle' | 'Education' | 'Food' | 'Arts';
  description: string;
  fullBrief: string;
  fee: string;
  feeNumeric: number;
  deadline: string;
  spotsLeft: number;
  image: string;
  deliverables: string[];
  requirements: string[];
  tags: string[];
}

export interface Testimonial {
  id: string;
  quote: string;
  name: string;
  role: string;
  location: string;
  avatar: string;
  metrics?: string;
  rating: number;
}

export type ModalState = 
  | { type: 'get-started'; defaultRole?: 'creator' | 'brand' }
  | { type: 'creator-join' }
  | { type: 'brand-inquiry' }
  | { type: 'campaign'; campaign: Campaign }
  | { type: 'creator-profile'; creator: Creator }
  | null;
