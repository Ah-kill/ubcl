'use client';

import { useState, useEffect, createContext, useContext } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';
import {
  ShoppingCart,
  Package,
  User,
  Phone,
  Store,
  MapPin,
  Truck,
  ChevronLeft,
  ChevronRight,
  Plus,
  Minus,
  Trash2,
  Check,
  LogOut,
  Settings,
  LayoutDashboard,
  Users,
  ShoppingBag,
  List,
  Grid,
  Search,
  Menu,
  X,
  CreditCard,
  Clock,
  CheckCircle,
  AlertCircle,
  Edit,
  Eye
} from 'lucide-react';

// ============ CONTEXT ============
const AppContext = createContext();

function AppProvider({ children }) {
  const [user, setUser] = useState(null);
  const [cart, setCart] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Check for existing session
    const savedUser = localStorage.getItem('b2b_user');
    const savedCart = localStorage.getItem('b2b_cart');
    
    if (savedUser) {
      setUser(JSON.parse(savedUser));
    }
    if (savedCart) {
      setCart(JSON.parse(savedCart));
    }
    setIsLoading(false);
  }, []);

  useEffect(() => {
    if (cart.length > 0) {
      localStorage.setItem('b2b_cart', JSON.stringify(cart));
    }
  }, [cart]);

  const login = (userData, token) => {
    setUser(userData);
    localStorage.setItem('b2b_user', JSON.stringify(userData));
    localStorage.setItem('b2b_token', token);
  };

  const logout = () => {
    setUser(null);
    setCart([]);
    localStorage.removeItem('b2b_user');
    localStorage.removeItem('b2b_token');
    localStorage.removeItem('b2b_cart');
  };

  const addToCart = (product, variant, quantity) => {
    setCart(prev => {
      const existingIndex = prev.findIndex(
        item => item.productId === product.id && item.variantId === variant.id
      );
      
      if (existingIndex >= 0) {
        const updated = [...prev];
        updated[existingIndex].quantity += quantity;
        return updated;
      }
      
      return [...prev, {
        productId: product.id,
        productName: product.name,
        variantId: variant.id,
        variantName: variant.name,
        price: variant.price,
        quantity,
        image: product.image
      }];
    });
    toast.success('Added to cart!');
  };

  const updateCartQuantity = (productId, variantId, quantity) => {
    if (quantity <= 0) {
      removeFromCart(productId, variantId);
      return;
    }
    setCart(prev => prev.map(item => 
      item.productId === productId && item.variantId === variantId
        ? { ...item, quantity }
        : item
    ));
  };

  const removeFromCart = (productId, variantId) => {
    setCart(prev => prev.filter(
      item => !(item.productId === productId && item.variantId === variantId)
    ));
    toast.info('Removed from cart');
  };

  const clearCart = () => {
    setCart([]);
    localStorage.removeItem('b2b_cart');
  };

  const cartTotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <AppContext.Provider value={{
      user, login, logout, isLoading,
      cart, addToCart, updateCartQuantity, removeFromCart, clearCart,
      cartTotal, cartCount
    }}>
      {children}
    </AppContext.Provider>
  );
}

function useApp() {
  return useContext(AppContext);
}

