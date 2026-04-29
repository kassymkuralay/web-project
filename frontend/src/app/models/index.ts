// ─── BUDDY ───────────────────────────────────────────────────────────────────
export interface Buddy {
  id: number;
  name: string;
  role: string;
  category: 'sport' | 'intellect' | 'culture' | 'outdoor';
  emoji: string;
  age: number | null;
  about: string;
  skills: string[];
  trustScore: number;       // 0–100  → Django: trust_score
  isVerified: boolean;      // → Django: is_verified
  activityType: string;     // → Django: activity_type
  rating: number;           // 1–100 reputation score
  reviewsCount: number;
  location: string;
}

export interface BuddyProfile {
  id: number;
  name: string;
  emoji: string;
  location: string;
  age: number | null;
  category?: Buddy['category'];
  skills?: string[];
  about?: string;
}

// ─── BOOKING ─────────────────────────────────────────────────────────────────
export type LocationType = 'public';   // public places only — Safety constraint

export interface Booking {
  id: number;
  buddyId: number;
  buddyName: string;
  buddyEmoji: string;
  activity: string;
  activityType: string;     // → Django: activity_type
  date: string;
  time: string;
  location: string;
  locationType: LocationType; // always 'public' → Django: location_type
  status: 'active' | 'upcoming' | 'completed';
  checkinDone: boolean;
}

// ─── INVITATIONS / NOTIFICATIONS ────────────────────────────────────────────
export type InvitationStatus = 'pending' | 'accepted' | 'declined' | 'cancelled';

export interface BuddyMini {
  id: number;
  name: string;
  emoji: string;
  location: string;
}

export interface Invitation {
  id: number;
  fromBuddy: BuddyMini | null;
  toBuddy: BuddyMini | null;
  activityType: string;
  date: string;
  time: string;
  location: string;
  status: InvitationStatus;
  declineReason: string;
  createdAt: string;
  respondedAt: string | null;
}

// ─── SAFETY ALERT ─────────────────────────────────────────────────────────────
export interface SafetyAlert {
  id: string;
  bookingId: number;
  buddyName: string;
  type: 'checkin' | 'sos';
  timestamp: Date;
  resolved: boolean;
}

// ─── REVIEW ───────────────────────────────────────────────────────────────────
export interface Review {
  id: number;
  bookingId: number;
  authorName: string;
  rating: number; // 1–100
  comment: string;
  createdAt: Date;
}

// ─── AUTH ─────────────────────────────────────────────────────────────────────
export interface AuthUser {
  id: number;
  name: string;
  email: string;
  token: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
}

// ─── POSTS ───────────────────────────────────────────────────────────────────
export interface Post {
  id: number;
  title: string;
  content: string;
  mood: string;
  authorId: number;
  authorName: string;
  buddyId: number | null;
  createdAt: string;
  likesCount: number;
  likedByMe: boolean;
}

export interface LikeNotification {
  id: number;
  type: 'like';
  fromBuddy: BuddyMini | null;
  postId: number;
  createdAt: string;
  read: boolean;
}

// ─── ONBOARDING ───────────────────────────────────────────────────────────────
export type OnboardingGoal = 'learn' | 'deep_talk' | 'just_walk' | 'event_buddy';

export interface OnboardingData {
  goal: OnboardingGoal | null;
  interests: string[];
  name: string;
  age: string;
  district: string;
}
