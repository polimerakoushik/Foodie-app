import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  Home, 
  PieChart, 
  User, 
  ShoppingBag, 
  Plus, 
  Minus, 
  Trash2, 
  TrendingUp, 
  DollarSign, 
  Activity, 
  Flame, 
  Utensils,
  ChevronRight,
  Loader2,
  CheckCircle2,
  Wallet,
  Receipt,
  Calendar,
  CreditCard,
  Smartphone,
  MapPin,
  Lock,
  ArrowRight,
  Navigation
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip as RechartsTooltip, 
  ResponsiveContainer,
  PieChart as RePieChart,
  Pie,
  Cell,
  AreaChart,
  Area
} from 'recharts';

import { FOOD_ITEMS, MOCK_HISTORY, INITIAL_PROFILE } from './constants';
import { FoodItem, CartItem, Order, AppView, UserProfile } from './types';
import { analyzeOrder, OrderAnalysis } from './services/geminiService';
import { NutritionCard } from './components/NutritionCard';

// --- Helper Components ---

const TabButton = ({ active, onClick, icon: Icon, label }: { active: boolean, onClick: () => void, icon: any, label: string }) => (
  <button 
    onClick={onClick}
    className={`flex flex-col items-center justify-center w-full py-2 transition-colors duration-200 ${
      active ? 'text-emerald-600' : 'text-gray-400 hover:text-emerald-400'
    }`}
  >
    <Icon size={24} strokeWidth={active ? 2.5 : 2} />
    <span className="text-[10px] mt-1 font-medium">{label}</span>
  </button>
);

type AuthStep = 'PHONE' | 'OTP' | 'LOCATION' | 'COMPLETED';

