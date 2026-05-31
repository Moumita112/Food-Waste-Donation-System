import axios, { AxiosInstance, AxiosResponse } from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  AuthRequest,
  AuthResponse,
  RegisterRequest,
  FoodListing,
  FoodListingRequest,
  DonationTask,
  DonationTaskRequest,
  Notification,
  NearbyFoodParams,
  SystemStats,
  User
} from '../types';

class APIService {
  private api: AxiosInstance;

  constructor() {
    this.api = axios.create({
      baseURL: process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8080/api',
      headers: {
        'Content-Type': 'application/json',
      },
      timeout: 10000,
    });

    // Request interceptor to add JWT token
    this.api.interceptors.request.use(
      async (config) => {
        const token = await AsyncStorage.getItem('token');
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => {
        return Promise.reject(error);
      }
    );

    // Response interceptor to handle errors
    this.api.interceptors.response.use(
      (response) => response,
      async (error) => {
        if (error.response?.status === 401) {
          await AsyncStorage.multiRemove(['token', 'user']);
          // Navigate to login screen (this would need navigation context)
        }
        return Promise.reject(error);
      }
    );
  }

  // Authentication endpoints
  async login(credentials: AuthRequest): Promise<AuthResponse> {
    const response = await this.api.post<AuthResponse>('/auth/login', credentials);
    await AsyncStorage.setItem('token', response.data.token);
    await AsyncStorage.setItem('user', JSON.stringify({
      id: response.data.id,
      email: response.data.email,
      role: response.data.role,
    }));
    return response.data;
  }

  async register(userData: RegisterRequest): Promise<string> {
    const response = await this.api.post<string>('/auth/register', userData);
    return response.data;
  }

  async logout(): Promise<void> {
    await AsyncStorage.multiRemove(['token', 'user']);
  }

  // Restaurant endpoints
  async createFoodListing(data: FoodListingRequest): Promise<FoodListing> {
    const response = await this.api.post<FoodListing>('/restaurant/food/list', data);
    return response.data;
  }

  async getMyHistory(): Promise<FoodListing[]> {
    const response = await this.api.get<FoodListing[]>('/restaurant/food/my-history');
    return response.data;
  }

  async getFoodListing(id: number): Promise<FoodListing> {
    const response = await this.api.get<FoodListing>(`/restaurant/food/${id}`);
    return response.data;
  }

  async updateFoodListing(id: number, data: FoodListingRequest): Promise<FoodListing> {
    const response = await this.api.put<FoodListing>(`/restaurant/food/${id}`, data);
    return response.data;
  }

  async deleteFoodListing(id: number): Promise<void> {
    await this.api.delete(`/restaurant/food/${id}`);
  }

  // NGO endpoints
  async getAvailableFood(params: NearbyFoodParams): Promise<FoodListing[]> {
    const response = await this.api.get<FoodListing[]>('/ngo/food/available-nearby', { params });
    return response.data;
  }

  async claimFood(id: number, data: DonationTaskRequest): Promise<DonationTask> {
    const response = await this.api.post<DonationTask>(`/ngo/food/claim/${id}`, data);
    return response.data;
  }

  async getMyTasks(): Promise<DonationTask[]> {
    const response = await this.api.get<DonationTask[]>('/ngo/donations/my-tasks');
    return response.data;
  }

  async getDonationTask(id: number): Promise<DonationTask> {
    const response = await this.api.get<DonationTask>(`/ngo/donations/${id}`);
    return response.data;
  }

  async updateDonationTask(id: number, data: DonationTaskRequest): Promise<DonationTask> {
    const response = await this.api.put<DonationTask>(`/ngo/donations/${id}`, data);
    return response.data;
  }

  async confirmDonation(id: number): Promise<DonationTask> {
    const response = await this.api.post<DonationTask>(`/ngo/donations/${id}/confirm`);
    return response.data;
  }

  // Public endpoints
  async getAvailableFoodNearby(params: NearbyFoodParams): Promise<FoodListing[]> {
    const response = await this.api.get<FoodListing[]>('/food/available-nearby', { params });
    return response.data;
  }

  async getAllAvailableFood(): Promise<FoodListing[]> {
    const response = await this.api.get<FoodListing[]>('/food/available');
    return response.data;
  }

  async getPublicFoodListing(id: number): Promise<FoodListing> {
    const response = await this.api.get<FoodListing>(`/food/${id}`);
    return response.data;
  }

  // Admin endpoints
  async getStats(): Promise<SystemStats> {
    const response = await this.api.get<SystemStats>('/admin/stats');
    return response.data;
  }

  async getAllUsers(): Promise<User[]> {
    const response = await this.api.get<User[]>('/admin/users');
    return response.data;
  }

  async getAllFoodListings(): Promise<FoodListing[]> {
    const response = await this.api.get<FoodListing[]>('/admin/food-listings');
    return response.data;
  }

  async getAllDonationTasks(): Promise<DonationTask[]> {
    const response = await this.api.get<DonationTask[]>('/admin/donation-tasks');
    return response.data;
  }

  // Notification endpoints
  async getNotifications(): Promise<Notification[]> {
    const response = await this.api.get<Notification[]>('/notifications');
    return response.data;
  }

  async getUnreadNotifications(): Promise<Notification[]> {
    const response = await this.api.get<Notification[]>('/notifications/unread');
    return response.data;
  }

  async markAsRead(id: number): Promise<Notification> {
    const response = await this.api.put<Notification>(`/notifications/${id}/read`);
    return response.data;
  }

  async markAllAsRead(): Promise<void> {
    await this.api.put('/notifications/read-all');
  }

  async deleteNotification(id: number): Promise<void> {
    await this.api.delete(`/notifications/${id}`);
  }

  // Utility methods
  async getCurrentUser(): Promise<User | null> {
    try {
      const userStr = await AsyncStorage.getItem('user');
      return userStr ? JSON.parse(userStr) : null;
    } catch (error) {
      console.error('Error getting current user:', error);
      return null;
    }
  }

  async isAuthenticated(): Promise<boolean> {
    const token = await AsyncStorage.getItem('token');
    return !!token;
  }
}

export const apiService = new APIService();
export default apiService;