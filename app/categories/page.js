'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { toast } from 'sonner';
import {
  ShoppingCart, Package, User, MapPin, ChevronLeft, Plus, Minus,
  Trash2, LogOut, Settings, ShoppingBag, Grid, Menu, X,
  CheckCircle, Eye, LayoutGrid, List, ChevronRight
} from 'lucide-react';
import { useApp, api } from '@/app/providers';
import { calculateOrderPricing } from '@/lib/pricing-config';

// ============ ONBOARDING DIALOG ============
function OnboardingDialog({ open, onComplete }) {
  const { user, login } = useApp();
  const [form, setForm] = useState({ name: '', storeName: '', address: '' });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!form.name.trim()) {
      toast.error('Name is required');
      return;
    }
    setLoading(true);
    try {
      const result = await api.post('/auth/update-profile', { userId: user.id, ...form });
      if (result.success) {
        login({ ...user, ...form }, localStorage.getItem('b2b_token'));
        toast.success('Profile updated!');
        onComplete();
      }
    } catch {
      toast.error('Failed to update profile');
    }
    setLoading(false);
  };

  return (
    <Dialog open={open}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Complete Your Profile</DialogTitle>
          <DialogDescription>Please provide your business details to continue</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="name">Your Name <span className="text-destructive">*</span></Label>
            <Input id="name" placeholder="Enter your name" value={form.name}
              onChange={(e) => setForm(prev => ({ ...prev, name: e.target.value }))} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="storeName">Store Name</Label>
            <Input id="storeName" placeholder="Enter your store name" value={form.storeName}
              onChange={(e) => setForm(prev => ({ ...prev, storeName: e.target.value }))} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="address">Address</Label>
            <Input id="address" placeholder="Enter your business address" value={form.address}
              onChange={(e) => setForm(prev => ({ ...prev, address: e.target.value }))} />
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

// ============ HEADER ============
function Header({ onNavigate, currentPage, onSwitchToAdmin }) {
  const { user, logout, cartCount } = useApp();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    router.replace('/login');
  };

  return (
    <header className="sticky top-0 z-50 bg-white border-b shadow-sm">
      <div className="container mx-auto px-4 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button className="lg:hidden p-2 hover:bg-muted rounded-md" onClick={() => setMenuOpen(!menuOpen)}>
              {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <div className="flex items-center gap-2 cursor-pointer" onClick={() => onNavigate('categories')}>
              <img src="/logo.png" alt="SDLM Logo" className="w-10 h-10 rounded-lg object-contain" />
              <div className="hidden sm:block">
                <h1 className="font-bold text-lg">SDLM</h1>
                <p className="text-xs text-muted-foreground">Sri Dhanalaxmi Marketing</p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {user?.isAdmin && onSwitchToAdmin && (
              <Button variant="outline" size="sm" onClick={onSwitchToAdmin}
                className="hidden sm:flex text-purple-600 border-purple-300 hover:bg-purple-50">
                <Settings className="w-4 h-4 mr-2" /> Admin Panel
              </Button>
            )}
            <Button variant="ghost" size="sm" onClick={() => onNavigate('orders')} className="hidden sm:flex">
              <ShoppingBag className="w-4 h-4 mr-2" /> My Orders
            </Button>
            <Button variant="ghost" size="icon" className="relative" onClick={() => onNavigate('cart')}>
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
              <Button variant="ghost" size="icon" onClick={handleLogout}>
                <LogOut className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>

        {menuOpen && (
          <nav className="lg:hidden mt-4 pb-2 border-t pt-4">
            <div className="flex flex-col gap-2">
              <Button variant={currentPage === 'categories' ? 'secondary' : 'ghost'} className="justify-start"
                onClick={() => { onNavigate('categories'); setMenuOpen(false); }}>
                <Grid className="w-4 h-4 mr-2" /> Categories
              </Button>
              <Button variant={currentPage === 'orders' ? 'secondary' : 'ghost'} className="justify-start"
                onClick={() => { onNavigate('orders'); setMenuOpen(false); }}>
                <ShoppingBag className="w-4 h-4 mr-2" /> My Orders
              </Button>
              {user?.isAdmin && onSwitchToAdmin && (
                <Button variant="ghost" className="justify-start text-purple-600 hover:bg-purple-50"
                  onClick={() => { onSwitchToAdmin(); setMenuOpen(false); }}>
                  <Settings className="w-4 h-4 mr-2" /> Admin Panel
                </Button>
              )}
              <Separator />
              <div className="flex items-center justify-between px-4 py-2">
                <div>
                  <p className="text-sm font-medium">{user?.name || user?.phone}</p>
                  <p className="text-xs text-muted-foreground">{user?.storeName || 'Customer'}</p>
                </div>
                <Button variant="ghost" size="sm" onClick={handleLogout}>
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
  const [banner, setBanner] = useState(null);
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [viewMode, setViewMode] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('categoryViewMode') || 'grid';
    }
    return 'grid';
  });

  const toggleView = (mode) => {
    setViewMode(mode);
    localStorage.setItem('categoryViewMode', mode);
  };

  useEffect(() => {
    let cancelled = false;
    api.get('/categories').then(data => {
      if (!cancelled) setCategories(Array.isArray(data) ? data : []);
    }).catch(() => {
      toast.error('Failed to load categories');
    }).finally(() => {
      if (!cancelled) setLoading(false);
    });
    api.get('/configurations/promotionBanner').then(cfg => {
      if (!cancelled && !cfg.error && cfg.enabled) setBanner(cfg);
    });
    return () => { cancelled = true; };
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  return (
    <div className="container mx-auto px-3 sm:px-4 py-4 sm:py-6">
      {/* Header row */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold">Shop by Category</h2>
          <p className="text-xs sm:text-sm text-muted-foreground">Browse our wide range of products</p>
        </div>
        {/* View toggle — like Google Drive */}
        <div className="flex items-center gap-1 bg-muted rounded-lg p-1">
          <button
            onClick={() => toggleView('grid')}
            className={`p-1.5 rounded-md transition-colors ${viewMode === 'grid' ? 'bg-white shadow-sm text-primary' : 'text-muted-foreground hover:text-foreground'}`}
            aria-label="Grid view"
          >
            <LayoutGrid className="w-4 h-4" />
          </button>
          <button
            onClick={() => toggleView('list')}
            className={`p-1.5 rounded-md transition-colors ${viewMode === 'list' ? 'bg-white shadow-sm text-primary' : 'text-muted-foreground hover:text-foreground'}`}
            aria-label="List view"
          >
            <List className="w-4 h-4" />
          </button>
        </div>
      </div>

      {banner && !bannerDismissed && (
        <div className="relative w-full rounded-xl overflow-hidden shadow-md mb-4 bg-white border">
          <button
            onClick={() => setBannerDismissed(true)}
            className="absolute top-2 right-2 z-10 bg-black/40 hover:bg-black/60 text-white rounded-full p-1"
            aria-label="Dismiss banner"
          >
            <X size={16} />
          </button>
          <div className="flex flex-col sm:flex-row">
            {banner.imageUrl ? (
              <div className="sm:w-2/5 h-32 sm:h-auto flex-shrink-0">
                <img src={banner.imageUrl} alt="Promotion" className="w-full h-full object-cover" />
              </div>
            ) : null}
            <div className={`flex-1 p-3 sm:p-5 flex flex-col justify-center ${!banner.imageUrl ? 'bg-gradient-to-r from-primary/10 to-primary/5 text-center items-center' : ''}`}>
              {banner.heading && (
                <h3 className="text-base sm:text-lg font-bold text-gray-900 mb-1">{banner.heading}</h3>
              )}
              {banner.subMessage && (
                <p className="text-xs sm:text-sm text-gray-600">{banner.subMessage}</p>
              )}
            </div>
          </div>
        </div>
      )}

      {categories.length === 0 ? (
        <Card className="p-8 text-center">
          <p className="text-muted-foreground">No categories available</p>
          <Button className="mt-4" onClick={() => api.post('/seed', {})}>Seed Demo Data</Button>
        </Card>
      ) : viewMode === 'grid' ? (
        /* ── GRID VIEW ── */
        <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-2 sm:gap-3">
          {categories.map(category => (
            <div
              key={category.id}
              className="cursor-pointer group"
              onClick={() => onSelectCategory(category)}
            >
              <div className="aspect-square rounded-xl overflow-hidden bg-muted shadow-sm group-hover:shadow-md transition-shadow mb-1.5">
                <img
                  src={category.image || 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=300'}
                  alt={category.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                />
              </div>
              <p className="text-xs sm:text-sm font-medium text-center leading-tight line-clamp-2 px-0.5">
                {category.name}
              </p>
            </div>
          ))}
        </div>
      ) : (
        /* ── LIST VIEW ── */
        <div className="space-y-2">
          {categories.map(category => (
            <div
              key={category.id}
              className="flex items-center gap-3 p-2.5 sm:p-3 bg-white rounded-xl border cursor-pointer hover:border-primary/40 hover:shadow-sm transition-all active:bg-muted/50"
              onClick={() => onSelectCategory(category)}
            >
              <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-lg overflow-hidden flex-shrink-0 bg-muted">
                <img
                  src={category.image || 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=150'}
                  alt={category.name}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold text-sm sm:text-base">{category.name}</h3>
                {category.description && (
                  <p className="text-xs text-muted-foreground truncate">{category.description}</p>
                )}
              </div>
              <ChevronRight className="w-4 h-4 text-muted-foreground flex-shrink-0" />
            </div>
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
  const [viewMode, setViewMode] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('subcategoryViewMode') || 'grid';
    }
    return 'grid';
  });

  const toggleView = (mode) => {
    setViewMode(mode);
    localStorage.setItem('subcategoryViewMode', mode);
  };

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    api.get(`/subcategories?categoryId=${category.id}`).then(data => {
      if (!cancelled) setSubcategories(Array.isArray(data) ? data : []);
    }).catch(() => {
      toast.error('Failed to load subcategories');
    }).finally(() => {
      if (!cancelled) setLoading(false);
    });
    return () => { cancelled = true; };
  }, [category.id]);

  return (
    <div className="container mx-auto px-3 sm:px-4 py-4 sm:py-6">
      {/* Header row */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={onBack} className="-ml-2">
            <ChevronLeft className="w-4 h-4 mr-1" /> Back
          </Button>
        </div>
        {/* View toggle */}
        <div className="flex items-center gap-1 bg-muted rounded-lg p-1">
          <button
            onClick={() => toggleView('grid')}
            className={`p-1.5 rounded-md transition-colors ${viewMode === 'grid' ? 'bg-white shadow-sm text-primary' : 'text-muted-foreground hover:text-foreground'}`}
            aria-label="Grid view"
          >
            <LayoutGrid className="w-4 h-4" />
          </button>
          <button
            onClick={() => toggleView('list')}
            className={`p-1.5 rounded-md transition-colors ${viewMode === 'list' ? 'bg-white shadow-sm text-primary' : 'text-muted-foreground hover:text-foreground'}`}
            aria-label="List view"
          >
            <List className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="mb-4">
        <h2 className="text-xl sm:text-2xl font-bold">{category.name}</h2>
        <p className="text-xs sm:text-sm text-muted-foreground">Select a subcategory</p>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
        </div>
      ) : subcategories.length === 0 ? (
        <Card className="p-8 text-center">
          <p className="text-muted-foreground">No subcategories available</p>
        </Card>
      ) : viewMode === 'grid' ? (
        /* ── GRID VIEW ── */
        <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-2 sm:gap-3">
          {subcategories.map(sub => (
            <div
              key={sub.id}
              className="cursor-pointer group"
              onClick={() => onSelectSubcategory(sub)}
            >
              <div className="aspect-square rounded-xl overflow-hidden bg-muted shadow-sm group-hover:shadow-md transition-shadow mb-1.5">
                {sub.image ? (
                  <img
                    src={sub.image}
                    alt={sub.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-primary/10">
                    <Package className="w-8 h-8 text-primary/50" />
                  </div>
                )}
              </div>
              <p className="text-xs sm:text-sm font-medium text-center leading-tight line-clamp-2 px-0.5">
                {sub.name}
              </p>
            </div>
          ))}
        </div>
      ) : (
        /* ── LIST VIEW ── */
        <div className="space-y-2">
          {subcategories.map(sub => (
            <div
              key={sub.id}
              className="flex items-center gap-3 p-2.5 sm:p-3 bg-white rounded-xl border cursor-pointer hover:border-primary/40 hover:shadow-sm transition-all active:bg-muted/50"
              onClick={() => onSelectSubcategory(sub)}
            >
              <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-lg overflow-hidden flex-shrink-0 bg-muted">
                {sub.image ? (
                  <img src={sub.image} alt={sub.name} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-primary/10">
                    <Package className="w-6 h-6 text-primary/50" />
                  </div>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold text-sm sm:text-base">{sub.name}</h3>
                {sub.description && (
                  <p className="text-xs text-muted-foreground truncate">{sub.description}</p>
                )}
              </div>
              <ChevronRight className="w-4 h-4 text-muted-foreground flex-shrink-0" />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ============ PRODUCT VARIANT SELECTOR (Amazon-style) ============
// Handles both new multi-dimensional (attributes+combination) and legacy (variant.name) products
function ProductVariantSelector({ product, selectedAttributes, onSelectAttribute }) {
  const attributes = product.attributes || [];

  // For each attribute value, determine if it's reachable given current partial selection
  function getAvailableValues(attrName) {
    return (attributes.find(a => a.name === attrName)?.values || []).filter(value => {
      const testSelection = { ...selectedAttributes, [attrName]: value };
      return (product.variants || []).some(v =>
        v.isActive !== false &&
        Object.entries(testSelection).every(([k, val]) => !val || v.combination?.[k] === val)
      );
    });
  }

  if (!attributes.length) return null;

  return (
    <div className="space-y-4">
      {attributes.map(attr => {
        const availableValues = getAvailableValues(attr.name);
        return (
          <div key={attr.name}>
            <p className="text-sm font-semibold mb-2 text-foreground">
              {attr.name}
              {selectedAttributes[attr.name] && (
                <span className="font-normal text-primary ml-2">: {selectedAttributes[attr.name]}</span>
              )}
            </p>
            <div className="flex flex-wrap gap-2">
              {attr.values.map(value => {
                const available = availableValues.includes(value);
                const selected = selectedAttributes[attr.name] === value;
                return (
                  <button
                    key={value}
                    disabled={!available}
                    onClick={() => available && onSelectAttribute(attr.name, value)}
                    className={`px-3 py-1.5 rounded-lg border text-sm font-medium transition-all min-h-[36px] ${
                      selected
                        ? 'border-primary bg-primary text-primary-foreground shadow-sm'
                        : available
                          ? 'border-border bg-white hover:border-primary/60 hover:bg-primary/5'
                          : 'border-border/50 bg-muted/30 text-muted-foreground opacity-40 cursor-not-allowed line-through'
                    }`}
                  >
                    {value}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ============ PRODUCT PAGE ============
function ProductPage({ subcategory, category, onBack }) {
  const { addToCart } = useApp();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedProduct, setSelectedProduct] = useState(null);
  // For new schema: map of attrName → selected value
  const [selectedAttributes, setSelectedAttributes] = useState({});
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    api.get(`/products?subcategoryId=${subcategory.id}`).then(data => {
      if (!cancelled) setProducts(Array.isArray(data) ? data : []);
    }).catch(() => {
      toast.error('Failed to load products');
    }).finally(() => {
      if (!cancelled) setLoading(false);
    });
    return () => { cancelled = true; };
  }, [subcategory.id]);

  // Open product modal, reset selections
  const openProduct = (product) => {
    setSelectedProduct(product);
    setSelectedAttributes({});
    setQuantity(1);
  };

  const handleSelectAttribute = (attrName, value) => {
    setSelectedAttributes(prev => {
      const next = { ...prev, [attrName]: value };
      // When an attribute changes, clear "downstream" attributes that may become invalid
      // (Only matters for dependent attributes — simple reset of later attrs)
      return next;
    });
  };

  // Resolve the selected variant from current attribute selections
  const getSelectedVariant = () => {
    if (!selectedProduct) return null;
    const attrs = selectedProduct.attributes || [];
    if (!attrs.length) return null;
    const allSelected = attrs.every(a => selectedAttributes[a.name]);
    if (!allSelected) return null;
    return (selectedProduct.variants || []).find(v =>
      v.isActive !== false &&
      attrs.every(a => v.combination?.[a.name] === selectedAttributes[a.name])
    ) || null;
  };

  const selectedVariant = getSelectedVariant();

  // Displayed image: selected variant's image → product fallback
  const displayImage = selectedVariant?.image || selectedProduct?.image ||
    'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400&h=300&fit=crop';

  const handleAddToCart = () => {
    if (!selectedVariant) { toast.error('Please select all options'); return; }
    addToCart(selectedProduct, selectedVariant, quantity);
    setSelectedProduct(null);
    setSelectedAttributes({});
    setQuantity(1);
  };

  // Min price across active variants
  const getMinPrice = (product) => {
    const active = (product.variants || []).filter(v => v.isActive !== false);
    if (!active.length) return 0;
    return Math.min(...active.map(v => v.price));
  };

  return (
    <div className="container mx-auto px-3 sm:px-4 py-4 sm:py-6">
      <Button variant="ghost" onClick={onBack} className="mb-4 -ml-2">
        <ChevronLeft className="w-4 h-4 mr-1" /> Back to {category.name}
      </Button>
      <div className="mb-4">
        <h2 className="text-xl sm:text-2xl font-bold">{subcategory.name}</h2>
        <p className="text-sm text-muted-foreground">Browse products</p>
      </div>
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
        </div>
      ) : products.length === 0 ? (
        <Card className="p-8 text-center"><p className="text-muted-foreground">No products available</p></Card>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
          {products.map(product => (
            <Card key={product.id} className="overflow-hidden cursor-pointer hover:shadow-md transition-shadow"
              onClick={() => openProduct(product)}>
              <div className="aspect-square bg-muted">
                <img
                  src={product.image || 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400&h=300&fit=crop'}
                  alt={product.name}
                  className="w-full h-full object-cover"
                />
              </div>
              <CardContent className="p-2 sm:p-3">
                <h3 className="font-medium text-xs sm:text-sm mb-1 line-clamp-2 leading-tight">{product.name}</h3>
                <div className="flex items-center justify-between gap-1">
                  <div>
                    <p className="text-[10px] text-muted-foreground">From</p>
                    <p className="font-bold text-sm sm:text-base text-primary">₹{getMinPrice(product)}</p>
                  </div>
                  <Button size="sm" className="h-7 text-xs px-2 sm:px-3">Add</Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Product Detail Modal with Amazon-style variant selector */}
      <Dialog open={!!selectedProduct} onOpenChange={() => setSelectedProduct(null)}>
        <DialogContent className="sm:max-w-lg max-h-[92vh] overflow-y-auto p-0">
          {selectedProduct && (
            <>
              {/* Product image */}
              <div className="relative aspect-square sm:aspect-video bg-muted overflow-hidden rounded-t-lg">
                <img
                  src={displayImage}
                  alt={selectedProduct.name}
                  className="w-full h-full object-contain p-2"
                />
                {selectedVariant?.image && selectedVariant.image !== selectedProduct.image && (
                  <div className="absolute top-2 right-2">
                    <Badge variant="secondary" className="text-xs">Variant image</Badge>
                  </div>
                )}
              </div>

              <div className="p-4 sm:p-5 space-y-4">
                <div>
                  <h2 className="text-lg font-bold leading-tight">{selectedProduct.name}</h2>
                  {selectedProduct.description && (
                    <p className="text-sm text-muted-foreground mt-1">{selectedProduct.description}</p>
                  )}
                </div>

                {/* Price display — updates as variant is selected */}
                <div className="flex items-baseline gap-2">
                  {selectedVariant ? (
                    <span className="text-2xl font-bold text-primary">₹{selectedVariant.price}</span>
                  ) : (
                    <>
                      <span className="text-sm text-muted-foreground">From</span>
                      <span className="text-2xl font-bold text-primary">₹{getMinPrice(selectedProduct)}</span>
                    </>
                  )}
                  {selectedVariant && (
                    <span className="text-sm text-muted-foreground">per unit</span>
                  )}
                </div>

                {/* Amazon-style attribute selectors */}
                <ProductVariantSelector
                  product={selectedProduct}
                  selectedAttributes={selectedAttributes}
                  onSelectAttribute={handleSelectAttribute}
                />

                {/* Show selection status */}
                {(selectedProduct.attributes || []).length > 0 && !selectedVariant && (
                  <p className="text-xs text-amber-600 bg-amber-50 border border-amber-200 rounded px-3 py-2">
                    Select all options above to add to cart
                  </p>
                )}

                {/* Selected variant info */}
                {selectedVariant && (
                  <div className="p-3 bg-green-50 border border-green-200 rounded-lg text-sm">
                    <p className="font-medium text-green-800">
                      Selected: {Object.values(selectedVariant.combination || {}).join(' / ') || 'Default'}
                    </p>
                    {selectedVariant.sku && (
                      <p className="text-xs text-green-600 mt-0.5">SKU: {selectedVariant.sku}</p>
                    )}
                  </div>
                )}

                {/* Quantity selector */}
                {selectedVariant && (
                  <div>
                    <Label className="text-sm font-semibold mb-2 block">Quantity</Label>
                    <div className="flex items-center gap-3">
                      <Button variant="outline" size="icon" className="h-9 w-9"
                        onClick={() => setQuantity(Math.max(1, quantity - 1))}>
                        <Minus className="w-4 h-4" />
                      </Button>
                      <span className="text-xl font-bold w-10 text-center">{quantity}</span>
                      <Button variant="outline" size="icon" className="h-9 w-9"
                        onClick={() => setQuantity(quantity + 1)}>
                        <Plus className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                )}

                {/* Order summary */}
                {selectedVariant && (
                  <div className="p-3 bg-primary/5 rounded-lg border border-primary/20">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Price per unit</span>
                      <span>₹{selectedVariant.price}</span>
                    </div>
                    <div className="flex justify-between text-sm mt-1">
                      <span className="text-muted-foreground">Quantity</span>
                      <span>× {quantity}</span>
                    </div>
                    <Separator className="my-2" />
                    <div className="flex justify-between font-bold">
                      <span>Total</span>
                      <span className="text-primary text-lg">₹{selectedVariant.price * quantity}</span>
                    </div>
                  </div>
                )}

                {/* Actions */}
                <div className="flex gap-2 pt-1">
                  <Button variant="outline" className="flex-1" onClick={() => setSelectedProduct(null)}>Cancel</Button>
                  <Button className="flex-1" onClick={handleAddToCart} disabled={!selectedVariant}>
                    <ShoppingCart className="w-4 h-4 mr-2" />
                    Add to Cart
                  </Button>
                </div>
              </div>
            </>
          )}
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
          {cart.map((item) => (
            <Card key={`${item.productId}-${item.variantId}`} className="p-4">
              <div className="flex gap-3">
                <div className="w-16 h-16 sm:w-20 sm:h-20 bg-muted rounded-lg overflow-hidden flex-shrink-0">
                  <img src={item.image || 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400&h=300&fit=crop'}
                    alt={item.productName} className="w-full h-full object-cover" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="font-semibold text-sm sm:text-base truncate">{item.productName}</h3>
                      <p className="text-xs sm:text-sm text-muted-foreground">{item.combinationLabel || item.variantName}</p>
                      {item.sku && <p className="text-[10px] text-muted-foreground font-mono">SKU: {item.sku}</p>}
                      <p className="font-medium text-primary text-sm">₹{item.price}</p>
                    </div>
                    <Button variant="ghost" size="icon" className="h-8 w-8 flex-shrink-0"
                      onClick={() => removeFromCart(item.productId, item.variantId)}>
                      <Trash2 className="w-4 h-4 text-destructive" />
                    </Button>
                  </div>
                  <div className="flex items-center justify-between mt-2">
                    <div className="flex items-center gap-2">
                      <Button variant="outline" size="icon" className="h-8 w-8"
                        onClick={() => updateCartQuantity(item.productId, item.variantId, item.quantity - 1)}>
                        <Minus className="w-3 h-3" />
                      </Button>
                      <span className="w-8 text-center font-medium">{item.quantity}</span>
                      <Button variant="outline" size="icon" className="h-8 w-8"
                        onClick={() => updateCartQuantity(item.productId, item.variantId, item.quantity + 1)}>
                        <Plus className="w-3 h-3" />
                      </Button>
                    </div>
                    <p className="font-bold">₹{item.price * item.quantity}</p>
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
        <div>
          <Card className="p-6 sticky top-24">
            <h3 className="font-semibold text-lg mb-4">Order Summary</h3>
            <div className="space-y-3">
              <div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span>₹{cartTotal}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Shipping</span><span className="text-green-600">Free</span></div>
              <Separator />
              <div className="flex justify-between text-lg font-bold"><span>Total</span><span>₹{cartTotal}</span></div>
            </div>
            <Button className="w-full mt-6" size="lg" onClick={onCheckout}>Proceed to Checkout</Button>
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
  const [storeConfig, setStoreConfig] = useState(null);
  const [pricing, setPricing] = useState(null);
  const [form, setForm] = useState({
    name: user?.name || '', storeName: user?.storeName || '',
    phone: user?.phone || '', address: user?.address || '',
    transportMode: 'standard',
    shippingZone: 'Regional'
  });

  // Load store config and calculate pricing
  useEffect(() => {
    const loadConfig = async () => {
      const config = await api.get('/configurations/store-config');
      if (!config.error) {
        setStoreConfig(config);
        calculatePricing(config, form.shippingZone);
      }
    };
    if (cart.length > 0) loadConfig();
  }, [cart.length]);

  // Recalculate pricing when shipping zone changes
  useEffect(() => {
    if (storeConfig) {
      calculatePricing(storeConfig, form.shippingZone);
    }
  }, [form.shippingZone, storeConfig]);

  const calculatePricing = (config, zone) => {
    if (!config || cart.length === 0) return;
    const pricingData = calculateOrderPricing(cart, config, { shippingZone: zone });
    setPricing(pricingData);
  };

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
        name: form.name,
        phone: form.phone,
        address: form.address,
        storeName: form.storeName,
        totalAmount: pricing?.total || cartTotal,
        transportMode: form.transportMode,
        shippingZone: form.shippingZone,
      });
      if (order.id) {
        clearCart();
        toast.success('Order placed successfully!');
        onSuccess(order);
      } else {
        toast.error('Failed to place order');
      }
    } catch {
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
                  <Input id="name" placeholder="Your name" value={form.name}
                    onChange={(e) => setForm(prev => ({ ...prev, name: e.target.value }))} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone">Phone *</Label>
                  <Input id="phone" placeholder="Phone number" value={form.phone}
                    onChange={(e) => setForm(prev => ({ ...prev, phone: e.target.value }))} />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="storeName">Store Name</Label>
                <Input id="storeName" placeholder="Your store name" value={form.storeName}
                  onChange={(e) => setForm(prev => ({ ...prev, storeName: e.target.value }))} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="address">Delivery Address *</Label>
                <Input id="address" placeholder="Full delivery address" value={form.address}
                  onChange={(e) => setForm(prev => ({ ...prev, address: e.target.value }))} />
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Transport Mode</Label>
                  <Select value={form.transportMode} onValueChange={(v) => setForm(prev => ({ ...prev, transportMode: v }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="standard">Standard Delivery</SelectItem>
                      <SelectItem value="express">Express Delivery</SelectItem>
                      <SelectItem value="pickup">Self Pickup</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                {storeConfig?.shipping?.enabled && storeConfig.shipping.zones.length > 0 && (
                  <div className="space-y-2">
                    <Label>Shipping Zone</Label>
                    <Select value={form.shippingZone} onValueChange={(v) => setForm(prev => ({ ...prev, shippingZone: v }))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {storeConfig.shipping.zones.map((zone) => (
                          <SelectItem key={zone.name} value={zone.name}>
                            {zone.name} (₹{zone.fee}) - {zone.minDays}-{zone.maxDays} days
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </div>
            </div>
          </Card>
        </div>
        <div>
          <Card className="p-4 md:p-6 sticky top-24">
            <h3 className="font-semibold text-base md:text-lg mb-4">Order Summary</h3>

            {/* Loading State */}
            {!pricing ? (
              <div className="flex items-center justify-center py-8">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary" />
              </div>
            ) : (
              <>
                {/* Items List */}
                <div className="max-h-48 overflow-y-auto space-y-2 mb-4">
                  {pricing.itemDetails.map((item, idx) => (
                    <div key={idx} className="flex justify-between text-sm">
                      <span className="flex-1 text-muted-foreground">
                        {item.name} ({item.variant}) × {item.quantity}
                      </span>
                      <span className="font-medium">₹{item.total}</span>
                    </div>
                  ))}
                </div>

                <Separator className="my-4" />

                {/* Pricing Breakdown */}
                <div className="space-y-2 text-sm">
                  {/* Subtotal */}
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Subtotal ({pricing.items} items)</span>
                    <span className="font-medium">₹{pricing.subtotal}</span>
                  </div>

                  {/* Product Discount */}
                  {pricing.discount.applied && (
                    <div className="flex justify-between text-green-600">
                      <span>
                        {pricing.discount.label}
                        {pricing.discount.type === 'percentage' ? ` (${pricing.discount.value}%)` : ` (-₹${pricing.discount.value})`}
                      </span>
                      <span>-₹{pricing.discount.amount}</span>
                    </div>
                  )}

                  {/* Discounted Subtotal */}
                  {pricing.discount.applied && (
                    <div className="flex justify-between font-medium">
                      <span>Subtotal after discount</span>
                      <span>₹{pricing.discountedSubtotal}</span>
                    </div>
                  )}

                  {/* Shipping */}
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">
                      Shipping ({pricing.shipping.zone})
                    </span>
                    <span className={pricing.shipping.freeShippingApplied ? 'text-green-600 font-medium' : 'font-medium'}>
                      {pricing.shipping.freeShippingApplied ? (
                        'FREE'
                      ) : pricing.shipping.fee === 0 ? (
                        'FREE'
                      ) : (
                        `₹${pricing.shipping.fee}`
                      )}
                    </span>
                  </div>

                  {/* Shipping Discount */}
                  {pricing.shipping.discount.applied && (
                    <div className="flex justify-between text-green-600 text-xs">
                      <span>{pricing.shipping.discount.label}</span>
                      <span>-₹{pricing.shipping.discount.amount}</span>
                    </div>
                  )}

                  {/* Final Shipping Fee */}
                  {pricing.shipping.discount.applied && (
                    <div className="flex justify-between text-xs">
                      <span className="text-muted-foreground">Final shipping fee</span>
                      <span className="font-medium">₹{pricing.shipping.finalFee}</span>
                    </div>
                  )}

                  {/* Tax */}
                  {pricing.tax.applied && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">{pricing.tax.label}</span>
                      <span className="font-medium">₹{pricing.tax.amount}</span>
                    </div>
                  )}
                </div>

                <Separator className="my-4" />

                {/* Total */}
                <div className="flex justify-between items-center text-lg font-bold">
                  <span>Total</span>
                  <span className="text-xl">₹{pricing.total}</span>
                </div>

                {/* Savings Badge */}
                {pricing.savings.total > 0 && (
                  <div className="mt-3 bg-green-50 rounded-lg p-3 text-center">
                    <p className="text-green-700 font-semibold text-sm">
                      🎉 You Save: ₹{pricing.savings.total}
                    </p>
                    {pricing.savings.productDiscount > 0 && (
                      <p className="text-green-600 text-xs mt-1">
                        Product discount: ₹{pricing.savings.productDiscount}
                      </p>
                    )}
                    {pricing.savings.shippingDiscount > 0 && (
                      <p className="text-green-600 text-xs">
                        Shipping discount: ₹{pricing.savings.shippingDiscount}
                      </p>
                    )}
                  </div>
                )}

                <Button className="w-full mt-6" size="lg" onClick={handlePlaceOrder} disabled={loading}>
                  {loading ? 'Processing...' : 'Place Order'}
                </Button>
              </>
            )}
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
        <Button className="w-full" onClick={onContinue}>Continue Shopping</Button>
      </Card>
    </div>
  );
}

// ============ ORDERS PAGE ============
function OrdersPage({ onBack }) {
  const { user } = useApp();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState(null);

  useEffect(() => {
    let cancelled = false;
    api.get(`/orders?userId=${user?.id}`).then(data => {
      if (!cancelled) setOrders(Array.isArray(data) ? data : []);
    }).catch(() => {
      toast.error('Failed to load orders');
    }).finally(() => {
      if (!cancelled) setLoading(false);
    });
    return () => { cancelled = true; };
  }, [user?.id]);

  const getStatusColor = (status) => {
    const map = { pending: 'bg-yellow-100 text-yellow-800', confirmed: 'bg-purple-100 text-purple-800',
      shipped: 'bg-purple-100 text-purple-800', delivered: 'bg-green-100 text-green-800',
      cancelled: 'bg-red-100 text-red-800' };
    return map[status] || 'bg-gray-100 text-gray-800';
  };

  const getPaymentStatusColor = (status) => {
    const map = { paid: 'bg-green-100 text-green-800', pending: 'bg-yellow-100 text-yellow-800', failed: 'bg-red-100 text-red-800' };
    return map[status] || 'bg-gray-100 text-gray-800';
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
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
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
            <Card key={order.id} className="p-4 cursor-pointer hover:shadow-md transition-shadow"
              onClick={() => setSelectedOrder(order)}>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="font-semibold text-primary hover:underline">{order.orderNumber}</p>
                  <p className="text-sm text-muted-foreground">
                    {new Date(order.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <Badge className={getStatusColor(order.status)}>{order.status}</Badge>
                  <p className="font-bold">₹{order.totalAmount}</p>
                  <Eye className="w-4 h-4 text-muted-foreground" />
                </div>
              </div>
              <Separator className="my-3" />
              <div className="flex items-center gap-4">
                <div className="flex -space-x-2">
                  {order.items?.slice(0, 3).map((item, idx) => (
                    <div key={idx} className="w-8 h-8 rounded-full border-2 border-white overflow-hidden bg-muted">
                      <img src={item.image || 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400&h=300&fit=crop'}
                        alt={item.productName} className="w-full h-full object-cover" />
                    </div>
                  ))}
                  {order.items?.length > 3 && (
                    <div className="w-8 h-8 rounded-full border-2 border-white bg-muted flex items-center justify-center text-xs font-medium">
                      +{order.items.length - 3}
                    </div>
                  )}
                </div>
                <span className="text-sm text-muted-foreground">{order.items?.length || 0} items • Click to view details</span>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={!!selectedOrder} onOpenChange={() => setSelectedOrder(null)}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ShoppingBag className="w-5 h-5" /> Order Details
            </DialogTitle>
            <DialogDescription>{selectedOrder?.orderNumber}</DialogDescription>
          </DialogHeader>
          {selectedOrder && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-3 sm:gap-4">
                {[
                  { label: 'Order Status', content: <Badge className={getStatusColor(selectedOrder.status)}>{selectedOrder.status}</Badge> },
                  { label: 'Payment Status', content: <Badge className={getPaymentStatusColor(selectedOrder.paymentStatus || 'pending')}>{selectedOrder.paymentStatus || 'Pending'}</Badge> },
                  { label: 'Order Date', content: <p className="font-medium text-sm">{new Date(selectedOrder.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</p> },
                  { label: 'Transport', content: <p className="font-medium text-sm capitalize">{selectedOrder.transportMode || 'Standard'}</p> },
                ].map(({ label, content }) => (
                  <div key={label} className="text-center p-3 bg-muted rounded-lg">
                    <p className="text-xs text-muted-foreground mb-1">{label}</p>
                    {content}
                  </div>
                ))}
              </div>
              <div>
                <h4 className="font-semibold mb-3 flex items-center gap-2">
                  <Package className="w-4 h-4" /> Order Items
                </h4>
                <div className="space-y-3">
                  {selectedOrder.items?.map((item, idx) => (
                    <div key={idx} className="flex gap-4 p-3 border rounded-lg">
                      <div className="w-16 h-16 bg-muted rounded-lg overflow-hidden flex-shrink-0">
                        <img src={item.image || 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400&h=300&fit=crop'}
                          alt={item.productName} className="w-full h-full object-cover" />
                      </div>
                      <div className="flex-1">
                        <p className="font-medium">{item.productName}</p>
                        <p className="text-sm text-muted-foreground">{item.combinationLabel || item.variantName}</p>
                        {item.sku && <p className="text-xs font-mono text-muted-foreground">SKU: {item.sku}</p>}
                        <div className="flex items-center justify-between mt-1">
                          <span className="text-sm">₹{item.price} × {item.quantity}</span>
                          <span className="font-semibold">₹{item.price * item.quantity}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-4 p-4 bg-muted/50 rounded-lg space-y-2">
                  <div className="flex justify-between text-sm"><span className="text-muted-foreground">Shipping</span><span className="text-green-600">Free</span></div>
                  <Separator className="my-2" />
                  <div className="flex justify-between text-lg font-bold"><span>Total</span><span>₹{selectedOrder.totalAmount}</span></div>
                </div>
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="p-4 border rounded-lg">
                  <h4 className="font-semibold mb-2 flex items-center gap-2">
                    <User className="w-4 h-4" /> Customer Details
                  </h4>
                  <div className="text-sm space-y-1">
                    <p><span className="text-muted-foreground">Name:</span> {selectedOrder.customerName || 'N/A'}</p>
                    <p><span className="text-muted-foreground">Phone:</span> {selectedOrder.customerPhone || 'N/A'}</p>
                  </div>
                </div>
                <div className="p-4 border rounded-lg">
                  <h4 className="font-semibold mb-2 flex items-center gap-2">
                    <MapPin className="w-4 h-4" /> Delivery Address
                  </h4>
                  <p className="text-sm">{selectedOrder.deliveryAddress || 'N/A'}</p>
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setSelectedOrder(null)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ============ SHOP VIEW (main page component) ============
export default function CategoriesPage() {
  const { user, logout, isLoading } = useApp();
  const router = useRouter();
  const [page, setPage] = useState('categories');
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [selectedSubcategory, setSelectedSubcategory] = useState(null);
  const [lastOrder, setLastOrder] = useState(null);
  const [showOnboarding, setShowOnboarding] = useState(false);

  // Auth guard
  useEffect(() => {
    if (!isLoading && !user) {
      router.replace('/login');
    }
  }, [user, isLoading, router]);

  // Show onboarding for new users (no name set)
  useEffect(() => {
    if (user && !user.name) {
      setShowOnboarding(true);
    }
  }, [user]);

  const navigate = (newPage) => {
    setPage(newPage);
    if (newPage === 'categories') {
      setSelectedCategory(null);
      setSelectedSubcategory(null);
    }
  };

  if (isLoading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  const renderPage = () => {
    switch (page) {
      case 'categories':
        return (
          <CategoryPage onSelectCategory={(cat) => { setSelectedCategory(cat); setPage('subcategories'); }} />
        );
      case 'subcategories':
        return (
          <SubcategoryPage category={selectedCategory}
            onSelectSubcategory={(sub) => { setSelectedSubcategory(sub); setPage('products'); }}
            onBack={() => navigate('categories')} />
        );
      case 'products':
        return (
          <ProductPage subcategory={selectedSubcategory} category={selectedCategory}
            onBack={() => setPage('subcategories')} />
        );
      case 'cart':
        return <CartPage onCheckout={() => setPage('checkout')} onBack={() => navigate('categories')} />;
      case 'checkout':
        return (
          <CheckoutPage onSuccess={(order) => { setLastOrder(order); setPage('success'); }}
            onBack={() => setPage('cart')} />
        );
      case 'success':
        return <OrderSuccessPage order={lastOrder} onContinue={() => navigate('categories')} />;
      case 'orders':
        return <OrdersPage onBack={() => navigate('categories')} />;
      default:
        return <CategoryPage onSelectCategory={(cat) => { setSelectedCategory(cat); setPage('subcategories'); }} />;
    }
  };

  return (
    <div className="min-h-screen bg-muted/30">
      <Header
        onNavigate={navigate}
        currentPage={page}
        onSwitchToAdmin={user?.isAdmin ? () => router.push('/admin') : null}
      />
      {renderPage()}
      <OnboardingDialog open={showOnboarding} onComplete={() => setShowOnboarding(false)} />
    </div>
  );
}
