import { FoodItem, UserProfile, Order } from './types';

export const INITIAL_PROFILE: UserProfile = {
  name: "Alex Doe",
  phoneNumber: "",
  address: "",
  dailyCalorieGoal: 2200,
  dailyProteinGoal: 150,
  dailyCarbGoal: 250,
  dailyFatGoal: 70,
  budgetLimit: 500,
};

export const FOOD_ITEMS: FoodItem[] = [
  {
    id: '1',
    name: 'Grilled Salmon Bowl',
    description: 'Fresh salmon with quinoa, avocado, and kale.',
    price: 18.50,
    image: 'https://picsum.photos/400/300?random=1',
    category: 'Healthy',
    nutrition: { calories: 650, protein: 45, carbs: 50, fat: 28 }
  },
  {
    id: '2',
    name: 'Classic Cheeseburger',
    description: 'Angus beef patty with cheddar, lettuce, and tomato.',
    price: 12.99,
    image: 'https://picsum.photos/400/300?random=2',
    category: 'Fast Food',
    nutrition: { calories: 850, protein: 35, carbs: 60, fat: 45 }
  },
  {
    id: '3',
    name: 'Vegan Buddha Bowl',
    description: 'Chickpeas, sweet potato, spinach, and tahini dressing.',
    price: 14.00,
    image: 'https://picsum.photos/400/300?random=3',
    category: 'Vegan',
    nutrition: { calories: 520, protein: 18, carbs: 75, fat: 15 }
  },
  {
    id: '4',
    name: 'Chicken Pesto Pasta',
    description: 'Grilled chicken breast with basil pesto and penne.',
    price: 16.50,
    image: 'https://picsum.photos/400/300?random=4',
    category: 'Italian',
    nutrition: { calories: 780, protein: 40, carbs: 85, fat: 30 }
  },
  {
    id: '5',
    name: 'Spicy Tuna Roll',
    description: 'Fresh tuna with spicy mayo and cucumber.',
    price: 9.50,
    image: 'https://picsum.photos/400/300?random=5',
    category: 'Japanese',
    nutrition: { calories: 350, protein: 22, carbs: 40, fat: 12 }
  },
  {
    id: '6',
    name: 'Double Chocolate Muffin',
    description: 'Rich chocolate muffin with chocolate chips.',
    price: 4.50,
    image: 'https://picsum.photos/400/300?random=6',
    category: 'Dessert',
    nutrition: { calories: 450, protein: 6, carbs: 65, fat: 22 }
  }
];

// Generate some fake history for the charts
const generateHistory = (): Order[] => {
  const history: Order[] = [];
  const today = new Date();
  for (let i = 0; i < 30; i++) {
    const date = new Date(today);
    date.setDate(today.getDate() - i);
    
    // Randomly pick a food item
    const food = FOOD_ITEMS[Math.floor(Math.random() * FOOD_ITEMS.length)];
    
    // Randomly decide if we ordered multiple items
    const quantity = Math.random() > 0.8 ? 2 : 1;

    history.push({
      id: `hist-${i}`,
      date: date.toISOString(),
      items: [{ ...food, quantity }],
      totalAmount: food.price * quantity,
      totalNutrition: {
        calories: food.nutrition.calories * quantity,
        protein: food.nutrition.protein * quantity,
        carbs: food.nutrition.carbs * quantity,
        fat: food.nutrition.fat * quantity,
      },
      aiAnalysis: "Simulated historical order."
    });
  }
  return history;
};

export const MOCK_HISTORY: Order[] = generateHistory();