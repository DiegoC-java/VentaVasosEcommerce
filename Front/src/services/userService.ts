import { apiClient } from '@/lib/api-client';

export interface UserProfile {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
  address?: string;
  city?: string;
  region?: string;
  role: string;
}

export interface UpdateProfileRequest {
  first_name: string;
  last_name: string;
  phone?: string;
  address?: string;
  city?: string;
  region?: string;
}

export async function getProfile(): Promise<UserProfile> {
  return await apiClient.get<UserProfile>('/auth/me');
}

export async function updateProfile(data: UpdateProfileRequest): Promise<UserProfile> {
  return await apiClient.put<UserProfile>('/auth/profile', data);
}
