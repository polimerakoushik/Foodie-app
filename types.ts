export interface Nutrition {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface FoodItem {
  id: string;
  name: string;
  description: string;
  price: number;
  image: string;
  category: string;
  nutrition: Nutrition; // Base estimation
}

export interface CartItem extends FoodItem {
  quantity: number;
}

export interface Order {
  id: string;
  date: string; // ISO string
  items: CartItem[];
  totalAmount: number;
  totalNutrition: Nutrition;
  aiAnalysis?: string;
}

export interface UserProfile {
  name: string;
  phoneNumber?: string;
  address?: string;
  dailyCalorieGoal: number;
  dailyProteinGoal: number;
  dailyCarbGoal: number;
  dailyFatGoal: number;
  budgetLimit: number;
}

export enum AppView {
  HOME = 'HOME',
  ANALYTICS = 'ANALYTICS',
  PROFILE = 'PROFILE',
  ORDER_SUCCESS = 'ORDER_SUCCESS'
}