// ============ API HELPERS ============
const api = {
  get: async (endpoint) => {
    const res = await fetch(`/api${endpoint}`);
    return res.json();
  },
  post: async (endpoint, data) => {
    const res = await fetch(`/api${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    return res.json();
  },
  put: async (endpoint, data) => {
    const res = await fetch(`/api${endpoint}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    return res.json();
  },
  delete: async (endpoint) => {
    const res = await fetch(`/api${endpoint}`, { method: 'DELETE' });
    return res.json();
  }
};

// ============ AUTH COMPONENTS ============
function LoginPage({ onLogin }) {
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [step, setStep] = useState('phone'); // phone | otp
  const [loading, setLoading] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminCreds, setAdminCreds] = useState({ username: '', password: '' });

  const sendOTP = async () => {
    if (phone.length < 10) {
      toast.error('Please enter a valid phone number');
      return;
    }
    setLoading(true);
    try {
      const result = await api.post('/auth/send-otp', { phone });
      if (result.success) {
        toast.success('OTP sent! (Demo: 123456)');
        setStep('otp');
      } else {
        toast.error(result.error || 'Failed to send OTP');
      }
    } catch (error) {
      toast.error('Failed to send OTP');
    }
    setLoading(false);
  };

  const verifyOTP = async () => {
    setLoading(true);
    try {
      const result = await api.post('/auth/verify-otp', { phone, otp });
      if (result.success) {
        toast.success('Login successful!');
        onLogin(result.user, result.token, result.isNewUser);
      } else {
        toast.error(result.error || 'Invalid OTP');
      }
    } catch (error) {
      toast.error('Verification failed');
    }
    setLoading(false);
  };

  const adminLogin = async () => {
    setLoading(true);
    try {
      const result = await api.post('/auth/admin-login', adminCreds);
      if (result.success) {
        toast.success('Admin login successful!');
        onLogin(result.user, result.token, false);
      } else {
        toast.error(result.error || 'Invalid credentials');
      }
    } catch (error) {
      toast.error('Login failed');
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-50 to-indigo-100 p-4">
      <Card className="w-full max-w-md shadow-xl">
        <CardHeader className="text-center">
          <div className="mx-auto w-16 h-16 bg-primary rounded-full flex items-center justify-center mb-4">
            <Package className="w-8 h-8 text-primary-foreground" />
          </div>
          <CardTitle className="text-2xl">B2B OrderMate</CardTitle>
          <CardDescription>Your business ordering partner</CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs value={isAdmin ? 'admin' : 'customer'} onValueChange={(v) => setIsAdmin(v === 'admin')}>
            <TabsList className="grid w-full grid-cols-2 mb-6">
              <TabsTrigger value="customer">Customer</TabsTrigger>
              <TabsTrigger value="admin">Admin</TabsTrigger>
            </TabsList>
            
            <TabsContent value="customer">
              {step === 'phone' ? (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="phone">Phone Number</Label>
                    <div className="flex gap-2">
                      <div className="flex items-center px-3 bg-muted rounded-md text-sm">
                        +91
                      </div>
                      <Input
                        id="phone"
                        type="tel"
                        placeholder="Enter your phone number"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                        className="flex-1"
                      />
                    </div>
                  </div>
                  <Button 
                    className="w-full" 
                    onClick={sendOTP} 
                    disabled={loading || phone.length < 10}
                  >
                    {loading ? 'Sending...' : 'Send OTP'}
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="text-center text-sm text-muted-foreground mb-4">
                    OTP sent to +91 {phone}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="otp">Enter OTP</Label>
                    <Input
                      id="otp"
                      type="text"
                      placeholder="Enter 6-digit OTP"
                      value={otp}
                      onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      className="text-center text-2xl tracking-widest"
                    />
                  </div>
                  <Button 
                    className="w-full" 
                    onClick={verifyOTP} 
                    disabled={loading || otp.length < 6}
                  >
                    {loading ? 'Verifying...' : 'Verify & Login'}
                  </Button>
                  <Button 
                    variant="ghost" 
                    className="w-full" 
                    onClick={() => setStep('phone')}
                  >
                    Change Number
                  </Button>
                </div>
              )}
            </TabsContent>
            
            <TabsContent value="admin">
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="username">Username</Label>
                  <Input
                    id="username"
                    placeholder="admin"
                    value={adminCreds.username}
                    onChange={(e) => setAdminCreds(prev => ({ ...prev, username: e.target.value }))}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password">Password</Label>
                  <Input
                    id="password"
                    type="password"
                    placeholder="admin123"
                    value={adminCreds.password}
                    onChange={(e) => setAdminCreds(prev => ({ ...prev, password: e.target.value }))}
                  />
                </div>
                <Button 
                  className="w-full" 
                  onClick={adminLogin} 
                  disabled={loading}
                >
                  {loading ? 'Logging in...' : 'Admin Login'}
                </Button>
                <p className="text-xs text-center text-muted-foreground">
                  Demo: admin / admin123
                </p>
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}

// ============ ONBOARDING COMPONENT ============
function OnboardingDialog({ open, onComplete }) {
  const { user, login } = useApp();
  const [form, setForm] = useState({
    name: '',
    storeName: '',
    address: ''
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!form.name || !form.storeName) {
      toast.error('Please fill all required fields');
      return;
    }
    setLoading(true);
    try {
      const result = await api.post('/auth/update-profile', {
        userId: user.id,
        ...form
      });
      if (result.success) {
        login({ ...user, ...form }, localStorage.getItem('b2b_token'));
        toast.success('Profile updated!');
        onComplete();
      }
    } catch (error) {
      toast.error('Failed to update profile');
    }
    setLoading(false);
  };

  return (
    <Dialog open={open}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Complete Your Profile</DialogTitle>
          <DialogDescription>
            Please provide your business details to continue
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="name">Your Name *</Label>
            <Input
              id="name"
              placeholder="Enter your name"
              value={form.name}
              onChange={(e) => setForm(prev => ({ ...prev, name: e.target.value }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="storeName">Store Name *</Label>
            <Input
              id="storeName"
              placeholder="Enter your store name"
              value={form.storeName}
              onChange={(e) => setForm(prev => ({ ...prev, storeName: e.target.value }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="address">Address</Label>
            <Input
              id="address"
              placeholder="Enter your business address"
              value={form.address}
              onChange={(e) => setForm(prev => ({ ...prev, address: e.target.value }))}
            />
          </div>
        </div>
        <DialogFooter>
          <Button onClick={handleSubmit} disabled={loading} className="w-full">
            {loading ? 'Saving...' : 'Save & Continue'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ============ HEADER COMPONENT ============
function Header({ onNavigate, currentPage }) {
  const { user, logout, cartCount } = useApp();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 bg-white border-b shadow-sm">
      <div className="container mx-auto px-4 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button 
              className="lg:hidden p-2 hover:bg-muted rounded-md"
              onClick={() => setMenuOpen(!menuOpen)}
            >
              {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <div 
              className="flex items-center gap-2 cursor-pointer" 
              onClick={() => onNavigate('categories')}
            >
              <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center">
                <Package className="w-5 h-5 text-primary-foreground" />
              </div>
              <div className="hidden sm:block">
                <h1 className="font-bold text-lg">B2B OrderMate</h1>
                <p className="text-xs text-muted-foreground">Business Ordering</p>
              </div>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onNavigate('orders')}
              className="hidden sm:flex"
            >
              <ShoppingBag className="w-4 h-4 mr-2" /> My Orders
            </Button>
            
            <Button
              variant="ghost"
              size="icon"
              className="relative"
              onClick={() => onNavigate('cart')}
            >
              <ShoppingCart className="w-5 h-5" />
              {cartCount > 0 && (
                <Badge className="absolute -top-1 -right-1 h-5 w-5 p-0 flex items-center justify-center text-xs">
                  {cartCount}
                </Badge>
              )}
            </Button>
            
            <div className="hidden sm:flex items-center gap-2 pl-2 border-l">
              <div className="text-right">
                <p className="text-sm font-medium">{user?.name || user?.phone}</p>
                <p className="text-xs text-muted-foreground">{user?.storeName || 'Customer'}</p>
              </div>
              <Button variant="ghost" size="icon" onClick={logout}>
                <LogOut className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>
        
        {/* Mobile menu */}
        {menuOpen && (
          <nav className="lg:hidden mt-4 pb-2 border-t pt-4">
            <div className="flex flex-col gap-2">
              <Button 
                variant={currentPage === 'categories' ? 'secondary' : 'ghost'} 
                className="justify-start"
                onClick={() => { onNavigate('categories'); setMenuOpen(false); }}
              >
                <Grid className="w-4 h-4 mr-2" /> Categories
              </Button>
              <Button 
                variant={currentPage === 'orders' ? 'secondary' : 'ghost'} 
                className="justify-start"
                onClick={() => { onNavigate('orders'); setMenuOpen(false); }}
              >
                <ShoppingBag className="w-4 h-4 mr-2" /> My Orders
              </Button>
              <Separator />
              <div className="flex items-center justify-between px-4 py-2">
                <div>
                  <p className="text-sm font-medium">{user?.name || user?.phone}</p>
                  <p className="text-xs text-muted-foreground">{user?.storeName}</p>
                </div>
                <Button variant="ghost" size="sm" onClick={logout}>
                  <LogOut className="w-4 h-4 mr-2" /> Logout
                </Button>
              </div>
            </div>
          </nav>
        )}
      </div>
    </header>
  );
}

// ============ CATEGORY PAGE ============
function CategoryPage({ onSelectCategory }) {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadCategories();
  }, []);

  const loadCategories = async () => {
    try {
      const data = await api.get('/categories');
      setCategories(data);
    } catch (error) {
      toast.error('Failed to load categories');
    }
    setLoading(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-6">
      <div className="mb-6">
        <h2 className="text-2xl font-bold">Shop by Category</h2>
        <p className="text-muted-foreground">Browse our wide range of products</p>
      </div>
      
      {categories.length === 0 ? (
        <Card className="p-8 text-center">
          <p className="text-muted-foreground">No categories available</p>
          <Button className="mt-4" onClick={() => api.post('/seed', {})}>
            Seed Demo Data
          </Button>
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {categories.map(category => (
            <Card 
              key={category.id} 
              className="cursor-pointer hover:shadow-lg transition-shadow overflow-hidden group"
              onClick={() => onSelectCategory(category)}
            >
              <div className="aspect-video bg-muted relative overflow-hidden">
                <img 
                  src={category.image || 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400'}
                  alt={category.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                />
              </div>
              <CardContent className="p-4">
                <h3 className="font-semibold text-lg">{category.name}</h3>
                <p className="text-sm text-muted-foreground line-clamp-2">{category.description}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

// ============ SUBCATEGORY PAGE ============
function SubcategoryPage({ category, onSelectSubcategory, onBack }) {
  const [subcategories, setSubcategories] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadSubcategories();
  }, [category]);

  const loadSubcategories = async () => {
    try {
      const data = await api.get(`/subcategories?categoryId=${category.id}`);
      setSubcategories(data);
    } catch (error) {
      toast.error('Failed to load subcategories');
    }
    setLoading(false);
  };

  return (
    <div className="container mx-auto px-4 py-6">
      <Button variant="ghost" onClick={onBack} className="mb-4">
        <ChevronLeft className="w-4 h-4 mr-2" /> Back to Categories
      </Button>
      
      <div className="mb-6">
        <h2 className="text-2xl font-bold">{category.name}</h2>
        <p className="text-muted-foreground">Select a subcategory</p>
      </div>
      
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      ) : subcategories.length === 0 ? (
        <Card className="p-8 text-center">
          <p className="text-muted-foreground">No subcategories available</p>
        </Card>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {subcategories.map(sub => (
            <Card 
              key={sub.id} 
              className="cursor-pointer hover:shadow-md hover:border-primary transition-all"
              onClick={() => onSelectSubcategory(sub)}
            >
              <CardContent className="p-4 text-center">
                <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-3">
                  <Package className="w-6 h-6 text-primary" />
                </div>
                <h3 className="font-medium text-sm">{sub.name}</h3>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

// ============ PRODUCT PAGE ============
function ProductPage({ subcategory, category, onBack }) {
  const { addToCart } = useApp();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [selectedVariant, setSelectedVariant] = useState(null);
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    loadProducts();
  }, [subcategory]);

  const loadProducts = async () => {
    try {
      const data = await api.get(`/products?subcategoryId=${subcategory.id}`);
      setProducts(data);
    } catch (error) {
      toast.error('Failed to load products');
    }
    setLoading(false);
  };

  const handleAddToCart = () => {
    if (!selectedVariant) {
      toast.error('Please select a variant');
      return;
    }
    addToCart(selectedProduct, selectedVariant, quantity);
    setSelectedProduct(null);
    setSelectedVariant(null);
    setQuantity(1);
  };

  return (
    <div className="container mx-auto px-4 py-6">
      <Button variant="ghost" onClick={onBack} className="mb-4">
        <ChevronLeft className="w-4 h-4 mr-2" /> Back to {category.name}
      </Button>
      
      <div className="mb-6">
        <h2 className="text-2xl font-bold">{subcategory.name}</h2>
        <p className="text-muted-foreground">Browse products</p>
      </div>
      
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      ) : products.length === 0 ? (
        <Card className="p-8 text-center">
          <p className="text-muted-foreground">No products available</p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {products.map(product => (
            <Card key={product.id} className="overflow-hidden">
              <div className="aspect-square bg-muted">
                <img
                  src={product.image || 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400&h=300&fit=crop'}
                  alt={product.name}
                  className="w-full h-full object-cover"
                />
              </div>
              <CardContent className="p-4">
                <h3 className="font-semibold mb-1">{product.name}</h3>
                <p className="text-sm text-muted-foreground line-clamp-2 mb-3">{product.description}</p>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-muted-foreground">Starting from</p>
                    <p className="font-bold text-lg">₹{Math.min(...product.variants.map(v => v.price))}</p>
                  </div>
                  <Button size="sm" onClick={() => { setSelectedProduct(product); setSelectedVariant(null); setQuantity(1); }}>
                    Add
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
      
      {/* Product Detail Dialog */}
      <Dialog open={!!selectedProduct} onOpenChange={() => setSelectedProduct(null)}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{selectedProduct?.name}</DialogTitle>
            <DialogDescription>{selectedProduct?.description}</DialogDescription>
          </DialogHeader>
          
          <div className="py-4">
            <Label className="mb-3 block font-semibold">Select Variant</Label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {selectedProduct?.variants?.map(variant => (
                <button
                  key={variant.id}
                  className={`p-3 rounded-lg border-2 text-left transition-all ${
                    selectedVariant?.id === variant.id 
                      ? 'border-primary bg-primary/5' 
                      : 'border-border hover:border-primary/50'
                  }`}
                  onClick={() => setSelectedVariant(variant)}
                >
                  <div className="font-medium">{variant.name}</div>
                  <div className="text-primary font-bold">₹{variant.price}</div>
                  {variant.stock && (
                    <div className="text-xs text-muted-foreground">Stock: {variant.stock}</div>
                  )}
                </button>
              ))}
            </div>
            
            {/* Variant Details Section */}
            {selectedVariant && (
              <div className="mt-6 space-y-4">
                {/* Variant Image and Description */}
                <div className="flex gap-4 p-4 bg-muted/50 rounded-lg border">
                  {selectedVariant.image && (
                    <div className="w-24 h-24 flex-shrink-0 rounded-lg overflow-hidden bg-white">
                      <img 
                        src={selectedVariant.image} 
                        alt={selectedVariant.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                  <div className="flex-1">
                    <h4 className="font-semibold text-lg">{selectedVariant.name}</h4>
                    {selectedVariant.description && (
                      <p className="text-sm text-muted-foreground mt-1">{selectedVariant.description}</p>
                    )}
                    <div className="mt-2">
                      <Badge variant="outline" className="mr-2">Price: ₹{selectedVariant.price}</Badge>
                      {selectedVariant.stock && (
                        <Badge variant={selectedVariant.stock > 20 ? 'secondary' : 'destructive'}>
                          {selectedVariant.stock > 20 ? 'In Stock' : `Only ${selectedVariant.stock} left`}
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>

                {/* Quantity Selector */}
                <div>
                  <Label className="mb-3 block">Quantity</Label>
                  <div className="flex items-center gap-3">
                    <Button 
                      variant="outline" 
                      size="icon"
                      onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    >
                      <Minus className="w-4 h-4" />
                    </Button>
                    <span className="text-xl font-semibold w-12 text-center">{quantity}</span>
                    <Button 
                      variant="outline" 
                      size="icon"
                      onClick={() => setQuantity(quantity + 1)}
                    >
                      <Plus className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
                
                {/* Price Summary */}
                <div className="p-4 bg-primary/5 rounded-lg border border-primary/20">
                  <div className="flex justify-between text-sm">
                    <span>Price per unit</span>
                    <span>₹{selectedVariant.price}</span>
                  </div>
                  <div className="flex justify-between text-sm mt-1">
                    <span>Quantity</span>
                    <span>× {quantity}</span>
                  </div>
                  <Separator className="my-2" />
                  <div className="flex justify-between font-bold text-lg">
                    <span>Total</span>
                    <span className="text-primary">₹{selectedVariant.price * quantity}</span>
                  </div>
                </div>
              </div>
            )}
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setSelectedProduct(null)}>
              Cancel
            </Button>
            <Button onClick={handleAddToCart} disabled={!selectedVariant}>
              <ShoppingCart className="w-4 h-4 mr-2" />
              Add to Cart
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ============ CART PAGE ============
function CartPage({ onCheckout, onBack }) {
  const { cart, updateCartQuantity, removeFromCart, cartTotal } = useApp();

  if (cart.length === 0) {
    return (
      <div className="container mx-auto px-4 py-6">
        <Button variant="ghost" onClick={onBack} className="mb-4">
          <ChevronLeft className="w-4 h-4 mr-2" /> Continue Shopping
        </Button>
        
        <Card className="p-12 text-center">
          <ShoppingCart className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
          <h3 className="text-xl font-semibold mb-2">Your cart is empty</h3>
          <p className="text-muted-foreground mb-4">Add products to get started</p>
          <Button onClick={onBack}>Browse Products</Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-6">
      <Button variant="ghost" onClick={onBack} className="mb-4">
        <ChevronLeft className="w-4 h-4 mr-2" /> Continue Shopping
      </Button>
      
      <div className="mb-6">
        <h2 className="text-2xl font-bold">Shopping Cart</h2>
        <p className="text-muted-foreground">{cart.length} items in cart</p>
      </div>
      
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          {cart.map((item, index) => (
            <Card key={`${item.productId}-${item.variantId}`} className="p-4">
              <div className="flex gap-4">
                <div className="w-20 h-20 bg-muted rounded-lg overflow-hidden flex-shrink-0">
                  <img 
                    src={item.image || 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400&h=300&fit=crop'}
                    alt={item.productName}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold">{item.productName}</h3>
                  <p className="text-sm text-muted-foreground">Variant: {item.variantName}</p>
                  <p className="font-medium text-primary">₹{item.price} each</p>
                </div>
                <div className="flex flex-col items-end gap-2">
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="h-8 w-8"
                    onClick={() => removeFromCart(item.productId, item.variantId)}
                  >
                    <Trash2 className="w-4 h-4 text-destructive" />
                  </Button>
                  <div className="flex items-center gap-2">
                    <Button 
                      variant="outline" 
                      size="icon" 
                      className="h-8 w-8"
                      onClick={() => updateCartQuantity(item.productId, item.variantId, item.quantity - 1)}
                    >
                      <Minus className="w-3 h-3" />
                    </Button>
                    <span className="w-8 text-center font-medium">{item.quantity}</span>
                    <Button 
                      variant="outline" 
                      size="icon" 
                      className="h-8 w-8"
                      onClick={() => updateCartQuantity(item.productId, item.variantId, item.quantity + 1)}
                    >
                      <Plus className="w-3 h-3" />
                    </Button>
                  </div>
                  <p className="font-bold">₹{item.price * item.quantity}</p>
                </div>
              </div>
            </Card>
          ))}
        </div>
        
        <div>
          <Card className="p-6 sticky top-24">
            <h3 className="font-semibold text-lg mb-4">Order Summary</h3>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Subtotal</span>
                <span>₹{cartTotal}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Shipping</span>
                <span className="text-green-600">Free</span>
              </div>
              <Separator />
              <div className="flex justify-between text-lg font-bold">
                <span>Total</span>
                <span>₹{cartTotal}</span>
              </div>
            </div>
            <Button className="w-full mt-6" size="lg" onClick={onCheckout}>
              Proceed to Checkout
            </Button>
          </Card>
        </div>
      </div>
    </div>
  );
}

// ============ CHECKOUT PAGE ============
function CheckoutPage({ onSuccess, onBack }) {
  const { user, cart, cartTotal, clearCart } = useApp();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    name: user?.name || '',
    storeName: user?.storeName || '',
    phone: user?.phone || '',
    address: user?.address || '',
    transportMode: 'standard'
  });

  const handlePlaceOrder = async () => {
    if (!form.name || !form.phone || !form.address) {
      toast.error('Please fill all required fields');
      return;
    }
    
    setLoading(true);
    try {
      const order = await api.post('/orders', {
        userId: user?.id,
        items: cart,
        customerDetails: form,
        totalAmount: cartTotal,
        transportMode: form.transportMode
      });
      
      if (order.id) {
        clearCart();
        toast.success('Order placed successfully!');
        onSuccess(order);
      } else {
        toast.error('Failed to place order');
      }
    } catch (error) {
      toast.error('Failed to place order');
    }
    setLoading(false);
  };

  return (
    <div className="container mx-auto px-4 py-6">
      <Button variant="ghost" onClick={onBack} className="mb-4">
        <ChevronLeft className="w-4 h-4 mr-2" /> Back to Cart
      </Button>
      
      <div className="mb-6">
        <h2 className="text-2xl font-bold">Checkout</h2>
        <p className="text-muted-foreground">Complete your order</p>
      </div>
      
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="space-y-6">
          <Card className="p-6">
            <h3 className="font-semibold text-lg mb-4 flex items-center gap-2">
              <User className="w-5 h-5" /> Customer Details
            </h3>
            <div className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Name *</Label>
                  <Input
                    id="name"
                    placeholder="Your name"
                    value={form.name}
                    onChange={(e) => setForm(prev => ({ ...prev, name: e.target.value }))}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone">Phone *</Label>
                  <Input
                    id="phone"
                    placeholder="Phone number"
                    value={form.phone}
                    onChange={(e) => setForm(prev => ({ ...prev, phone: e.target.value }))}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="storeName">Store Name</Label>
                <Input
                  id="storeName"
                  placeholder="Your store name"
                  value={form.storeName}
                  onChange={(e) => setForm(prev => ({ ...prev, storeName: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="address">Delivery Address *</Label>
                <Input
                  id="address"
                  placeholder="Full delivery address"
                  value={form.address}
                  onChange={(e) => setForm(prev => ({ ...prev, address: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label>Transport Mode</Label>
                <Select 
                  value={form.transportMode} 
                  onValueChange={(v) => setForm(prev => ({ ...prev, transportMode: v }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="standard">Standard Delivery</SelectItem>
                    <SelectItem value="express">Express Delivery</SelectItem>
                    <SelectItem value="pickup">Self Pickup</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </Card>
          
          <Card className="p-6">
            <h3 className="font-semibold text-lg mb-4 flex items-center gap-2">
              <CreditCard className="w-5 h-5" /> Payment
            </h3>
            <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
              <p className="text-sm text-yellow-800">
                <strong>Demo Mode:</strong> Payment gateway integration (Razorpay) is mocked. 
                Click "Place Order" to simulate a successful payment.
              </p>
            </div>
          </Card>
        </div>
        
        <div>
          <Card className="p-6 sticky top-24">
            <h3 className="font-semibold text-lg mb-4">Order Summary</h3>
            
            <div className="max-h-64 overflow-y-auto space-y-3 mb-4">
              {cart.map(item => (
                <div key={`${item.productId}-${item.variantId}`} className="flex justify-between text-sm">
                  <span className="flex-1">
                    {item.productName} ({item.variantName}) x {item.quantity}
                  </span>
                  <span className="font-medium">₹{item.price * item.quantity}</span>
                </div>
              ))}
            </div>
            
            <Separator className="my-4" />
            
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Subtotal</span>
                <span>₹{cartTotal}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Shipping</span>
                <span className="text-green-600">Free</span>
              </div>
              <div className="flex justify-between text-lg font-bold pt-2 border-t">
                <span>Total</span>
                <span>₹{cartTotal}</span>
              </div>
            </div>
            
            <Button 
              className="w-full mt-6" 
              size="lg" 
              onClick={handlePlaceOrder}
              disabled={loading}
            >
              {loading ? 'Processing...' : 'Place Order'}
            </Button>
          </Card>
        </div>
      </div>
    </div>
  );
}

// ============ ORDER SUCCESS PAGE ============
function OrderSuccessPage({ order, onContinue }) {
  return (
    <div className="container mx-auto px-4 py-12">
      <Card className="max-w-lg mx-auto p-8 text-center">
        <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
          <CheckCircle className="w-10 h-10 text-green-600" />
        </div>
        
        <h2 className="text-2xl font-bold mb-2">Order Placed Successfully!</h2>
        <p className="text-muted-foreground mb-6">Thank you for your order</p>
        
        <div className="bg-muted p-4 rounded-lg mb-6">
          <p className="text-sm text-muted-foreground">Order Number</p>
          <p className="text-xl font-bold">{order.orderNumber}</p>
        </div>
        
        <div className="grid grid-cols-2 gap-4 text-left mb-6">
          <div>
            <p className="text-sm text-muted-foreground">Status</p>
            <Badge variant="secondary">{order.status}</Badge>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Total Amount</p>
            <p className="font-bold">₹{order.totalAmount}</p>
          </div>
        </div>
        
        <Button className="w-full" onClick={onContinue}>
          Continue Shopping
        </Button>
      </Card>
    </div>
  );
}

// ============ ORDERS PAGE (Enhanced with Order Details) ============
function OrdersPage({ onBack }) {
  const { user } = useApp();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState(null);

  useEffect(() => {
    loadOrders();
  }, []);

  const loadOrders = async () => {
    try {
      const data = await api.get(`/orders?userId=${user?.id}`);
      setOrders(data);
    } catch (error) {
      toast.error('Failed to load orders');
    }
    setLoading(false);
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'confirmed': return 'bg-purple-100 text-purple-800';
      case 'shipped': return 'bg-purple-100 text-purple-800';
      case 'delivered': return 'bg-green-100 text-green-800';
      case 'cancelled': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getPaymentStatusColor = (status) => {
    switch (status) {
      case 'paid': return 'bg-green-100 text-green-800';
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'failed': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="container mx-auto px-4 py-6">
      <Button variant="ghost" onClick={onBack} className="mb-4">
        <ChevronLeft className="w-4 h-4 mr-2" /> Back
      </Button>
      
      <div className="mb-6">
        <h2 className="text-2xl font-bold">My Orders</h2>
        <p className="text-muted-foreground">Track your order history</p>
      </div>
      
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      ) : orders.length === 0 ? (
        <Card className="p-8 text-center">
          <ShoppingBag className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
          <h3 className="text-xl font-semibold mb-2">No orders yet</h3>
          <p className="text-muted-foreground">Start shopping to see your orders here</p>
        </Card>
      ) : (
        <div className="space-y-4">
          {orders.map(order => (
            <Card 
              key={order.id} 
              className="p-4 cursor-pointer hover:shadow-md transition-shadow"
              onClick={() => setSelectedOrder(order)}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="font-semibold text-primary hover:underline">{order.orderNumber}</p>
                  <p className="text-sm text-muted-foreground">
                    {new Date(order.createdAt).toLocaleDateString('en-IN', {
                      day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
                    })}
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <Badge className={getStatusColor(order.status)}>
                    {order.status}
                  </Badge>
                  <p className="font-bold">₹{order.totalAmount}</p>
                  <Eye className="w-4 h-4 text-muted-foreground" />
                </div>
              </div>
              <Separator className="my-3" />
              <div className="flex items-center gap-4">
                <div className="flex -space-x-2">
                  {order.items?.slice(0, 3).map((item, idx) => (
                    <div key={idx} className="w-8 h-8 rounded-full border-2 border-white overflow-hidden bg-muted">
                      <img src={item.image || 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400&h=300&fit=crop'} alt={item.productName} className="w-full h-full object-cover" />
                    </div>
                  ))}
                  {order.items?.length > 3 && (
                    <div className="w-8 h-8 rounded-full border-2 border-white bg-muted flex items-center justify-center text-xs font-medium">
                      +{order.items.length - 3}
                    </div>
                  )}
                </div>
                <span className="text-sm text-muted-foreground">
                  {order.items?.length || 0} items • Click to view details
                </span>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Order Detail Modal */}
      <Dialog open={!!selectedOrder} onOpenChange={() => setSelectedOrder(null)}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ShoppingBag className="w-5 h-5" />
              Order Details
            </DialogTitle>
            <DialogDescription>
              {selectedOrder?.orderNumber}
            </DialogDescription>
          </DialogHeader>
          
          {selectedOrder && (
            <div className="space-y-6">
              {/* Order Status Section */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="text-center p-3 bg-muted rounded-lg">
                  <p className="text-xs text-muted-foreground mb-1">Order Status</p>
                  <Badge className={getStatusColor(selectedOrder.status)}>
                    {selectedOrder.status}
                  </Badge>
                </div>
                <div className="text-center p-3 bg-muted rounded-lg">
                  <p className="text-xs text-muted-foreground mb-1">Payment Status</p>
                  <Badge className={getPaymentStatusColor(selectedOrder.paymentStatus || 'pending')}>
                    {selectedOrder.paymentStatus || 'Pending'}
                  </Badge>
                </div>
                <div className="text-center p-3 bg-muted rounded-lg">
                  <p className="text-xs text-muted-foreground mb-1">Order Date</p>
                  <p className="font-medium text-sm">
                    {new Date(selectedOrder.createdAt).toLocaleDateString('en-IN', {
                      day: 'numeric', month: 'short', year: 'numeric'
                    })}
                  </p>
                </div>
                <div className="text-center p-3 bg-muted rounded-lg">
                  <p className="text-xs text-muted-foreground mb-1">Transport</p>
                  <p className="font-medium text-sm capitalize">
                    {selectedOrder.transportMode || 'Standard'}
                  </p>
                </div>
              </div>

              {/* Items Section */}
              <div>
                <h4 className="font-semibold mb-3 flex items-center gap-2">
                  <Package className="w-4 h-4" /> Order Items
                </h4>
                <div className="space-y-3">
                  {selectedOrder.items?.map((item, idx) => (
                    <div key={idx} className="flex gap-4 p-3 border rounded-lg">
                      <div className="w-16 h-16 bg-muted rounded-lg overflow-hidden flex-shrink-0">
                        <img 
                          src={item.image || 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400&h=300&fit=crop'} 
                          alt={item.productName}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="flex-1">
                        <p className="font-medium">{item.productName}</p>
                        <p className="text-sm text-muted-foreground">Variant: {item.variantName}</p>
                        <div className="flex items-center justify-between mt-1">
                          <span className="text-sm">₹{item.price} × {item.quantity}</span>
                          <span className="font-semibold">₹{item.price * item.quantity}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Order Summary */}
              <div className="bg-muted/50 rounded-lg p-4">
                <h4 className="font-semibold mb-3">Order Summary</h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Subtotal</span>
                    <span>₹{selectedOrder.totalAmount}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Shipping</span>
                    <span className="text-green-600">Free</span>
                  </div>
                  <Separator className="my-2" />
                  <div className="flex justify-between text-lg font-bold">
                    <span>Total</span>
                    <span>₹{selectedOrder.totalAmount}</span>
                  </div>
                </div>
              </div>

              {/* Delivery Info */}
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="p-4 border rounded-lg">
                  <h4 className="font-semibold mb-2 flex items-center gap-2">
                    <User className="w-4 h-4" /> Customer Details
                  </h4>
                  <div className="text-sm space-y-1">
                    <p><span className="text-muted-foreground">Name:</span> {selectedOrder.customerDetails?.name || 'N/A'}</p>
                    <p><span className="text-muted-foreground">Phone:</span> {selectedOrder.customerDetails?.phone || 'N/A'}</p>
                    <p><span className="text-muted-foreground">Store:</span> {selectedOrder.customerDetails?.storeName || 'N/A'}</p>
                  </div>
                </div>
                <div className="p-4 border rounded-lg">
                  <h4 className="font-semibold mb-2 flex items-center gap-2">
                    <MapPin className="w-4 h-4" /> Delivery Address
                  </h4>
                  <p className="text-sm">{selectedOrder.customerDetails?.address || 'N/A'}</p>
                </div>
              </div>
            </div>
          )}
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setSelectedOrder(null)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ============ ADMIN PANEL ============
function AdminPanel({ onLogout }) {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [stats, setStats] = useState(null);
  const [categories, setCategories] = useState([]);
  const [subcategories, setSubcategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Modal states
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [showSubcategoryModal, setShowSubcategoryModal] = useState(false);
  const [showProductModal, setShowProductModal] = useState(false);
  const [showOrderDetailModal, setShowOrderDetailModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [editingSubcategory, setEditingSubcategory] = useState(null);
  const [editingProduct, setEditingProduct] = useState(null);
  const [selectedOrderDetail, setSelectedOrderDetail] = useState(null);
  
  // Form states
  const [categoryForm, setCategoryForm] = useState({ name: '', description: '', image: '' });
  const [subcategoryForm, setSubcategoryForm] = useState({ name: '', categoryId: '', description: '' });
  const [productForm, setProductForm] = useState({
    name: '', description: '', image: '', subcategoryId: '',
    variants: [{ name: 'LSD', price: 0, stock: 100 }]
  });

  useEffect(() => {
    loadAdminData();
  }, []);

  const loadAdminData = async () => {
    try {
      const [statsData, catsData, subcatsData, prodsData, ordersData, usersData] = await Promise.all([
        api.get('/admin/stats'),
        api.get('/categories'),
        api.get('/subcategories'),
        api.get('/products'),
        api.get('/orders?admin=true'),
        api.get('/users')
      ]);
      setStats(statsData);
      setCategories(catsData);
      setSubcategories(subcatsData);
      setProducts(prodsData);
      setOrders(ordersData);
      setUsers(usersData);
    } catch (error) {
      toast.error('Failed to load admin data');
    }
    setLoading(false);
  };

  const handleDelete = async (type, id) => {
    if (!confirm('Are you sure you want to delete this item?')) return;
    
    try {
      await api.delete(`/${type}/${id}`);
      toast.success('Deleted successfully');
      loadAdminData();
    } catch (error) {
      toast.error('Failed to delete');
    }
  };

  const handleUpdateOrder = async (orderId, status) => {
    try {
      await api.put(`/orders/${orderId}`, { status });
      toast.success('Order updated');
      loadAdminData();
    } catch (error) {
      toast.error('Failed to update order');
    }
  };

  // Category CRUD
  const openCategoryModal = (category = null) => {
    if (category) {
      setEditingCategory(category);
      setCategoryForm({ name: category.name, description: category.description || '', image: category.image || '' });
    } else {
      setEditingCategory(null);
      setCategoryForm({ name: '', description: '', image: '' });
    }
    setShowCategoryModal(true);
  };

  const saveCategory = async () => {
    if (!categoryForm.name) {
      toast.error('Category name is required');
      return;
    }
    try {
      if (editingCategory) {
        await api.put(`/categories/${editingCategory.id}`, categoryForm);
        toast.success('Category updated');
      } else {
        await api.post('/categories', categoryForm);
        toast.success('Category created');
      }
      setShowCategoryModal(false);
      loadAdminData();
    } catch (error) {
      toast.error('Failed to save category');
    }
  };

  // Subcategory CRUD
  const openSubcategoryModal = (subcategory = null, categoryId = '') => {
    if (subcategory) {
      setEditingSubcategory(subcategory);
      setSubcategoryForm({ name: subcategory.name, categoryId: subcategory.categoryId, description: subcategory.description || '' });
    } else {
      setEditingSubcategory(null);
      setSubcategoryForm({ name: '', categoryId: categoryId, description: '' });
    }
    setShowSubcategoryModal(true);
  };

  const saveSubcategory = async () => {
    if (!subcategoryForm.name || !subcategoryForm.categoryId) {
      toast.error('Name and category are required');
      return;
    }
    try {
      if (editingSubcategory) {
        await api.put(`/subcategories/${editingSubcategory.id}`, subcategoryForm);
        toast.success('Subcategory updated');
      } else {
        await api.post('/subcategories', subcategoryForm);
        toast.success('Subcategory created');
      }
      setShowSubcategoryModal(false);
      loadAdminData();
    } catch (error) {
      toast.error('Failed to save subcategory');
    }
  };

  // Product CRUD
  const openProductModal = (product = null) => {
    if (product) {
      setEditingProduct(product);
      setProductForm({
        name: product.name,
        description: product.description || '',
        image: product.image || '',
        subcategoryId: product.subcategoryId,
        variants: product.variants || [{ name: 'LSD', description: '', image: '', price: 0, stock: 100 }]
      });
    } else {
      setEditingProduct(null);
      setProductForm({
        name: '', description: '', image: '', subcategoryId: '',
        variants: [{ name: 'LSD', description: '', image: '', price: 0, stock: 100 }]
      });
    }
    setShowProductModal(true);
  };

  const addVariant = () => {
    setProductForm(prev => ({
      ...prev,
      variants: [...prev.variants, { name: '', description: '', image: '', price: 0, stock: 100 }]
    }));
  };

  const removeVariant = (index) => {
    setProductForm(prev => ({
      ...prev,
      variants: prev.variants.filter((_, i) => i !== index)
    }));
  };

  const updateVariant = (index, field, value) => {
    setProductForm(prev => ({
      ...prev,
      variants: prev.variants.map((v, i) => i === index ? { ...v, [field]: value } : v)
    }));
  };

  const saveProduct = async () => {
    if (!productForm.name || !productForm.subcategoryId) {
      toast.error('Name and subcategory are required');
      return;
    }
    try {
      if (editingProduct) {
        await api.put(`/products/${editingProduct.id}`, productForm);
        toast.success('Product updated');
      } else {
        await api.post('/products', productForm);
        toast.success('Product created');
      }
      setShowProductModal(false);
      loadAdminData();
    } catch (error) {
      toast.error('Failed to save product');
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'confirmed': return 'bg-purple-100 text-purple-800';
      case 'shipped': return 'bg-purple-100 text-purple-800';
      case 'delivered': return 'bg-green-100 text-green-800';
      case 'cancelled': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-muted/30">
      {/* Admin Header */}
      <header className="bg-white border-b sticky top-0 z-50">
        <div className="container mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center">
              <Settings className="w-5 h-5 text-primary-foreground" />
            </div>
            <div>
              <h1 className="font-bold">Admin Panel</h1>
              <p className="text-xs text-muted-foreground">B2B OrderMate</p>
            </div>
          </div>
          <Button variant="ghost" onClick={onLogout}>
            <LogOut className="w-4 h-4 mr-2" /> Logout
          </Button>
        </div>
      </header>
      
      <div className="container mx-auto px-4 py-6">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="mb-6">
            <TabsTrigger value="dashboard"><LayoutDashboard className="w-4 h-4 mr-2" />Dashboard</TabsTrigger>
            <TabsTrigger value="categories"><Grid className="w-4 h-4 mr-2" />Categories</TabsTrigger>
            <TabsTrigger value="products"><Package className="w-4 h-4 mr-2" />Products</TabsTrigger>
            <TabsTrigger value="orders"><ShoppingBag className="w-4 h-4 mr-2" />Orders</TabsTrigger>
            <TabsTrigger value="users"><Users className="w-4 h-4 mr-2" />Customers</TabsTrigger>
          </TabsList>
          
          {/* Dashboard */}
          <TabsContent value="dashboard">
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
              <Card className="p-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                    <Grid className="w-6 h-6 text-purple-600" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{stats?.totalCategories || 0}</p>
                    <p className="text-sm text-muted-foreground">Categories</p>
                  </div>
                </div>
              </Card>
              <Card className="p-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                    <Package className="w-6 h-6 text-green-600" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{stats?.totalProducts || 0}</p>
                    <p className="text-sm text-muted-foreground">Products</p>
                  </div>
                </div>
              </Card>
              <Card className="p-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                    <ShoppingBag className="w-6 h-6 text-purple-600" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{stats?.totalOrders || 0}</p>
                    <p className="text-sm text-muted-foreground">Orders</p>
                  </div>
                </div>
              </Card>
              <Card className="p-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center">
                    <Users className="w-6 h-6 text-orange-600" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{stats?.totalUsers || 0}</p>
                    <p className="text-sm text-muted-foreground">Customers</p>
                  </div>
                </div>
              </Card>
            </div>
            
            <Card className="p-6">
              <h3 className="font-semibold mb-4">Recent Orders</h3>
              {stats?.recentOrders?.length === 0 ? (
                <p className="text-muted-foreground text-center py-8">No orders yet</p>
              ) : (
                <div className="space-y-3">
                  {stats?.recentOrders?.map(order => (
                    <div key={order.id} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                      <div>
                        <p className="font-medium">{order.orderNumber}</p>
                        <p className="text-sm text-muted-foreground">
                          {order.customerDetails?.name || 'Customer'}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold">₹{order.totalAmount}</p>
                        <Badge variant="outline">{order.status}</Badge>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </TabsContent>
          
          {/* Categories */}
          <TabsContent value="categories">
            <Card className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold">Categories & Subcategories</h3>
                <Button onClick={() => openCategoryModal()}>
                  <Plus className="w-4 h-4 mr-2" /> Add Category
                </Button>
              </div>
              <div className="space-y-4">
                {categories.map(cat => (
                  <div key={cat.id} className="border rounded-lg p-4">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-3">
                        <img src={cat.image || 'https://via.placeholder.com/48'} alt={cat.name} className="w-12 h-12 rounded-lg object-cover" />
                        <div>
                          <h4 className="font-medium">{cat.name}</h4>
                          <p className="text-sm text-muted-foreground">{cat.description}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button variant="ghost" size="icon" onClick={() => openCategoryModal(cat)}>
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => handleDelete('categories', cat.id)}>
                          <Trash2 className="w-4 h-4 text-destructive" />
                        </Button>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap mt-3">
                      {subcategories.filter(s => s.categoryId === cat.id).map(sub => (
                        <Badge key={sub.id} variant="secondary" className="flex items-center gap-1">
                          {sub.name}
                          <button 
                            className="ml-1 hover:text-primary"
                            onClick={() => openSubcategoryModal(sub)}
                          >
                            <Edit className="w-3 h-3" />
                          </button>
                          <button 
                            className="hover:text-destructive"
                            onClick={() => handleDelete('subcategories', sub.id)}
                          >
                            ×
                          </button>
                        </Badge>
                      ))}
                      <Button 
                        variant="outline" 
                        size="sm" 
                        className="h-6 text-xs"
                        onClick={() => openSubcategoryModal(null, cat.id)}
                      >
                        <Plus className="w-3 h-3 mr-1" /> Add
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </TabsContent>
          
          {/* Products */}
          <TabsContent value="products">
            <Card className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold">Products ({products.length})</h3>
                <Button onClick={() => openProductModal()}>
                  <Plus className="w-4 h-4 mr-2" /> Add Product
                </Button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left py-3 px-2">Product</th>
                      <th className="text-left py-3 px-2">Subcategory</th>
                      <th className="text-left py-3 px-2">Variants</th>
                      <th className="text-left py-3 px-2">Price Range</th>
                      <th className="text-left py-3 px-2">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {products.map(product => (
                      <tr key={product.id} className="border-b hover:bg-muted/50">
                        <td className="py-3 px-2">
                          <div className="flex items-center gap-3">
                            <img src={product.image || 'https://via.placeholder.com/40'} alt={product.name} className="w-10 h-10 rounded object-cover" />
                            <div>
                              <span className="font-medium">{product.name}</span>
                              <p className="text-xs text-muted-foreground line-clamp-1">{product.description}</p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-2">
                          <span className="text-sm">{subcategories.find(s => s.id === product.subcategoryId)?.name || 'N/A'}</span>
                        </td>
                        <td className="py-3 px-2">
                          <div className="flex flex-wrap gap-1">
                            {product.variants?.map(v => (
                              <Badge key={v.id} variant="outline" className="text-xs">{v.name}</Badge>
                            ))}
                          </div>
                        </td>
                        <td className="py-3 px-2">
                          ₹{Math.min(...(product.variants?.map(v => v.price) || [0]))} - 
                          ₹{Math.max(...(product.variants?.map(v => v.price) || [0]))}
                        </td>
                        <td className="py-3 px-2">
                          <div className="flex items-center gap-1">
                            <Button variant="ghost" size="icon" onClick={() => openProductModal(product)}>
                              <Edit className="w-4 h-4" />
                            </Button>
                            <Button variant="ghost" size="icon" onClick={() => handleDelete('products', product.id)}>
                              <Trash2 className="w-4 h-4 text-destructive" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </TabsContent>
          
          {/* Orders */}
          <TabsContent value="orders">
            <Card className="p-6">
              <h3 className="font-semibold mb-4">All Orders ({orders.length})</h3>
              {orders.length === 0 ? (
                <p className="text-muted-foreground text-center py-8">No orders yet</p>
              ) : (
                <div className="space-y-4">
                  {orders.map(order => (
                    <div key={order.id} className="border rounded-lg p-4 hover:shadow-md transition-shadow">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-3">
                        <div 
                          className="cursor-pointer"
                          onClick={() => { setSelectedOrderDetail(order); setShowOrderDetailModal(true); }}
                        >
                          <p className="font-semibold text-primary hover:underline">{order.orderNumber}</p>
                          <p className="text-sm text-muted-foreground">
                            {new Date(order.createdAt).toLocaleString('en-IN')}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Select 
                            value={order.status} 
                            onValueChange={(v) => handleUpdateOrder(order.id, v)}
                          >
                            <SelectTrigger className="w-32">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="pending">Pending</SelectItem>
                              <SelectItem value="confirmed">Confirmed</SelectItem>
                              <SelectItem value="shipped">Shipped</SelectItem>
                              <SelectItem value="delivered">Delivered</SelectItem>
                              <SelectItem value="cancelled">Cancelled</SelectItem>
                            </SelectContent>
                          </Select>
                          <span className="font-bold text-lg">₹{order.totalAmount}</span>
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => { setSelectedOrderDetail(order); setShowOrderDetailModal(true); }}
                          >
                            <Eye className="w-4 h-4 mr-1" /> View
                          </Button>
                        </div>
                      </div>
                      
                      {/* Order Items Preview */}
                      <div className="bg-muted/50 rounded-lg p-3 mb-3">
                        <p className="text-xs text-muted-foreground mb-2">Order Items ({order.items?.length || 0})</p>
                        <div className="flex items-center gap-3 overflow-x-auto">
                          {order.items?.slice(0, 4).map((item, idx) => (
                            <div key={idx} className="flex items-center gap-2 flex-shrink-0 bg-white p-2 rounded-lg">
                              <img src={item.image || 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400&h=300&fit=crop'} alt={item.productName} className="w-8 h-8 rounded object-cover" />
                              <div className="text-xs">
                                <p className="font-medium line-clamp-1">{item.productName}</p>
                                <p className="text-muted-foreground">×{item.quantity}</p>
                              </div>
                            </div>
                          ))}
                          {order.items?.length > 4 && (
                            <span className="text-xs text-muted-foreground">+{order.items.length - 4} more</span>
                          )}
                        </div>
                      </div>

                      <div className="grid sm:grid-cols-2 gap-4 text-sm">
                        <div>
                          <p className="text-muted-foreground">Customer</p>
                          <p className="font-medium">{order.customerDetails?.name || 'N/A'}</p>
                          <p>{order.customerDetails?.phone || 'N/A'}</p>
                          <p className="text-muted-foreground">{order.customerDetails?.storeName || ''}</p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Delivery</p>
                          <p>{order.customerDetails?.address || 'N/A'}</p>
                          <p>Transport: <span className="capitalize">{order.transportMode || 'Standard'}</span></p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </TabsContent>
          
          {/* Users */}
          <TabsContent value="users">
            <Card className="p-6">
              <h3 className="font-semibold mb-4">Customers ({users.length})</h3>
              {users.length === 0 ? (
                <p className="text-muted-foreground text-center py-8">No customers yet</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b">
                        <th className="text-left py-3 px-2">Name</th>
                        <th className="text-left py-3 px-2">Phone</th>
                        <th className="text-left py-3 px-2">Store</th>
                        <th className="text-left py-3 px-2">Joined</th>
                      </tr>
                    </thead>
                    <tbody>
                      {users.map(user => (
                        <tr key={user.id} className="border-b">
                          <td className="py-3 px-2">{user.name || 'N/A'}</td>
                          <td className="py-3 px-2">{user.phone}</td>
                          <td className="py-3 px-2">{user.storeName || 'N/A'}</td>
                          <td className="py-3 px-2">
                            {new Date(user.createdAt).toLocaleDateString('en-IN')}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          </TabsContent>
        </Tabs>

        {/* Category Modal */}
        <Dialog open={showCategoryModal} onOpenChange={setShowCategoryModal}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>{editingCategory ? 'Edit Category' : 'Add Category'}</DialogTitle>
              <DialogDescription>
                {editingCategory ? 'Update category details' : 'Create a new category'}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Category Name *</Label>
                <Input
                  placeholder="e.g., Electrical"
                  value={categoryForm.name}
                  onChange={(e) => setCategoryForm(prev => ({ ...prev, name: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label>Description</Label>
                <Input
                  placeholder="Category description"
                  value={categoryForm.description}
                  onChange={(e) => setCategoryForm(prev => ({ ...prev, description: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label>Image URL</Label>
                <Input
                  placeholder="https://example.com/image.jpg"
                  value={categoryForm.image}
                  onChange={(e) => setCategoryForm(prev => ({ ...prev, image: e.target.value }))}
                />
                {categoryForm.image && (
                  <div className="mt-2">
                    <img src={categoryForm.image} alt="Preview" className="w-20 h-20 rounded-lg object-cover" />
                  </div>
                )}
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowCategoryModal(false)}>Cancel</Button>
              <Button onClick={saveCategory}>{editingCategory ? 'Update' : 'Create'}</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Subcategory Modal */}
        <Dialog open={showSubcategoryModal} onOpenChange={setShowSubcategoryModal}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>{editingSubcategory ? 'Edit Subcategory' : 'Add Subcategory'}</DialogTitle>
              <DialogDescription>
                {editingSubcategory ? 'Update subcategory details' : 'Create a new subcategory'}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Subcategory Name *</Label>
                <Input
                  placeholder="e.g., LED Bulb"
                  value={subcategoryForm.name}
                  onChange={(e) => setSubcategoryForm(prev => ({ ...prev, name: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label>Category *</Label>
                <Select 
                  value={subcategoryForm.categoryId} 
                  onValueChange={(v) => setSubcategoryForm(prev => ({ ...prev, categoryId: v }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map(cat => (
                      <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Description</Label>
                <Input
                  placeholder="Subcategory description"
                  value={subcategoryForm.description}
                  onChange={(e) => setSubcategoryForm(prev => ({ ...prev, description: e.target.value }))}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowSubcategoryModal(false)}>Cancel</Button>
              <Button onClick={saveSubcategory}>{editingSubcategory ? 'Update' : 'Create'}</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Product Modal */}
        <Dialog open={showProductModal} onOpenChange={setShowProductModal}>
          <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editingProduct ? 'Edit Product' : 'Add Product'}</DialogTitle>
              <DialogDescription>
                {editingProduct ? 'Update product details and variants' : 'Create a new product with variants'}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Product Name *</Label>
                  <Input
                    placeholder="e.g., LED Bulb 9W"
                    value={productForm.name}
                    onChange={(e) => setProductForm(prev => ({ ...prev, name: e.target.value }))}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Subcategory *</Label>
                  <Select 
                    value={productForm.subcategoryId} 
                    onValueChange={(v) => setProductForm(prev => ({ ...prev, subcategoryId: v }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select subcategory" />
                    </SelectTrigger>
                    <SelectContent>
                      {subcategories.map(sub => (
                        <SelectItem key={sub.id} value={sub.id}>
                          {categories.find(c => c.id === sub.categoryId)?.name} → {sub.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2">
                <Label>Description</Label>
                <Input
                  placeholder="Product description"
                  value={productForm.description}
                  onChange={(e) => setProductForm(prev => ({ ...prev, description: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label>Image URL</Label>
                <Input
                  placeholder="https://example.com/product.jpg"
                  value={productForm.image}
                  onChange={(e) => setProductForm(prev => ({ ...prev, image: e.target.value }))}
                />
                {productForm.image && (
                  <div className="mt-2">
                    <img src={productForm.image} alt="Preview" className="w-20 h-20 rounded-lg object-cover" />
                  </div>
                )}
              </div>
              
              {/* Variants Section */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label className="text-base font-semibold">Product Variants</Label>
                  <Button type="button" variant="outline" size="sm" onClick={addVariant}>
                    <Plus className="w-3 h-3 mr-1" /> Add Variant
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">Add different variants with their own images, descriptions, prices and stock.</p>
                
                {productForm.variants.map((variant, idx) => (
                  <div key={idx} className="p-4 border rounded-lg bg-muted/30 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-sm">Variant {idx + 1}</span>
                      {productForm.variants.length > 1 && (
                        <Button 
                          type="button" 
                          variant="ghost" 
                          size="sm"
                          className="h-8 text-destructive hover:text-destructive"
                          onClick={() => removeVariant(idx)}
                        >
                          <Trash2 className="w-4 h-4 mr-1" /> Remove
                        </Button>
                      )}
                    </div>
                    
                    <div className="grid sm:grid-cols-3 gap-3">
                      <div className="space-y-1">
                        <Label className="text-xs">Variant Name *</Label>
                        <Input
                          placeholder="e.g., LSD, MSD, HDD"
                          value={variant.name}
                          onChange={(e) => updateVariant(idx, 'name', e.target.value)}
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Price (₹) *</Label>
                        <Input
                          type="number"
                          placeholder="0"
                          value={variant.price}
                          onChange={(e) => updateVariant(idx, 'price', Number(e.target.value))}
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Stock</Label>
                        <Input
                          type="number"
                          placeholder="100"
                          value={variant.stock || ''}
                          onChange={(e) => updateVariant(idx, 'stock', Number(e.target.value))}
                        />
                      </div>
                    </div>
                    
                    <div className="space-y-1">
                      <Label className="text-xs">Variant Description</Label>
                      <Input
                        placeholder="Describe this variant (e.g., Light Standard Duty - Ideal for basic applications)"
                        value={variant.description || ''}
                        onChange={(e) => updateVariant(idx, 'description', e.target.value)}
                      />
                    </div>
                    
                    <div className="space-y-1">
                      <Label className="text-xs">Variant Image URL</Label>
                      <div className="flex gap-2">
                        <Input
                          placeholder="https://example.com/variant-image.jpg"
                          value={variant.image || ''}
                          onChange={(e) => updateVariant(idx, 'image', e.target.value)}
                          className="flex-1"
                        />
                        {variant.image && (
                          <div className="w-10 h-10 rounded border overflow-hidden flex-shrink-0">
                            <img src={variant.image} alt={variant.name} className="w-full h-full object-cover" />
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowProductModal(false)}>Cancel</Button>
              <Button onClick={saveProduct}>{editingProduct ? 'Update' : 'Create'}</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Order Detail Modal */}
        <Dialog open={showOrderDetailModal} onOpenChange={setShowOrderDetailModal}>
          <DialogContent className="sm:max-w-3xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <ShoppingBag className="w-5 h-5" />
                Order Details
              </DialogTitle>
              <DialogDescription>
                {selectedOrderDetail?.orderNumber}
              </DialogDescription>
            </DialogHeader>
            
            {selectedOrderDetail && (
              <div className="space-y-6">
                {/* Order Status Section */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  <div className="text-center p-3 bg-muted rounded-lg">
                    <p className="text-xs text-muted-foreground mb-1">Order Status</p>
                    <Badge className={getStatusColor(selectedOrderDetail.status)}>
                      {selectedOrderDetail.status}
                    </Badge>
                  </div>
                  <div className="text-center p-3 bg-muted rounded-lg">
                    <p className="text-xs text-muted-foreground mb-1">Payment</p>
                    <Badge variant="outline">
                      {selectedOrderDetail.paymentStatus || 'Pending'}
                    </Badge>
                  </div>
                  <div className="text-center p-3 bg-muted rounded-lg">
                    <p className="text-xs text-muted-foreground mb-1">Order Date</p>
                    <p className="font-medium text-sm">
                      {new Date(selectedOrderDetail.createdAt).toLocaleDateString('en-IN')}
                    </p>
                  </div>
                  <div className="text-center p-3 bg-muted rounded-lg">
                    <p className="text-xs text-muted-foreground mb-1">Total</p>
                    <p className="font-bold text-lg text-primary">₹{selectedOrderDetail.totalAmount}</p>
                  </div>
                </div>

                {/* Customer Info */}
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="p-4 border rounded-lg">
                    <h4 className="font-semibold mb-2 flex items-center gap-2">
                      <User className="w-4 h-4" /> Customer Information
                    </h4>
                    <div className="text-sm space-y-1">
                      <p><span className="text-muted-foreground">Name:</span> {selectedOrderDetail.customerDetails?.name || 'N/A'}</p>
                      <p><span className="text-muted-foreground">Phone:</span> {selectedOrderDetail.customerDetails?.phone || 'N/A'}</p>
                      <p><span className="text-muted-foreground">Store:</span> {selectedOrderDetail.customerDetails?.storeName || 'N/A'}</p>
                    </div>
                  </div>
                  <div className="p-4 border rounded-lg">
                    <h4 className="font-semibold mb-2 flex items-center gap-2">
                      <Truck className="w-4 h-4" /> Delivery Details
                    </h4>
                    <div className="text-sm space-y-1">
                      <p><span className="text-muted-foreground">Address:</span> {selectedOrderDetail.customerDetails?.address || 'N/A'}</p>
                      <p><span className="text-muted-foreground">Transport:</span> <span className="capitalize">{selectedOrderDetail.transportMode || 'Standard'}</span></p>
                    </div>
                  </div>
                </div>

                {/* Items Section */}
                <div>
                  <h4 className="font-semibold mb-3 flex items-center gap-2">
                    <Package className="w-4 h-4" /> Order Items ({selectedOrderDetail.items?.length || 0})
                  </h4>
                  <div className="border rounded-lg overflow-hidden">
                    <table className="w-full">
                      <thead className="bg-muted">
                        <tr>
                          <th className="text-left py-2 px-3 text-sm">Product</th>
                          <th className="text-left py-2 px-3 text-sm">Variant</th>
                          <th className="text-center py-2 px-3 text-sm">Qty</th>
                          <th className="text-right py-2 px-3 text-sm">Price</th>
                          <th className="text-right py-2 px-3 text-sm">Total</th>
                        </tr>
                      </thead>
                      <tbody>
                        {selectedOrderDetail.items?.map((item, idx) => (
                          <tr key={idx} className="border-t">
                            <td className="py-3 px-3">
                              <div className="flex items-center gap-3">
                                <img 
                                  src={item.image || 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400&h=300&fit=crop'} 
                                  alt={item.productName}
                                  className="w-12 h-12 rounded object-cover"
                                />
                                <span className="font-medium">{item.productName}</span>
                              </div>
                            </td>
                            <td className="py-3 px-3">
                              <Badge variant="outline">{item.variantName}</Badge>
                            </td>
                            <td className="py-3 px-3 text-center">{item.quantity}</td>
                            <td className="py-3 px-3 text-right">₹{item.price}</td>
                            <td className="py-3 px-3 text-right font-medium">₹{item.price * item.quantity}</td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot className="bg-muted/50">
                        <tr className="border-t">
                          <td colSpan="4" className="py-3 px-3 text-right font-semibold">Order Total:</td>
                          <td className="py-3 px-3 text-right font-bold text-lg">₹{selectedOrderDetail.totalAmount}</td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                </div>
              </div>
            )}
            
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowOrderDetailModal(false)}>
                Close
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}

// ============ MAIN APP ============
function MainApp() {
  const { user, login, logout, isLoading } = useApp();
  const [page, setPage] = useState('categories');
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [selectedSubcategory, setSelectedSubcategory] = useState(null);
  const [lastOrder, setLastOrder] = useState(null);
  const [showOnboarding, setShowOnboarding] = useState(false);

  useEffect(() => {
    // Seed data on first load
    api.post('/seed', {}).catch(() => {});
  }, []);

  const handleLogin = (userData, token, isNew) => {
    login(userData, token);
    if (isNew) {
      setShowOnboarding(true);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!user) {
    return <LoginPage onLogin={handleLogin} />;
  }

  // Admin Panel
  if (user.role === 'admin') {
    return <AdminPanel onLogout={logout} />;
  }

  // Customer Flow
  const navigate = (newPage) => {
    setPage(newPage);
    if (newPage === 'categories') {
      setSelectedCategory(null);
      setSelectedSubcategory(null);
    }
  };

  const renderPage = () => {
    switch (page) {
      case 'categories':
        return (
          <CategoryPage 
            onSelectCategory={(cat) => {
              setSelectedCategory(cat);
              setPage('subcategories');
            }} 
          />
        );
      
      case 'subcategories':
        return (
          <SubcategoryPage 
            category={selectedCategory}
            onSelectSubcategory={(sub) => {
              setSelectedSubcategory(sub);
              setPage('products');
            }}
            onBack={() => navigate('categories')}
          />
        );
      
      case 'products':
        return (
          <ProductPage 
            subcategory={selectedSubcategory}
            category={selectedCategory}
            onBack={() => setPage('subcategories')}
          />
        );
      
      case 'cart':
        return (
          <CartPage 
            onCheckout={() => setPage('checkout')}
            onBack={() => navigate('categories')}
          />
        );
      
      case 'checkout':
        return (
          <CheckoutPage 
            onSuccess={(order) => {
              setLastOrder(order);
              setPage('success');
            }}
            onBack={() => setPage('cart')}
          />
        );
      
      case 'success':
        return (
          <OrderSuccessPage 
            order={lastOrder}
            onContinue={() => navigate('categories')}
          />
        );
      
      case 'orders':
        return (
          <OrdersPage onBack={() => navigate('categories')} />
        );
      
      default:
        return <CategoryPage onSelectCategory={setSelectedCategory} />;
    }
  };

  return (
    <div className="min-h-screen bg-muted/30">
      <Header onNavigate={navigate} currentPage={page} />
      {renderPage()}
      <OnboardingDialog open={showOnboarding} onComplete={() => setShowOnboarding(false)} />
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <MainApp />
    </AppProvider>
  );
}
