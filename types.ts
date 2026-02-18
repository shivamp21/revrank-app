export interface CarStats {
  horsepower: number;
  zeroToSixty: string;
  valueTier: string;
  topSpeed?: string;
}

export interface Location {
  lat: number;
  lng: number;
  name?: string;
}

export interface CarSpot {
  id: string;
  userId: string;
  userName: string;
  userAvatar?: string;
  imageBase64: string; // Will be imageUrl from storage
  make: string;
  model: string;
  year: string;
  stats: CarStats;
  score: number; // 0-100
  description: string;
  location?: Location;
  likesCount: number;
  commentsCount: number;
  timestamp: number;
  isLikedByUser?: boolean; // Computed field
}

export interface User {
  id: string;
  email: string;
  name: string;
  avatar: string;
  totalScore: number;
  spotsCount: number;
}

export interface Profile extends User {
  username: string;
  fullName?: string;
  bio?: string;
  location?: string;
  level: number;
  followersCount?: number;
  followingCount?: number;
  isFollowing?: boolean; // Computed field
  createdAt: string;
}

export interface Comment {
  id: string;
  userId: string;
  userName: string;
  userAvatar?: string;
  spotId: string;
  text: string;
  createdAt: string;
}

export interface Like {
  id: string;
  userId: string;
  spotId: string;
  createdAt: string;
}

export interface Achievement {
  id: string;
  name: string;
  description: string;
  icon: string;
  requirementType: string;
  requirementValue: number;
}

export interface UserAchievement {
  id: string;
  userId: string;
  achievement: Achievement;
  unlockedAt: string;
}

export interface LeaderboardEntry {
  userId: string;
  username: string;
  avatar: string;
  totalScore: number;
  spotsCount: number;
  level: number;
  rank: number;
}

export interface Notification {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  relatedSpotId?: string;
  relatedUserId?: string;
  isRead: boolean;
  createdAt: string;
}

export interface FriendRequest {
  id: string;
  fromUserId: string;
  fromUserName: string;
  fromUserAvatar: string;
  toUserId: string;
  status: 'pending' | 'accepted' | 'declined';
  createdAt: string;
}

export interface Friend {
  id: string;
  userId: string;
  userName: string;
  avatar: string;
  totalScore: number;
  spotsCount: number;
  level: number;
  mutualFriends?: number;
}

export interface UserLimits {
  uploadsThisHour: number;
  maxUploadsPerHour: number;
  premiumUntil: Date | null;
  isPremium: boolean;
  remainingUploads: number;
}

export enum NotificationType {
  LIKE = 'LIKE',
  COMMENT = 'COMMENT',
  FOLLOW = 'FOLLOW',
  ACHIEVEMENT = 'ACHIEVEMENT',
  FRIEND_REQUEST = 'FRIEND_REQUEST',
}

export enum ViewState {
  AUTH = 'AUTH',
  FEED = 'FEED',
  CAMERA = 'CAMERA',
  FRIENDS = 'FRIENDS',
  GARAGE = 'GARAGE',
  LEADERBOARD = 'LEADERBOARD',
  PROFILE = 'PROFILE',
  SETTINGS = 'SETTINGS',
  SPOT_DETAIL = 'SPOT_DETAIL',
}