const App = () => {
  // --- Auth State ---
  const [authStep, setAuthStep] = useState<AuthStep>('PHONE');
  const [tempPhone, setTempPhone] = useState('');
  const [tempOtp, setTempOtp] = useState('');
  const [tempAddress, setTempAddress] = useState('');
  const [isLocating, setIsLocating] = useState(false);

  // --- Main App State ---
  const [view, setView] = useState<AppView>(AppView.HOME);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [history, setHistory] = useState<Order[]>(MOCK_HISTORY);
  const [profile, setProfile] = useState<UserProfile>(INITIAL_PROFILE);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [lastOrderAnalysis, setLastOrderAnalysis] = useState<OrderAnalysis | null>(null);

  // --- Auth Logic ---

  const handlePhoneSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (tempPhone.length >= 10) {
      setAuthStep('OTP');
    }
  };

  const handleOtpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (tempOtp.length === 4) {
      setAuthStep('LOCATION');
    }
  };

  const handleLocationSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (tempAddress.length > 0) {
      setProfile(prev => ({ ...prev, phoneNumber: tempPhone, address: tempAddress }));
      setAuthStep('COMPLETED');
    }
  };

  const handleDetectLocation = () => {
    if ("geolocation" in navigator) {
      setIsLocating(true);
      navigator.geolocation.getCurrentPosition(
        (position) => {
          // In a real app, use Reverse Geocoding API here.
          // For demo, we just show coordinates or a dummy address
          setTempAddress(`Latitude: ${position.coords.latitude.toFixed(4)}, Longitude: ${position.coords.longitude.toFixed(4)}`);
          setIsLocating(false);
        },
        (error) => {
          console.error("Error getting location", error);
          setIsLocating(false);
          alert("Could not detect location. Please enter manually.");
        }
      );
    } else {
      alert("Geolocation is not supported by your browser");
    }
  };

  // --- Main App Logic ---

  const addToCart = (item: FoodItem) => {
    setCart(prev => {
      const existing = prev.find(i => i.id === item.id);
      if (existing) {
        return prev.map(i => i.id === item.id ? { ...i, quantity: i.quantity + 1 } : i);
      }
      return [...prev, { ...item, quantity: 1 }];
    });
  };

  const removeFromCart = (id: string) => {
    setCart(prev => prev.filter(i => i.id !== id));
  };

  const updateQuantity = (id: string, delta: number) => {
    setCart(prev => {
      return prev.map(i => {
        if (i.id === id) {
          const newQty = i.quantity + delta;
          return newQty > 0 ? { ...i, quantity: newQty } : i;
        }
        return i;
      });
    });
  };

  const cartTotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const cartItemCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const handleCheckout = async () => {
    if (cart.length === 0) return;
    setIsProcessing(true);

    try {
      const analysis = await analyzeOrder(cart, cartTotal);
      setLastOrderAnalysis(analysis);

      const newOrder: Order = {
        id: Date.now().toString(),
        date: new Date().toISOString(),
        items: [...cart],
        totalAmount: cartTotal,
        totalNutrition: analysis.nutritionSummary,
        aiAnalysis: analysis.healthTip
      };

      setHistory(prev => [newOrder, ...prev]);
      setCart([]);
      setIsCartOpen(false);
      setView(AppView.ORDER_SUCCESS);
    } catch (e) {
      console.error("Checkout error", e);
    } finally {
      setIsProcessing(false);
    }
  };

  const analyticsData = useMemo(() => {
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    const thisMonthOrders = history.filter(o => {
      const d = new Date(o.date);
      return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
    });

    const totalSpent = thisMonthOrders.reduce((sum, o) => sum + o.totalAmount, 0);
    
    const caloriesByDayMap = new Map<string, number>();
    for(let i=6; i>=0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const key = d.toLocaleDateString('en-US', { weekday: 'short' });
        caloriesByDayMap.set(key, 0);
    }

    const spendingByDayMap = new Map<string, number>();
    for(let i=29; i>=0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const key = d.getDate().toString(); 
        spendingByDayMap.set(key, 0);
    }

    history.forEach(order => {
       const d = new Date(order.date);
       const diffTime = Math.abs(now.getTime() - d.getTime());
       const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)); 
       
       if (diffDays <= 7) {
           const key = d.toLocaleDateString('en-US', { weekday: 'short' });
           if (caloriesByDayMap.has(key)) {
               caloriesByDayMap.set(key, (caloriesByDayMap.get(key) || 0) + order.totalNutrition.calories);
           }
       }

       if (diffDays <= 30) {
           const key = d.getDate().toString();
           if (spendingByDayMap.has(key)) {
                spendingByDayMap.set(key, (spendingByDayMap.get(key) || 0) + order.totalAmount);
           }
       }
    });

    const caloriesChartData = Array.from(caloriesByDayMap).map(([name, calories]) => ({ name, calories, goal: profile.dailyCalorieGoal }));
    const spendingChartData = Array.from(spendingByDayMap).map(([name, amount]) => ({ name, amount }));

    const categoryMap = new Map<string, number>();
    const categoryColors: Record<string, string> = {
        'Healthy': '#10b981', 'Fast Food': '#ef4444', 'Vegan': '#84cc16', 
        'Italian': '#f59e0b', 'Japanese': '#3b82f6', 'Dessert': '#a855f7', 
    };

    thisMonthOrders.forEach(order => {
        order.items.forEach(item => {
            const current = categoryMap.get(item.category) || 0;
            categoryMap.set(item.category, current + (item.price * item.quantity));
        });
    });

    const categorySpending = Array.from(categoryMap).map(([name, value]) => ({
        name,
        value,
        color: categoryColors[name] || '#9ca3af'
    })).sort((a, b) => b.value - a.value);

    const todayStr = now.toDateString();
    const todaysOrders = history.filter(o => new Date(o.date).toDateString() === todayStr);
    const todayNutrition = todaysOrders.reduce((acc, curr) => ({
        calories: acc.calories + curr.totalNutrition.calories,
        protein: acc.protein + curr.totalNutrition.protein,
        fat: acc.fat + curr.totalNutrition.fat,
        carbs: acc.carbs + curr.totalNutrition.carbs,
    }), { calories: 0, protein: 0, fat: 0, carbs: 0 });

    const macroDistribution = [
        { name: 'Protein', value: todayNutrition.protein, color: '#10b981' }, 
        { name: 'Carbs', value: todayNutrition.carbs, color: '#f59e0b' },    
        { name: 'Fat', value: todayNutrition.fat, color: '#ef4444' },        
    ];

    return {
        totalSpent,
        spendingChartData,
        caloriesChartData,
        todayNutrition,
        macroDistribution,
        categorySpending,
        thisMonthOrders: thisMonthOrders.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    };
  }, [history, profile]);


  // --- Auth Views ---

  const AuthWrapper = ({ children, title, subtitle }: { children: React.ReactNode, title: string, subtitle: string }) => (
    <div className="min-h-screen bg-white flex flex-col items-center justify-center p-6 animate-fade-in max-w-lg mx-auto">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <div className="w-16 h-16 bg-emerald-100 rounded-2xl flex items-center justify-center mx-auto mb-6 text-emerald-600">
             {authStep === 'PHONE' && <Smartphone size={32} />}
             {authStep === 'OTP' && <Lock size={32} />}
             {authStep === 'LOCATION' && <MapPin size={32} />}
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">{title}</h1>
          <p className="text-gray-500 text-sm">{subtitle}</p>
        </div>
        {children}
      </div>
    </div>
  );

  if (authStep === 'PHONE') {
    return (
      <AuthWrapper title="Welcome!" subtitle="Enter your mobile number to get started.">
        <form onSubmit={handlePhoneSubmit} className="space-y-6">
          <div>
            <label className="block text-xs font-bold text-gray-700 uppercase mb-2">Mobile Number</label>
            <div className="flex bg-gray-50 border border-gray-200 rounded-xl overflow-hidden focus-within:ring-2 focus-within:ring-emerald-500 focus-within:border-emerald-500 transition-all">
              <div className="bg-gray-100 px-4 py-3 border-r border-gray-200 text-gray-500 font-medium text-sm flex items-center">
                +1
              </div>
              <input 
                type="tel"
                value={tempPhone}
                onChange={(e) => setTempPhone(e.target.value.replace(/\D/g, ''))}
                placeholder="555 123 4567"
                className="w-full bg-transparent px-4 py-3 outline-none text-gray-900 font-medium"
                autoFocus
              />
            </div>
          </div>
          <button 
            type="submit"
            disabled={tempPhone.length < 10}
            className="w-full bg-gray-900 text-white py-3.5 rounded-xl font-bold hover:bg-emerald-600 disabled:bg-gray-300 disabled:cursor-not-allowed transition flex justify-center items-center gap-2 group"
          >
            Get OTP <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
          </button>
        </form>
      </AuthWrapper>
    );
  }

  if (authStep === 'OTP') {
    return (
      <AuthWrapper title="Verification" subtitle={`Enter the 4-digit code sent to +1 ${tempPhone}`}>
        <form onSubmit={handleOtpSubmit} className="space-y-6">
          <div>
            <label className="block text-xs font-bold text-gray-700 uppercase mb-2">One-Time Password</label>
            <input 
              type="text"
              maxLength={4}
              value={tempOtp}
              onChange={(e) => setTempOtp(e.target.value.replace(/\D/g, ''))}
              placeholder="0 0 0 0"
              className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-center text-2xl tracking-[1em] font-bold outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all"
              autoFocus
            />
          </div>
          <div className="flex gap-3">
             <button 
              type="button"
              onClick={() => setAuthStep('PHONE')}
              className="flex-1 bg-gray-100 text-gray-600 py-3.5 rounded-xl font-bold hover:bg-gray-200 transition"
            >
              Back
            </button>
            <button 
              type="submit"
              disabled={tempOtp.length !== 4}
              className="flex-1 bg-gray-900 text-white py-3.5 rounded-xl font-bold hover:bg-emerald-600 disabled:bg-gray-300 disabled:cursor-not-allowed transition"
            >
              Verify
            </button>
          </div>
          <p className="text-center text-xs text-gray-400 mt-4">Didn't receive code? <button type="button" className="text-emerald-600 font-bold hover:underline">Resend</button></p>
        </form>
      </AuthWrapper>
    );
  }

  if (authStep === 'LOCATION') {
    return (
      <AuthWrapper title="Delivery Location" subtitle="Where should we bring your food?">
        <form onSubmit={handleLocationSubmit} className="space-y-6">
          
          <button 
            type="button"
            onClick={handleDetectLocation}
            className="w-full bg-emerald-50 text-emerald-700 border border-emerald-100 py-3.5 rounded-xl font-bold hover:bg-emerald-100 transition flex items-center justify-center gap-2 mb-4"
          >
             {isLocating ? <Loader2 size={18} className="animate-spin" /> : <Navigation size={18} />}
             Use Current Location
          </button>

          <div className="relative flex py-2 items-center">
            <div className="flex-grow border-t border-gray-200"></div>
            <span className="flex-shrink-0 mx-4 text-gray-400 text-xs font-medium uppercase">Or enter manually</span>
            <div className="flex-grow border-t border-gray-200"></div>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 uppercase mb-2">Address</label>
            <textarea 
              value={tempAddress}
              onChange={(e) => setTempAddress(e.target.value)}
              placeholder="123 Main Street, Apt 4B..."
              className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all h-24 resize-none"
              autoFocus
            />
          </div>

          <button 
            type="submit"
            disabled={tempAddress.length === 0}
            className="w-full bg-gray-900 text-white py-3.5 rounded-xl font-bold hover:bg-emerald-600 disabled:bg-gray-300 disabled:cursor-not-allowed transition"
          >
            Start Ordering
          </button>
        </form>
      </AuthWrapper>
    );
  }

  // --- Main App Views ---

  const HomeView = () => (
    <div className="pb-24">
      <header className="sticky top-0 z-10 bg-white/80 backdrop-blur-md px-6 py-4 border-b border-gray-100 flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Nutri<span className="text-emerald-500">Deliver</span></h1>
          <div className="flex items-center gap-1 text-xs text-gray-500 mt-0.5">
             <MapPin size={10} className="text-emerald-500" />
             <span className="truncate max-w-[150px]">{profile.address}</span>
          </div>
        </div>
        <button 
          onClick={() => setIsCartOpen(true)}
          className="relative p-2 bg-emerald-50 rounded-full text-emerald-600 hover:bg-emerald-100 transition-colors"
        >
          <ShoppingBag size={24} />
          {cartItemCount > 0 && (
            <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] font-bold w-5 h-5 flex items-center justify-center rounded-full animate-bounce">
              {cartItemCount}
            </span>
          )}
        </button>
      </header>

      <div className="px-6 py-6 space-y-6">
        {/* Featured Banner */}
        <div className="bg-gradient-to-r from-emerald-500 to-teal-600 rounded-2xl p-6 text-white shadow-lg relative overflow-hidden">
            <div className="relative z-10">
                <h2 className="text-xl font-bold mb-2">Track Your Macros</h2>
                <p className="text-emerald-50 text-sm mb-4 max-w-[70%]">Every meal you order updates your daily nutrition profile automatically.</p>
                <button 
                    onClick={() => setView(AppView.ANALYTICS)}
                    className="bg-white text-emerald-600 px-4 py-2 rounded-lg text-xs font-bold hover:bg-emerald-50 transition"
                >
                    View Stats
                </button>
            </div>
            <Activity className="absolute -right-4 -bottom-4 text-emerald-400 opacity-20" size={120} />
        </div>

        <div>
          <h3 className="text-lg font-bold text-gray-800 mb-4">Popular Near You</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {FOOD_ITEMS.map((item) => (
              <div key={item.id} className="bg-white rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-shadow border border-gray-100 group">
                <div className="relative h-48 overflow-hidden">
                  <img src={item.image} alt={item.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                  <div className="absolute top-2 left-2 bg-white/90 backdrop-blur-sm px-2 py-1 rounded-md text-xs font-bold text-gray-700">
                    {item.nutrition.calories} kcal
                  </div>
                  <div className="absolute top-2 right-2 bg-emerald-500 text-white px-2 py-1 rounded-md text-xs font-bold">
                    ${item.price.toFixed(2)}
                  </div>
                </div>
                <div className="p-4">
                  <div className="flex justify-between items-start mb-2">
                    <div>
                        <h4 className="font-bold text-gray-800">{item.name}</h4>
                        <p className="text-xs text-gray-500 mt-1 line-clamp-2">{item.description}</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-2 mt-3 text-xs text-gray-400 mb-4">
                    <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-400"></span>{item.nutrition.protein}g P</span>
                    <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-amber-400"></span>{item.nutrition.carbs}g C</span>
                    <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-red-400"></span>{item.nutrition.fat}g F</span>
                  </div>

                  <button 
                    onClick={() => addToCart(item)}
                    className="w-full bg-gray-900 text-white py-2.5 rounded-lg text-sm font-semibold hover:bg-emerald-600 transition-colors flex items-center justify-center gap-2 active:scale-95 transform duration-100"
                  >
                    <Plus size={16} /> Add to Cart
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );

  const AnalyticsView = () => {
    const [activeTab, setActiveTab] = useState<'nutrition' | 'spending'>('nutrition');

    return (
      <div className="pb-24 animate-fade-in">
        <header className="px-6 py-4 border-b border-gray-100 bg-white sticky top-0 z-10">
            <h1 className="text-2xl font-bold text-gray-900">Your <span className="text-emerald-500">Analytics</span></h1>
            <p className="text-xs text-gray-500">Track your health and your wallet</p>
            
            <div className="flex bg-gray-100 p-1 rounded-lg mt-4">
              <button 
                onClick={() => setActiveTab('nutrition')}
                className={`flex-1 py-1.5 text-xs font-bold rounded-md transition-all ${activeTab === 'nutrition' ? 'bg-white text-gray-800 shadow-sm' : 'text-gray-500'}`}
              >
                Nutrition
              </button>
              <button 
                onClick={() => setActiveTab('spending')}
                className={`flex-1 py-1.5 text-xs font-bold rounded-md transition-all ${activeTab === 'spending' ? 'bg-white text-emerald-600 shadow-sm' : 'text-gray-500'}`}
              >
                Spending
              </button>
            </div>
        </header>

        <div className="p-6 space-y-8">
            {activeTab === 'nutrition' ? (
              <>
                {/* Daily Summary Cards */}
                <div className="grid grid-cols-2 gap-4">
                    <NutritionCard 
                        label="Calories" 
                        value={analyticsData.todayNutrition.calories} 
                        total={profile.dailyCalorieGoal} 
                        unit="kcal" 
                        icon={Flame} 
                        color="bg-orange-500" 
                    />
                    <NutritionCard 
                        label="Protein" 
                        value={analyticsData.todayNutrition.protein} 
                        total={profile.dailyProteinGoal} 
                        unit="g" 
                        icon={Utensils} 
                        color="bg-emerald-500" 
                    />
                    <NutritionCard 
                        label="Carbs" 
                        value={analyticsData.todayNutrition.carbs} 
                        total={profile.dailyCarbGoal} 
                        unit="g" 
                        icon={Utensils} 
                        color="bg-amber-500" 
                    />
                    <NutritionCard 
                        label="Fat" 
                        value={analyticsData.todayNutrition.fat} 
                        total={profile.dailyFatGoal} 
                        unit="g" 
                        icon={Utensils} 
                        color="bg-red-500" 
                    />
                </div>

                {/* Macro Distribution Pie Chart */}
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                    <h3 className="font-bold text-gray-800 mb-6 flex items-center gap-2">
                        <Activity size={18} className="text-emerald-500"/>
                        Today's Macro Split
                    </h3>
                    <div className="h-48 w-full flex items-center justify-center">
                        {analyticsData.todayNutrition.calories > 0 ? (
                            <ResponsiveContainer width="100%" height="100%">
                                <RePieChart>
                                    <Pie
                                        data={analyticsData.macroDistribution}
                                        cx="50%"
                                        cy="50%"
                                        innerRadius={40}
                                        outerRadius={60}
                                        paddingAngle={5}
                                        dataKey="value"
                                    >
                                        {analyticsData.macroDistribution.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={entry.color} />
                                        ))}
                                    </Pie>
                                    <RechartsTooltip />
                                </RePieChart>
                            </ResponsiveContainer>
                        ) : (
                            <div className="text-center text-gray-400 text-sm">No food eaten today yet.</div>
                        )}
                    </div>
                    <div className="flex justify-center gap-6 mt-2">
                        {analyticsData.macroDistribution.map(m => (
                            <div key={m.name} className="flex items-center gap-2 text-xs text-gray-600">
                                <div className="w-2 h-2 rounded-full" style={{ background: m.color }}></div>
                                {m.name}
                            </div>
                        ))}
                    </div>
                </div>

                {/* Calorie Trend Chart */}
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                    <h3 className="font-bold text-gray-800 mb-6 flex items-center gap-2">
                        <Flame size={18} className="text-orange-500"/>
                        Calorie Intake vs Goal
                    </h3>
                    <div className="h-48 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={analyticsData.caloriesChartData}>
                                <defs>
                                    <linearGradient id="colorCalories" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#f97316" stopOpacity={0.2}/>
                                        <stop offset="95%" stopColor="#f97316" stopOpacity={0}/>
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
                                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fontSize: 10, fill: '#9ca3af'}} dy={10} />
                                <RechartsTooltip contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}/>
                                <Area type="monotone" dataKey="calories" stroke="#f97316" fillOpacity={1} fill="url(#colorCalories)" strokeWidth={2} />
                                <Area type="monotone" dataKey="goal" stroke="#e5e7eb" strokeDasharray="5 5" fill="none" strokeWidth={2} />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>
              </>
            ) : (
              <>
                {/* Expenditure Overview Card */}
                <div className="bg-gradient-to-br from-gray-900 to-gray-800 rounded-2xl p-6 text-white shadow-xl">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="text-gray-400 text-xs uppercase font-medium tracking-wider mb-1">Monthly Spend</p>
                      <h3 className="text-3xl font-bold">${analyticsData.totalSpent.toFixed(2)}</h3>
                    </div>
                    <div className="bg-white/10 p-2 rounded-lg">
                      <Wallet className="text-emerald-400" size={24} />
                    </div>
                  </div>
                  
                  <div className="mt-6">
                    <div className="flex justify-between text-xs text-gray-400 mb-2">
                      <span>${analyticsData.totalSpent.toFixed(0)} spent</span>
                      <span>${profile.budgetLimit} budget</span>
                    </div>
                    <div className="w-full bg-gray-700 rounded-full h-2 overflow-hidden">
                      <div 
                        className={`h-full rounded-full transition-all duration-500 ${analyticsData.totalSpent > profile.budgetLimit ? 'bg-red-500' : 'bg-emerald-500'}`}
                        style={{ width: `${Math.min(100, (analyticsData.totalSpent / profile.budgetLimit) * 100)}%` }}
                      ></div>
                    </div>
                    <p className="text-right text-xs mt-2 text-gray-400">
                      {analyticsData.totalSpent > profile.budgetLimit 
                        ? <span className="text-red-400">Over budget by ${(analyticsData.totalSpent - profile.budgetLimit).toFixed(0)}</span>
                        : <span className="text-emerald-400">${(profile.budgetLimit - analyticsData.totalSpent).toFixed(0)} remaining</span>
                      }
                    </p>
                  </div>
                </div>

                {/* Daily Spending Bar Chart */}
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                  <h3 className="font-bold text-gray-800 mb-6 flex items-center gap-2">
                      <TrendingUp size={18} className="text-emerald-500"/>
                      Daily Spending (30 Days)
                  </h3>
                  <div className="h-48 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={analyticsData.spendingChartData}>
                              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
                              <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fontSize: 9, fill: '#9ca3af'}} dy={10} interval={4} />
                              <YAxis axisLine={false} tickLine={false} tick={{fontSize: 10, fill: '#9ca3af'}} tickFormatter={(value) => `$${value}`} />
                              <RechartsTooltip cursor={{fill: '#f3f4f6'}} contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                              <Bar dataKey="amount" fill="#10b981" radius={[2, 2, 0, 0]} />
                          </BarChart>
                      </ResponsiveContainer>
                  </div>
                </div>

                {/* Spending by Category Pie Chart */}
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                  <h3 className="font-bold text-gray-800 mb-6 flex items-center gap-2">
                      <PieChart size={18} className="text-emerald-500"/>
                      Spending by Category
                  </h3>
                  <div className="flex flex-col md:flex-row items-center gap-6">
                    <div className="h-48 w-48 shrink-0">
                      <ResponsiveContainer width="100%" height="100%">
                          <RePieChart>
                              <Pie
                                  data={analyticsData.categorySpending}
                                  cx="50%"
                                  cy="50%"
                                  innerRadius={50}
                                  outerRadius={70}
                                  paddingAngle={5}
                                  dataKey="value"
                              >
                                  {analyticsData.categorySpending.map((entry, index) => (
                                      <Cell key={`cell-${index}`} fill={entry.color} />
                                  ))}
                              </Pie>
                              <RechartsTooltip formatter={(value: number) => `$${value.toFixed(2)}`} />
                          </RePieChart>
                      </ResponsiveContainer>
                    </div>
                    <div className="flex-1 w-full space-y-2">
                      {analyticsData.categorySpending.map(cat => (
                        <div key={cat.name} className="flex justify-between items-center text-sm">
                          <div className="flex items-center gap-2">
                            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: cat.color }}></div>
                            <span className="text-gray-600">{cat.name}</span>
                          </div>
                          <span className="font-bold text-gray-800">${cat.value.toFixed(2)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Transaction History List */}
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                   <div className="p-4 border-b border-gray-100 bg-gray-50/50 flex items-center gap-2">
                      <Receipt size={18} className="text-gray-400" />
                      <h3 className="font-bold text-gray-800 text-sm">Recent Transactions</h3>
                   </div>
                   <div className="divide-y divide-gray-100 max-h-80 overflow-y-auto">
                      {analyticsData.thisMonthOrders.map(order => (
                        <div key={order.id} className="p-4 flex justify-between items-center hover:bg-gray-50 transition-colors">
                          <div className="flex items-center gap-3">
                            <div className="bg-gray-100 p-2 rounded-lg text-gray-500">
                                <CreditCard size={16} />
                            </div>
                            <div>
                                <p className="text-sm font-bold text-gray-900">{order.items[0].name} {order.items.length > 1 && `+ ${order.items.length - 1} more`}</p>
                                <p className="text-xs text-gray-500 flex items-center gap-1">
                                  <Calendar size={10} />
                                  {new Date(order.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute:'2-digit' })}
                                </p>
                            </div>
                          </div>
                          <span className="font-bold text-gray-900">-${order.totalAmount.toFixed(2)}</span>
                        </div>
                      ))}
                      {analyticsData.thisMonthOrders.length === 0 && (
                        <div className="p-8 text-center text-gray-400 text-sm">
                          No transactions this month.
                        </div>
                      )}
                   </div>
                </div>
              </>
            )}
        </div>
      </div>
    );
  };

  const ProfileView = () => (
    <div className="pb-24 p-6 animate-fade-in">
        <div className="text-center mb-8">
            <div className="w-24 h-24 bg-emerald-100 rounded-full mx-auto mb-4 flex items-center justify-center text-emerald-600 text-3xl font-bold">
                {profile.name.charAt(0)}
            </div>
            <h2 className="text-2xl font-bold text-gray-900">{profile.name}</h2>
            <p className="text-gray-500 text-sm mb-1">{profile.phoneNumber}</p>
            <p className="text-gray-400 text-xs flex items-center justify-center gap-1">
               <MapPin size={12} /> {profile.address}
            </p>
        </div>

        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 space-y-6">
            <h3 className="font-bold text-gray-800 border-b border-gray-100 pb-2">Nutritional Goals</h3>
            
            <div className="space-y-4">
                <div className="flex justify-between items-center">
                    <label className="text-sm text-gray-600">Daily Calorie Target</label>
                    <div className="flex items-center gap-2">
                        <input 
                            type="number" 
                            value={profile.dailyCalorieGoal}
                            onChange={(e) => setProfile({...profile, dailyCalorieGoal: Number(e.target.value)})}
                            className="w-20 text-right p-1 bg-gray-50 rounded border border-gray-200 text-sm font-medium focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                        />
                        <span className="text-xs text-gray-400 w-8">kcal</span>
                    </div>
                </div>
                <div className="flex justify-between items-center">
                    <label className="text-sm text-gray-600">Protein Target</label>
                    <div className="flex items-center gap-2">
                        <input 
                            type="number" 
                            value={profile.dailyProteinGoal}
                            onChange={(e) => setProfile({...profile, dailyProteinGoal: Number(e.target.value)})}
                            className="w-20 text-right p-1 bg-gray-50 rounded border border-gray-200 text-sm font-medium focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                        />
                        <span className="text-xs text-gray-400 w-8">g</span>
                    </div>
                </div>
                 <div className="flex justify-between items-center">
                    <label className="text-sm text-gray-600">Budget Limit (Monthly)</label>
                    <div className="flex items-center gap-2">
                        <input 
                            type="number" 
                            value={profile.budgetLimit}
                            onChange={(e) => setProfile({...profile, budgetLimit: Number(e.target.value)})}
                            className="w-20 text-right p-1 bg-gray-50 rounded border border-gray-200 text-sm font-medium focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                        />
                        <span className="text-xs text-gray-400 w-8">USD</span>
                    </div>
                </div>
            </div>

            <button className="w-full bg-emerald-500 text-white py-3 rounded-xl font-bold hover:bg-emerald-600 transition shadow-lg shadow-emerald-200 mt-4">
                Save Changes
            </button>
        </div>

        <div className="bg-emerald-50 rounded-2xl p-6 mt-6 border border-emerald-100">
            <h3 className="font-bold text-emerald-800 mb-2">Premium Status</h3>
            <p className="text-sm text-emerald-600 mb-4">You are currently on the free plan. Upgrade to unlock personalized AI meal plans.</p>
            <button className="text-xs font-bold uppercase tracking-wide text-emerald-700 hover:text-emerald-900">Upgrade Now &rarr;</button>
        </div>
        
        <button 
          onClick={() => setAuthStep('PHONE')}
          className="w-full mt-6 text-red-500 text-sm font-bold py-3 hover:bg-red-50 rounded-xl transition"
        >
          Sign Out
        </button>
    </div>
  );

  const OrderSuccessView = () => (
    <div className="fixed inset-0 bg-white z-50 flex flex-col items-center justify-center p-6 text-center animate-fade-in">
        <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mb-6">
            <CheckCircle2 size={40} className="text-green-600" />
        </div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Order Confirmed!</h2>
        <p className="text-gray-500 mb-8 max-w-xs mx-auto">Your food is on the way. Your nutrition stats have been updated.</p>
        
        {lastOrderAnalysis && (
            <div className="bg-gray-50 rounded-xl p-6 w-full max-w-md border border-gray-100 mb-8 text-left shadow-sm">
                <div className="flex items-start gap-3 mb-4">
                    <div className="p-2 bg-indigo-100 rounded-lg text-indigo-600 mt-1">
                        <Activity size={18} />
                    </div>
                    <div>
                        <h4 className="font-bold text-gray-800 text-sm">AI Health Insight</h4>
                        <p className="text-xs text-gray-600 italic mt-1">"{lastOrderAnalysis.healthTip}"</p>
                    </div>
                </div>
                <div className="flex items-start gap-3">
                    <div className="p-2 bg-amber-100 rounded-lg text-amber-600 mt-1">
                        <DollarSign size={18} />
                    </div>
                    <div>
                        <h4 className="font-bold text-gray-800 text-sm">Spending Insight</h4>
                        <p className="text-xs text-gray-600 italic mt-1">"{lastOrderAnalysis.spendingAdvice}"</p>
                    </div>
                </div>
            </div>
        )}

        <button 
            onClick={() => setView(AppView.ANALYTICS)}
            className="w-full max-w-md bg-emerald-500 text-white py-3 rounded-xl font-bold hover:bg-emerald-600 transition"
        >
            Track Progress
        </button>
        <button 
            onClick={() => setView(AppView.HOME)}
            className="mt-4 text-sm text-gray-500 hover:text-gray-900 font-medium"
        >
            Back to Home
        </button>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 font-sans max-w-lg mx-auto shadow-2xl relative overflow-hidden bg-white">
      
      {/* Main Content Area */}
      {view === AppView.HOME && <HomeView />}
      {view === AppView.ANALYTICS && <AnalyticsView />}
      {view === AppView.PROFILE && <ProfileView />}
      {view === AppView.ORDER_SUCCESS && <OrderSuccessView />}

      {/* Cart Drawer (Overlay) */}
      {isCartOpen && (
        <div className="absolute inset-0 z-40">
          <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" onClick={() => setIsCartOpen(false)}></div>
          <div className="absolute bottom-0 left-0 right-0 bg-white rounded-t-3xl shadow-2xl max-h-[80vh] flex flex-col animate-slide-up">
            <div className="p-6 border-b border-gray-100 flex justify-between items-center">
              <h2 className="text-xl font-bold">Your Cart</h2>
              <button onClick={() => setIsCartOpen(false)} className="p-2 hover:bg-gray-100 rounded-full"><Minus size={20}/></button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-6 space-y-4 no-scrollbar">
                {cart.length === 0 ? (
                    <div className="text-center py-10 text-gray-400">
                        <ShoppingBag size={48} className="mx-auto mb-4 opacity-20" />
                        <p>Your cart is empty.</p>
                    </div>
                ) : (
                    cart.map(item => (
                        <div key={item.id} className="flex justify-between items-center">
                            <div className="flex items-center gap-3">
                                <img src={item.image} alt={item.name} className="w-16 h-16 rounded-lg object-cover" />
                                <div>
                                    <h4 className="font-bold text-sm text-gray-800">{item.name}</h4>
                                    <p className="text-emerald-600 font-bold text-sm">${item.price.toFixed(2)}</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-3 bg-gray-50 rounded-lg p-1">
                                <button onClick={() => updateQuantity(item.id, -1)} className="p-1 hover:bg-white rounded-md shadow-sm transition"><Minus size={14}/></button>
                                <span className="text-sm font-bold w-4 text-center">{item.quantity}</span>
                                <button onClick={() => updateQuantity(item.id, 1)} className="p-1 hover:bg-white rounded-md shadow-sm transition"><Plus size={14}/></button>
                            </div>
                        </div>
                    ))
                )}
            </div>

            {cart.length > 0 && (
                <div className="p-6 border-t border-gray-100 bg-gray-50">
                    <div className="flex justify-between mb-4">
                        <span className="text-gray-500">Total</span>
                        <span className="text-xl font-bold text-gray-900">${cartTotal.toFixed(2)}</span>
                    </div>
                    <button 
                        disabled={isProcessing}
                        onClick={handleCheckout}
                        className="w-full bg-gray-900 text-white py-3.5 rounded-xl font-bold hover:bg-emerald-600 disabled:bg-gray-400 transition flex justify-center items-center gap-2"
                    >
                        {isProcessing ? <Loader2 className="animate-spin" /> : "Checkout Now"}
                    </button>
                    {isProcessing && <p className="text-xs text-center mt-2 text-emerald-600 animate-pulse">AI is analyzing nutrition data...</p>}
                </div>
            )}
          </div>
        </div>
      )}

      {/* Bottom Navigation */}
      {view !== AppView.ORDER_SUCCESS && (
        <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-100 px-6 pb-6 pt-2 max-w-lg mx-auto z-20 flex justify-between items-center">
            <TabButton 
                active={view === AppView.HOME} 
                onClick={() => setView(AppView.HOME)} 
                icon={Home} 
                label="Home" 
            />
             <TabButton 
                active={view === AppView.ANALYTICS} 
                onClick={() => setView(AppView.ANALYTICS)} 
                icon={PieChart} 
                label="Analytics" 
            />
             <TabButton 
                active={view === AppView.PROFILE} 
                onClick={() => setView(AppView.PROFILE)} 
                icon={User} 
                label="Profile" 
            />
        </nav>
      )}

      {/* Global Styles for Animations */}
      <style>{`
        @keyframes slide-up {
            from { transform: translateY(100%); }
            to { transform: translateY(0); }
        }
        .animate-slide-up {
            animation: slide-up 0.3s ease-out forwards;
        }
        @keyframes fade-in {
            from { opacity: 0; }
            to { opacity: 1; }
        }
        .animate-fade-in {
            animation: fade-in 0.4s ease-out forwards;
        }
      `}</style>
    </div>
  );
};

export default App;