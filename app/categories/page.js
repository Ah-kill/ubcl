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
  CheckCircle, Eye, LayoutGrid, List, ChevronRight, Download, Share, Pencil, Search
} from 'lucide-react';
import { useApp, api } from '@/app/providers';
import { calculateOrderPricing } from '@/lib/pricing-config';
import InstallPrompt from '@/components/install-prompt';

// ============ SHARED PROFILE FORM VALIDATION ============
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateProfileForm(form) {
  const errs = {};
  if (!form.name.trim()) errs.name = 'Name is required';
  if (!form.email.trim()) errs.email = 'Email is required';
  else if (!EMAIL_RE.test(form.email.trim())) errs.email = 'Enter a valid email address';
  return errs;
}

// ============ ONBOARDING DIALOG ============
function OnboardingDialog({ open, onComplete }) {
  const { user, login } = useApp();
  const [form, setForm] = useState({ name: '', email: '', storeName: '', address: '' });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const setField = (field, value) => {
    setForm(prev => ({ ...prev, [field]: value }));
    setErrors(prev => ({ ...prev, [field]: '' }));
  };

  const handleSubmit = async () => {
    const errs = validateProfileForm(form);
    if (Object.keys(errs).length) { setErrors(errs); return; }
    setLoading(true);
    try {
      const result = await api.post('/auth/update-profile', { userId: user.id, ...form });
      if (result.success) {
        login({ ...user, ...form }, localStorage.getItem('b2b_token'));
        toast.success('Profile saved!');
        onComplete();
      } else {
        toast.error(result.error || 'Failed to save profile');
      }
    } catch {
      toast.error('Failed to save profile');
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
            <Label htmlFor="ob-name">Your Name <span className="text-destructive">*</span></Label>
            <Input id="ob-name" placeholder="Enter your name" value={form.name}
              onChange={(e) => setField('name', e.target.value)} />
            {errors.name && <p className="text-xs text-destructive">{errors.name}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="ob-email">Email <span className="text-destructive">*</span></Label>
            <Input id="ob-email" type="email" placeholder="Enter your email" value={form.email}
              onChange={(e) => setField('email', e.target.value)} />
            {errors.email && <p className="text-xs text-destructive">{errors.email}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="ob-storeName">Store Name</Label>
            <Input id="ob-storeName" placeholder="Enter your store name" value={form.storeName}
              onChange={(e) => setField('storeName', e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="ob-address">Address</Label>
            <Input id="ob-address" placeholder="Enter your business address" value={form.address}
              onChange={(e) => setField('address', e.target.value)} />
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

// ============ EDIT PROFILE DIALOG ============
function EditProfileDialog({ open, onClose }) {
  const { user, login } = useApp();
  const [form, setForm] = useState({ name: '', email: '', storeName: '', address: '' });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open && user) {
      setForm({
        name: user.name || '',
        email: user.email || '',
        storeName: user.storeName || '',
        address: user.address || '',
      });
      setErrors({});
    }
  }, [open, user?.id]);

  const setField = (field, value) => {
    setForm(prev => ({ ...prev, [field]: value }));
    setErrors(prev => ({ ...prev, [field]: '' }));
  };

  const handleSave = async () => {
    const errs = validateProfileForm(form);
    if (Object.keys(errs).length) { setErrors(errs); return; }
    setLoading(true);
    try {
      const result = await api.post('/auth/update-profile', { userId: user.id, ...form });
      if (result.success) {
        login({ ...user, ...form }, localStorage.getItem('b2b_token'));
        toast.success('Profile updated!');
        onClose();
      } else {
        toast.error(result.error || 'Failed to update profile');
      }
    } catch {
      toast.error('Failed to update profile');
    }
    setLoading(false);
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Edit Profile</DialogTitle>
          <DialogDescription>Update your account and business details</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          {/* Phone — read-only */}
          <div className="space-y-2">
            <Label>Phone Number</Label>
            <Input value={user?.phone ? `+91 ${user.phone}` : ''} disabled className="bg-muted text-muted-foreground" />
            <p className="text-xs text-muted-foreground">Phone number cannot be changed</p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="ep-name">Your Name <span className="text-destructive">*</span></Label>
            <Input id="ep-name" placeholder="Enter your name" value={form.name}
              onChange={(e) => setField('name', e.target.value)} />
            {errors.name && <p className="text-xs text-destructive">{errors.name}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="ep-email">Email <span className="text-destructive">*</span></Label>
            <Input id="ep-email" type="email" placeholder="Enter your email" value={form.email}
              onChange={(e) => setField('email', e.target.value)} />
            {errors.email && <p className="text-xs text-destructive">{errors.email}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="ep-storeName">Store Name</Label>
            <Input id="ep-storeName" placeholder="Enter your store name" value={form.storeName}
              onChange={(e) => setField('storeName', e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="ep-address">Address</Label>
            <Input id="ep-address" placeholder="Enter your business address" value={form.address}
              onChange={(e) => setField('address', e.target.value)} />
          </div>
        </div>
        <DialogFooter className="gap-2 sm:gap-0">
          <Button variant="outline" onClick={onClose} disabled={loading}>Cancel</Button>
          <Button onClick={handleSave} disabled={loading}>
            {loading ? 'Saving...' : 'Save Changes'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ============ HEADER ============
function Header({ onNavigate, currentPage, onSwitchToAdmin, onEditProfile }) {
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
            <Button variant="ghost" size="icon" title="Search" onClick={() => onNavigate('search')}
              className={currentPage === 'search' ? 'bg-muted' : ''}>
              <Search className="w-5 h-5" />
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
              <Button variant="ghost" size="icon" title="Edit Profile" onClick={onEditProfile}>
                <Pencil className="w-4 h-4" />
              </Button>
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
              <Button variant={currentPage === 'search' ? 'secondary' : 'ghost'} className="justify-start"
                onClick={() => { onNavigate('search'); setMenuOpen(false); }}>
                <Search className="w-4 h-4 mr-2" /> Search
              </Button>
              <Button variant="ghost" className="justify-start"
                onClick={() => { onEditProfile(); setMenuOpen(false); }}>
                <Pencil className="w-4 h-4 mr-2" /> Edit Profile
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
            className={`p-2.5 rounded-md transition-colors ${viewMode === 'grid' ? 'bg-white shadow-sm text-primary' : 'text-muted-foreground hover:text-foreground'}`}
            aria-label="Grid view"
          >
            <LayoutGrid className="w-4 h-4" />
          </button>
          <button
            onClick={() => toggleView('list')}
            className={`p-2.5 rounded-md transition-colors ${viewMode === 'list' ? 'bg-white shadow-sm text-primary' : 'text-muted-foreground hover:text-foreground'}`}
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
            className="absolute top-2 right-2 z-10 bg-black/40 hover:bg-black/60 text-white rounded-full h-8 w-8 flex items-center justify-center"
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
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2 sm:gap-3">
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
              {category.description && (
                <p className="text-[10px] text-muted-foreground text-center leading-tight line-clamp-1 px-0.5 mt-0.5">
                  {category.description}
                </p>
              )}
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
            className={`p-2.5 rounded-md transition-colors ${viewMode === 'grid' ? 'bg-white shadow-sm text-primary' : 'text-muted-foreground hover:text-foreground'}`}
            aria-label="Grid view"
          >
            <LayoutGrid className="w-4 h-4" />
          </button>
          <button
            onClick={() => toggleView('list')}
            className={`p-2.5 rounded-md transition-colors ${viewMode === 'list' ? 'bg-white shadow-sm text-primary' : 'text-muted-foreground hover:text-foreground'}`}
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
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2 sm:gap-3">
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
              {sub.description && (
                <p className="text-[10px] text-muted-foreground text-center leading-tight line-clamp-1 px-0.5 mt-0.5">
                  {sub.description}
                </p>
              )}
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

// ============ PRODUCT PAGE ============
function ProductPage({ subcategory, category, onBack }) {
  const { addBulkCartItems } = useApp();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedProduct, setSelectedProduct] = useState(null);
  // variantId → qty across the entire page (persists across modal open/close)
  const [quantities, setQuantities] = useState({});
  // variantId → currently selected bundle size (only for variants with bundle)
  const [selectedBundle, setSelectedBundle] = useState({});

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

  const handleQtyChange = (variantId, delta) => {
    setQuantities(prev => ({
      ...prev,
      [variantId]: Math.max(0, (prev[variantId] || 0) + delta),
    }));
  };

  const handleAddToCart = () => {
    const cartItems = [];
    for (const [variantId, qty] of Object.entries(quantities)) {
      if (qty <= 0) continue;
      const product = products.find(p => (p.variants || []).some(v => v.id === variantId));
      if (!product) continue;
      const variant = (product.variants || []).find(v => v.id === variantId);
      if (!variant) continue;
      const combinationLabel = Object.values(variant.combination || {}).join(' / ') || variant.name || 'Default';
      cartItems.push({
        productId: product.id,
        productName: product.name,
        variantId: variant.id,
        combination: variant.combination || {},
        combinationLabel,
        sku: variant.sku || '',
        variantName: combinationLabel,
        price: variant.price,
        quantity: qty,
        image: variant.image || product.image,
        bundleSizes: Array.isArray(variant.bundle) && variant.bundle.length > 0 ? variant.bundle : null,
      });
    }
    if (!cartItems.length) { toast.error('Set quantity for at least one variant'); return; }
    addBulkCartItems(cartItems);
    setQuantities({});
  };

  // Only show products that have ≥1 active variant with a valid combination
  const filteredProducts = products.filter(p =>
    (p.variants || []).some(v =>
      v.isActive !== false &&
      v.combination &&
      Object.keys(v.combination).length > 0
    )
  );

  // Page-level totals
  const allVariants = products.flatMap(p => p.variants || []);
  const totalItems = Object.values(quantities).reduce((s, q) => s + q, 0);
  const totalPrice = allVariants.reduce((sum, v) => sum + v.price * (quantities[v.id] || 0), 0);

  // Modal variants for the selected product
  const modalVariants = selectedProduct
    ? (selectedProduct.variants || []).filter(v =>
        v.isActive !== false &&
        v.combination &&
        Object.keys(v.combination).length > 0
      )
    : [];

  const modalItemCount = modalVariants.reduce((s, v) => s + (quantities[v.id] || 0), 0);
  const modalTotal = modalVariants.reduce((s, v) => s + v.price * (quantities[v.id] || 0), 0);

  return (
    <div className={`container mx-auto px-3 sm:px-4 py-4 sm:py-6 ${totalItems > 0 ? 'pb-32' : ''}`}>
      <Button variant="ghost" onClick={onBack} className="mb-4 -ml-2">
        <ChevronLeft className="w-4 h-4 mr-1" /> Back to {category.name}
      </Button>
      <div className="mb-4">
        <h2 className="text-xl sm:text-2xl font-bold">{subcategory.name}</h2>
        <p className="text-sm text-muted-foreground">Tap a product to select variants</p>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
        </div>
      ) : filteredProducts.length === 0 ? (
        <Card className="p-8 text-center"><p className="text-muted-foreground">No products available</p></Card>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3">
          {filteredProducts.map(product => {
            const variantsWithCombo = (product.variants || []).filter(v =>
              v.isActive !== false &&
              v.combination &&
              Object.keys(v.combination).length > 0
            );
            const minPrice = Math.min(...variantsWithCombo.map(v => v.price));
            const selectedCount = variantsWithCombo.reduce((s, v) => s + (quantities[v.id] || 0), 0);

            return (
              <div
                key={product.id}
                className={`relative cursor-pointer rounded-xl border bg-white shadow-sm hover:shadow-md transition-all active:scale-95 overflow-hidden ${
                  selectedCount > 0 ? 'border-primary/60 ring-1 ring-primary/20' : 'border-border hover:border-primary/40'
                }`}
                onClick={() => setSelectedProduct(product)}
              >
                {/* Selected badge */}
                {selectedCount > 0 && (
                  <div className="absolute top-2 right-2 z-10 bg-primary text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center shadow">
                    {selectedCount}
                  </div>
                )}
                {/* Product image */}
                <div className="aspect-square overflow-hidden bg-muted/20">
                  <img
                    src={product.image || 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=300'}
                    alt={product.name}
                    className="w-full h-full object-contain p-2"
                  />
                </div>
                {/* Info */}
                <div className="p-2.5 border-t bg-white">
                  <h3 className="text-xs sm:text-sm font-semibold leading-tight line-clamp-2 mb-1">{product.name}</h3>
                  {product.description && (
                    <p className="text-[10px] text-muted-foreground leading-tight line-clamp-2 mb-1">{product.description}</p>
                  )}
                  <p className="text-xs text-muted-foreground">
                    From <span className="text-primary font-bold">₹{minPrice.toLocaleString('en-IN')}</span>
                  </p>
                  <p className="text-[10px] text-muted-foreground mt-0.5">
                    {variantsWithCombo.length} variant{variantsWithCombo.length !== 1 ? 's' : ''}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Sticky bottom bar — appears when any qty > 0 */}
      {totalItems > 0 && (
        <div className="fixed bottom-0 left-0 right-0 z-50 bg-white border-t shadow-xl" style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}>
          <div className="container mx-auto px-3 sm:px-4 py-3 flex items-center gap-4">
            <div className="flex-1 min-w-0">
              <p className="text-xs text-muted-foreground leading-none mb-0.5">
                {totalItems} item{totalItems !== 1 ? 's' : ''} selected
              </p>
              <p className="font-bold text-lg text-primary leading-none tabular-nums">
                ₹{totalPrice.toLocaleString('en-IN')}
              </p>
            </div>
            <Button onClick={handleAddToCart} className="h-11 px-6 flex-shrink-0">
              <ShoppingCart className="w-4 h-4 mr-2" />
              Add to Cart
            </Button>
          </div>
        </div>
      )}

      {/* Variant selection modal */}
      <Dialog open={!!selectedProduct} onOpenChange={(open) => { if (!open) setSelectedProduct(null); }}>
        <DialogContent className="max-w-lg w-full p-0 gap-0 max-h-[90vh] flex flex-col" onOpenAutoFocus={(e) => e.preventDefault()}>
          {selectedProduct && (
            <>
              {/* Modal hero image */}
              <div className="flex-shrink-0">
                <div className="w-full h-44 sm:h-56 bg-muted/20 overflow-hidden flex items-center justify-center">
                  <img
                    src={selectedProduct.image || 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600'}
                    alt={selectedProduct.name}
                    className="max-w-full max-h-full object-contain"
                  />
                </div>
                <div className="px-4 py-3 border-b bg-white">
                  <h3 className="font-bold text-base sm:text-lg leading-tight">{selectedProduct.name}</h3>
                  {selectedProduct.description ? (
                    <p className="text-sm text-muted-foreground mt-1 line-clamp-3">{selectedProduct.description}</p>
                  ) : (
                    <p className="text-xs text-muted-foreground mt-0.5">Select quantities for each variant below</p>
                  )}
                </div>
              </div>

              {/* Variant list — N-level recursive nesting (1, 2, 3+ attributes) */}
              <div className="overflow-y-auto flex-1">
                {(() => {
                  const attrs = selectedProduct.attributes || [];

                  // Leaf row: small image + label + price + stepper
                  const renderRow = (variant, label) => {
                    const qty = quantities[variant.id] || 0;
                    const img = variant.image || selectedProduct.image;
                    const bundleSizes = Array.isArray(variant.bundle) && variant.bundle.length > 0 ? variant.bundle : null;
                    const effectiveBundle = bundleSizes
                      ? (selectedBundle[variant.id] || bundleSizes[0])
                      : 1;
                    return (
                      <div
                        key={variant.id}
                        className={`flex items-center gap-3 px-4 py-3 transition-colors ${
                          qty > 0 ? 'bg-primary/5' : 'hover:bg-muted/20'
                        }`}
                      >
                        <div className="w-11 h-11 rounded-lg overflow-hidden bg-muted flex-shrink-0 border">
                          {img ? (
                            <img src={img} alt={label} className="w-full h-full object-contain p-0.5" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center">
                              <Package className="w-4 h-4 text-muted-foreground/30" />
                            </div>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold leading-tight">{label}</p>
                          <p className="text-xs font-bold text-primary mt-0.5">₹{variant.price.toLocaleString('en-IN')}</p>
                          {variant.description && (
                            <p className="text-[10px] text-muted-foreground leading-tight line-clamp-1 mt-0.5">{variant.description}</p>
                          )}
                        </div>
                        <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
                          {/* Bundle size dropdown — only shown when bundles are configured */}
                          {bundleSizes && (
                            <Select
                              value={String(effectiveBundle)}
                              onValueChange={(val) => {
                                setSelectedBundle(prev => ({ ...prev, [variant.id]: Number(val) }));
                                setQuantities(prev => ({ ...prev, [variant.id]: 0 }));
                              }}
                            >
                              <SelectTrigger className="h-7 text-xs w-full border-primary/30">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {bundleSizes.map(size => (
                                  <SelectItem key={size} value={String(size)}>
                                    Bundle of {size}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          )}
                          <div className="flex items-center gap-1.5">
                            <button
                              onClick={() => handleQtyChange(variant.id, -effectiveBundle)}
                              disabled={qty === 0}
                              className={`h-9 w-9 rounded-lg border flex items-center justify-center transition-colors ${
                                qty === 0
                                  ? 'border-border/40 text-muted-foreground/30 cursor-not-allowed bg-muted/30'
                                  : 'border-border bg-white hover:border-primary/60 hover:bg-primary/5'
                              }`}
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            {bundleSizes ? (
                              /* Bundle mode: show qty as plain display (no manual input) */
                              <div className={`w-14 h-9 flex items-center justify-center text-sm font-bold tabular-nums border rounded-lg ${
                                qty > 0 ? 'text-primary border-primary/40 bg-primary/5' : 'text-muted-foreground/50 border-border bg-white'
                              }`}>
                                {qty === 0 ? '0' : qty}
                              </div>
                            ) : (
                              /* Normal mode: editable input */
                              <input
                                type="number"
                                min="0"
                                value={qty === 0 ? '' : qty}
                                placeholder="0"
                                onChange={(e) => {
                                  const val = Math.max(0, parseInt(e.target.value, 10) || 0);
                                  setQuantities(prev => ({ ...prev, [variant.id]: val }));
                                }}
                                onFocus={(e) => e.target.select()}
                                className={`w-14 h-9 text-center text-sm font-bold tabular-nums border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/40 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none ${
                                  qty > 0 ? 'text-primary border-primary/40 bg-primary/5' : 'text-muted-foreground/50 border-border bg-white'
                                }`}
                              />
                            )}
                            <button
                              onClick={() => handleQtyChange(variant.id, effectiveBundle)}
                              className="h-9 w-9 rounded-lg border border-border bg-white flex items-center justify-center hover:border-primary/60 hover:bg-primary/5 transition-colors"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  };

                  // Depth-indexed styles for nested group headers
                  const depthStyles = [
                    { bg: 'bg-muted/50', border: 'border-border/40', pl: 'pl-4', text: 'text-[11px]', dot: 'w-2 h-2' },
                    { bg: 'bg-muted/30', border: 'border-border/25', pl: 'pl-7', text: 'text-[10px]', dot: 'w-1.5 h-1.5' },
                    { bg: 'bg-muted/15', border: 'border-border/15', pl: 'pl-10', text: 'text-[10px]', dot: 'w-1 h-1' },
                  ];

                  // Recursively renders groups. At the leaf attribute, renders rows.
                  const renderGroup = (variants, attrList, depth) => {
                    if (!attrList.length || !variants.length) return null;
                    const attr = attrList[0];
                    const rest = attrList.slice(1);
                    const s = depthStyles[Math.min(depth, depthStyles.length - 1)];

                    if (rest.length === 0) {
                      // Leaf level — render a row per variant
                      return (
                        <div className="divide-y">
                          {attr.values.map(val => {
                            const matched = variants.filter(v => v.combination[attr.name] === val);
                            return matched.map(v => renderRow(v, val));
                          })}
                        </div>
                      );
                    }

                    // Intermediate level — render collapsible group headers
                    return (
                      <div>
                        {attr.values.map(val => {
                          const group = variants.filter(v => v.combination[attr.name] === val);
                          if (!group.length) return null;
                          return (
                            <div key={val}>
                              <div className={`flex items-center gap-2 pr-4 py-2 ${s.pl} ${s.bg} border-y ${s.border}`}>
                                <div className={`${s.dot} rounded-full bg-primary/40 flex-shrink-0`} />
                                <p className={`${s.text} font-bold text-muted-foreground uppercase tracking-wider`}>
                                  {attr.name}:&nbsp;<span className="text-foreground normal-case tracking-normal font-semibold">{val}</span>
                                </p>
                              </div>
                              {renderGroup(group, rest, depth + 1)}
                            </div>
                          );
                        })}
                      </div>
                    );
                  };

                  // No attributes — flat list
                  if (!attrs.length) {
                    return (
                      <div className="divide-y">
                        {modalVariants.map(v =>
                          renderRow(v, Object.values(v.combination).join(' / ') || 'Default')
                        )}
                      </div>
                    );
                  }

                  return renderGroup(modalVariants, attrs, 0);
                })()}
              </div>

              {/* Modal footer */}
              <div className="border-t p-4 flex-shrink-0 bg-white">
                <div className="flex items-center gap-3">
                  {modalItemCount > 0 && (
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-muted-foreground leading-none mb-0.5">
                        {modalItemCount} item{modalItemCount !== 1 ? 's' : ''} selected
                      </p>
                      <p className="font-bold text-primary tabular-nums">₹{modalTotal.toLocaleString('en-IN')}</p>
                    </div>
                  )}
                  <Button
                    className={`h-11 ${modalItemCount === 0 ? 'w-full' : 'flex-shrink-0 px-8'}`}
                    variant={modalItemCount === 0 ? 'outline' : 'default'}
                    onClick={() => setSelectedProduct(null)}
                  >
                    {modalItemCount === 0 ? 'Close' : 'Done'}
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
  // variantId → selected bundle size for items that have bundleSizes
  const [cartBundleSize, setCartBundleSize] = useState({});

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
    <div className="container mx-auto px-3 sm:px-4 py-4 sm:py-6 pb-24 lg:pb-6">
      <Button variant="ghost" onClick={onBack} className="mb-4">
        <ChevronLeft className="w-4 h-4 mr-2" /> Continue Shopping
      </Button>
      <div className="mb-4 sm:mb-6">
        <h2 className="text-xl sm:text-2xl font-bold">Shopping Cart</h2>
        <p className="text-sm text-muted-foreground">{cart.length} item{cart.length !== 1 ? 's' : ''} in cart</p>
      </div>
      <div className="grid lg:grid-cols-3 gap-4 sm:gap-6">
        <div className="lg:col-span-2 space-y-3 sm:space-y-4">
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
                    <Button variant="ghost" size="icon" className="h-9 w-9 flex-shrink-0"
                      onClick={() => removeFromCart(item.productId, item.variantId)}>
                      <Trash2 className="w-4 h-4 text-destructive" />
                    </Button>
                  </div>
                  <div className="flex items-center justify-between mt-2">
                    <div className="flex flex-col gap-1.5">
                      {/* Bundle size dropdown — only for items with bundle sizes */}
                      {item.bundleSizes && item.bundleSizes.length > 0 && (
                        <Select
                          value={String(cartBundleSize[item.variantId] || item.bundleSizes[0])}
                          onValueChange={(val) => {
                            setCartBundleSize(prev => ({ ...prev, [item.variantId]: Number(val) }));
                          }}
                        >
                          <SelectTrigger className="h-7 text-xs w-36 border-primary/30">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {item.bundleSizes.map(size => (
                              <SelectItem key={size} value={String(size)}>
                                Bundle of {size}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                      <div className="flex items-center gap-2">
                        {(() => {
                          const hasBundles = item.bundleSizes && item.bundleSizes.length > 0;
                          const step = hasBundles ? (cartBundleSize[item.variantId] || item.bundleSizes[0]) : 1;
                          return (
                            <>
                              <Button variant="outline" size="icon" className="h-9 w-9"
                                onClick={() => updateCartQuantity(item.productId, item.variantId, Math.max(0, item.quantity - step))}>
                                <Minus className="w-3 h-3" />
                              </Button>
                              {hasBundles ? (
                                <div className="w-14 h-9 flex items-center justify-center font-medium border rounded-md bg-muted/30 text-sm tabular-nums">
                                  {item.quantity}
                                </div>
                              ) : (
                                <input
                                  type="number"
                                  min="1"
                                  value={item.quantity}
                                  onChange={(e) => {
                                    const val = parseInt(e.target.value, 10);
                                    if (!isNaN(val) && val >= 1) {
                                      updateCartQuantity(item.productId, item.variantId, val);
                                    }
                                  }}
                                  onFocus={(e) => e.target.select()}
                                  className="w-14 h-9 text-center font-medium border rounded-md focus:outline-none focus:ring-2 focus:ring-primary/40 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                                />
                              )}
                              <Button variant="outline" size="icon" className="h-9 w-9"
                                onClick={() => updateCartQuantity(item.productId, item.variantId, item.quantity + step)}>
                                <Plus className="w-3 h-3" />
                              </Button>
                            </>
                          );
                        })()}
                      </div>
                    </div>
                    <p className="font-bold">₹{item.price * item.quantity}</p>
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
        <div className="hidden lg:block">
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

      {/* Mobile sticky checkout bar */}
      <div className="fixed bottom-0 left-0 right-0 z-50 bg-white border-t shadow-xl lg:hidden" style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}>
        <div className="px-4 py-3 flex items-center gap-4">
          <div className="flex-1 min-w-0">
            <p className="text-xs text-muted-foreground leading-none mb-0.5">Total</p>
            <p className="font-bold text-lg text-primary leading-none">₹{cartTotal}</p>
          </div>
          <Button onClick={onCheckout} className="h-11 px-6 flex-shrink-0">
            Proceed to Checkout
          </Button>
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
    <div className="container mx-auto px-3 sm:px-4 py-4 sm:py-6 pb-24 lg:pb-6">
      <Button variant="ghost" onClick={onBack} className="mb-4">
        <ChevronLeft className="w-4 h-4 mr-2" /> Back to Cart
      </Button>
      <div className="mb-4 sm:mb-6">
        <h2 className="text-xl sm:text-2xl font-bold">Checkout</h2>
        <p className="text-sm text-muted-foreground">Complete your order</p>
      </div>
      <div className="grid lg:grid-cols-2 gap-4 sm:gap-6">
        <div className="space-y-4 sm:space-y-6">
          <Card className="p-4 sm:p-6">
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
                <div className="space-y-2 mb-4">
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

                <Button className="w-full mt-6 hidden lg:flex" size="lg" onClick={handlePlaceOrder} disabled={loading}>
                  {loading ? 'Processing...' : 'Place Order'}
                </Button>
              </>
            )}
          </Card>
        </div>
      </div>

      {/* Mobile sticky Place Order bar */}
      <div className="fixed bottom-0 left-0 right-0 z-50 bg-white border-t shadow-xl lg:hidden" style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}>
        <div className="px-4 py-3 flex items-center gap-4">
          <div className="flex-1 min-w-0">
            <p className="text-xs text-muted-foreground leading-none mb-0.5">Total</p>
            <p className="font-bold text-lg text-primary leading-none tabular-nums">
              {pricing ? `₹${pricing.total}` : '...'}
            </p>
          </div>
          <Button onClick={handlePlaceOrder} disabled={loading} className="h-11 px-6 flex-shrink-0">
            {loading ? 'Processing...' : 'Place Order'}
          </Button>
        </div>
      </div>
    </div>
  );
}

// ============ ORDER SUCCESS PAGE ============
function OrderSuccessPage({ order, onContinue }) {
  return (
    <div className="container mx-auto px-4 py-6 sm:py-12">
      <Card className="max-w-lg mx-auto p-6 sm:p-8 text-center">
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
        <DialogContent className="p-0 sm:max-w-2xl max-sm:!inset-0 max-sm:!translate-x-0 max-sm:!translate-y-0 max-sm:!max-w-none max-sm:!w-screen max-sm:!h-dvh max-sm:!max-h-none max-sm:!rounded-none sm:max-h-[90vh] overflow-y-auto">
          <div className="p-4 sm:p-6">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ShoppingBag className="w-5 h-5" /> Order Details
            </DialogTitle>
            <DialogDescription>{selectedOrder?.orderNumber}</DialogDescription>
          </DialogHeader>
          {selectedOrder && (
            <div className="space-y-5 mt-4">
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
          <DialogFooter className="mt-4">
            <Button variant="outline" onClick={() => setSelectedOrder(null)}>Close</Button>
          </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ============ SEARCH PAGE ============
function SearchPage({ onSelectCategory, onSelectSubcategory }) {
  const { addBulkCartItems } = useApp();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [quantities, setQuantities] = useState({});
  const [selectedBundle, setSelectedBundle] = useState({});

  // Debounced search — fires 350 ms after the user stops typing
  useEffect(() => {
    if (!query.trim() || query.trim().length < 2) { setResults(null); setLoading(false); return; }
    setLoading(true);
    const timer = setTimeout(async () => {
      try {
        const data = await api.get(`/search?q=${encodeURIComponent(query.trim())}`);
        setResults(data);
      } catch {
        toast.error('Search failed');
      }
      setLoading(false);
    }, 350);
    return () => clearTimeout(timer);
  }, [query]);

  const handleQtyChange = (variantId, delta) => {
    setQuantities(prev => ({ ...prev, [variantId]: Math.max(0, (prev[variantId] || 0) + delta) }));
  };

  const modalVariants = selectedProduct
    ? (selectedProduct.variants || []).filter(v =>
        v.isActive !== false && v.combination && Object.keys(v.combination).length > 0
      )
    : [];

  const modalItemCount = modalVariants.reduce((s, v) => s + (quantities[v.id] || 0), 0);
  const modalTotal = modalVariants.reduce((s, v) => s + v.price * (quantities[v.id] || 0), 0);

  const handleAddToCart = () => {
    const cartItems = [];
    for (const [variantId, qty] of Object.entries(quantities)) {
      if (qty <= 0 || !selectedProduct) continue;
      const variant = modalVariants.find(v => v.id === variantId);
      if (!variant) continue;
      const combinationLabel = Object.values(variant.combination || {}).join(' / ') || 'Default';
      cartItems.push({
        productId: selectedProduct.id,
        productName: selectedProduct.name,
        variantId: variant.id,
        combination: variant.combination || {},
        combinationLabel,
        sku: variant.sku || '',
        variantName: combinationLabel,
        price: variant.price,
        quantity: qty,
        image: variant.image || selectedProduct.image,
        bundleSizes: Array.isArray(variant.bundle) && variant.bundle.length > 0 ? variant.bundle : null,
      });
    }
    if (!cartItems.length) { toast.error('Set quantity for at least one variant'); return; }
    addBulkCartItems(cartItems);
    setQuantities({});
    setSelectedBundle({});
    setSelectedProduct(null);
  };

  const closeModal = () => { setSelectedProduct(null); setQuantities({}); setSelectedBundle({}); };

  // Variant row renderer (flat — no nesting needed for search modal)
  const renderVariantRow = (variant) => {
    const qty = quantities[variant.id] || 0;
    const label = Object.values(variant.combination || {}).join(' / ') || 'Default';
    const img = variant.image || selectedProduct?.image;
    const bundleSizes = Array.isArray(variant.bundle) && variant.bundle.length > 0 ? variant.bundle : null;
    const effectiveBundle = bundleSizes ? (selectedBundle[variant.id] || bundleSizes[0]) : 1;
    return (
      <div key={variant.id} className={`flex items-center gap-3 px-4 py-3 transition-colors ${qty > 0 ? 'bg-primary/5' : 'hover:bg-muted/20'}`}>
        <div className="w-11 h-11 rounded-lg overflow-hidden bg-muted flex-shrink-0 border">
          {img ? (
            <img src={img} alt={label} className="w-full h-full object-contain p-0.5" />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <Package className="w-4 h-4 text-muted-foreground/30" />
            </div>
          )}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold leading-tight">{label}</p>
          <p className="text-xs font-bold text-primary mt-0.5">₹{variant.price.toLocaleString('en-IN')}</p>
          {variant.description && <p className="text-[10px] text-muted-foreground leading-tight line-clamp-1 mt-0.5">{variant.description}</p>}
        </div>
        <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
          {bundleSizes && (
            <Select value={String(effectiveBundle)} onValueChange={(val) => {
              setSelectedBundle(prev => ({ ...prev, [variant.id]: Number(val) }));
              setQuantities(prev => ({ ...prev, [variant.id]: 0 }));
            }}>
              <SelectTrigger className="h-7 text-xs w-full border-primary/30"><SelectValue /></SelectTrigger>
              <SelectContent>
                {bundleSizes.map(size => <SelectItem key={size} value={String(size)}>Bundle of {size}</SelectItem>)}
              </SelectContent>
            </Select>
          )}
          <div className="flex items-center gap-1.5">
            <button onClick={() => handleQtyChange(variant.id, -effectiveBundle)} disabled={qty === 0}
              className={`h-9 w-9 rounded-lg border flex items-center justify-center transition-colors ${qty === 0 ? 'border-border/40 text-muted-foreground/30 cursor-not-allowed bg-muted/30' : 'border-border bg-white hover:border-primary/60 hover:bg-primary/5'}`}>
              <Minus className="w-3 h-3" />
            </button>
            {bundleSizes ? (
              <div className={`w-14 h-9 flex items-center justify-center text-sm font-bold tabular-nums border rounded-lg ${qty > 0 ? 'text-primary border-primary/40 bg-primary/5' : 'text-muted-foreground/50 border-border bg-white'}`}>
                {qty}
              </div>
            ) : (
              <input type="number" min="0" value={qty === 0 ? '' : qty} placeholder="0"
                onChange={(e) => { const val = Math.max(0, parseInt(e.target.value, 10) || 0); setQuantities(prev => ({ ...prev, [variant.id]: val })); }}
                onFocus={(e) => e.target.select()}
                className={`w-14 h-9 text-center text-sm font-bold tabular-nums border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/40 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none ${qty > 0 ? 'text-primary border-primary/40 bg-primary/5' : 'text-muted-foreground/50 border-border bg-white'}`}
              />
            )}
            <button onClick={() => handleQtyChange(variant.id, effectiveBundle)}
              className="h-9 w-9 rounded-lg border border-border bg-white flex items-center justify-center hover:border-primary/60 hover:bg-primary/5 transition-colors">
              <Plus className="w-3 h-3" />
            </button>
          </div>
        </div>
      </div>
    );
  };

  const hasResults = results && (results.categories.length + results.subcategories.length + results.products.length) > 0;

  return (
    <div className="container mx-auto px-3 sm:px-4 py-4 sm:py-6">
      {/* Search input */}
      <div className="relative mb-5">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
        <input
          autoFocus
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search categories, products, SKUs…"
          className="w-full h-11 pl-9 pr-10 border rounded-xl bg-white text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 shadow-sm"
        />
        {query && (
          <button className="absolute right-3 top-1/2 -translate-y-1/2 p-1" onClick={() => setQuery('')}>
            <X className="w-4 h-4 text-muted-foreground" />
          </button>
        )}
      </div>

      {/* Empty prompt */}
      {(!query.trim() || query.trim().length < 2) && !loading && (
        <div className="text-center py-20 text-muted-foreground">
          <Search className="w-14 h-14 mx-auto mb-4 opacity-20" />
          <p className="font-medium text-base">What are you looking for?</p>
          <p className="text-sm mt-1">Type at least 2 characters to search</p>
        </div>
      )}

      {/* Loading */}
      {loading && (
        <div className="flex justify-center py-16">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
        </div>
      )}

      {/* No results */}
      {!loading && results && !hasResults && (
        <div className="text-center py-20 text-muted-foreground">
          <p className="font-semibold text-base">No results for &ldquo;{query}&rdquo;</p>
          <p className="text-sm mt-1">Try a different keyword</p>
        </div>
      )}

      {/* Results */}
      {!loading && hasResults && (
        <div className="space-y-7">
          {/* Categories */}
          {results.categories.length > 0 && (
            <section>
              <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-3">
                Categories <span className="ml-1 text-primary">{results.categories.length}</span>
              </h3>
              <div className="space-y-2">
                {results.categories.map(cat => (
                  <div key={cat.id}
                    className="flex items-center gap-3 p-3 bg-white rounded-xl border cursor-pointer hover:border-primary/40 hover:shadow-sm transition-all active:bg-muted/50"
                    onClick={() => onSelectCategory(cat)}>
                    <div className="w-11 h-11 rounded-lg overflow-hidden flex-shrink-0 bg-muted">
                      <img src={cat.image || 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=100'}
                        alt={cat.name} className="w-full h-full object-cover" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm">{cat.name}</p>
                      {cat.description && <p className="text-xs text-muted-foreground truncate">{cat.description}</p>}
                    </div>
                    <ChevronRight className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Subcategories */}
          {results.subcategories.length > 0 && (
            <section>
              <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-3">
                Subcategories <span className="ml-1 text-primary">{results.subcategories.length}</span>
              </h3>
              <div className="space-y-2">
                {results.subcategories.map(sub => (
                  <div key={sub.id}
                    className="flex items-center gap-3 p-3 bg-white rounded-xl border cursor-pointer hover:border-primary/40 hover:shadow-sm transition-all active:bg-muted/50"
                    onClick={() => onSelectSubcategory(sub)}>
                    <div className="w-11 h-11 rounded-lg overflow-hidden flex-shrink-0 bg-muted">
                      {sub.image ? (
                        <img src={sub.image} alt={sub.name} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-primary/10">
                          <Package className="w-5 h-5 text-primary/50" />
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm">{sub.name}</p>
                      {sub.categoryName && <p className="text-xs text-muted-foreground">{sub.categoryName}</p>}
                    </div>
                    <ChevronRight className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Products */}
          {results.products.length > 0 && (
            <section>
              <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-3">
                Products <span className="ml-1 text-primary">{results.products.length}</span>
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3">
                {results.products.map(product => {
                  const activeVariants = (product.variants || []).filter(v =>
                    v.isActive !== false && v.combination && Object.keys(v.combination).length > 0
                  );
                  if (!activeVariants.length) return null;
                  const minPrice = Math.min(...activeVariants.map(v => v.price));
                  const selectedCount = activeVariants.reduce((s, v) => s + (quantities[v.id] || 0), 0);
                  return (
                    <div key={product.id}
                      className={`relative cursor-pointer rounded-xl border bg-white shadow-sm hover:shadow-md transition-all active:scale-95 overflow-hidden ${selectedCount > 0 ? 'border-primary/60 ring-1 ring-primary/20' : 'border-border hover:border-primary/40'}`}
                      onClick={() => setSelectedProduct(product)}>
                      {selectedCount > 0 && (
                        <div className="absolute top-2 right-2 z-10 bg-primary text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center shadow">
                          {selectedCount}
                        </div>
                      )}
                      <div className="aspect-square overflow-hidden bg-muted/20">
                        <img src={product.image || 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=300'}
                          alt={product.name} className="w-full h-full object-contain p-2" />
                      </div>
                      <div className="p-2.5 border-t bg-white">
                        <h3 className="text-xs sm:text-sm font-semibold leading-tight line-clamp-2 mb-1">{product.name}</h3>
                        {product.subcategoryName && (
                          <p className="text-[10px] text-muted-foreground mb-1">{product.subcategoryName}</p>
                        )}
                        <p className="text-xs text-muted-foreground">
                          From <span className="text-primary font-bold">₹{minPrice.toLocaleString('en-IN')}</span>
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      )}

      {/* Product modal */}
      <Dialog open={!!selectedProduct} onOpenChange={(o) => { if (!o) closeModal(); }}>
        <DialogContent className="max-w-lg w-full p-0 gap-0 max-h-[90vh] flex flex-col" onOpenAutoFocus={(e) => e.preventDefault()}>
          {selectedProduct && (
            <>
              {/* Hero image + name */}
              <div className="flex-shrink-0">
                <div className="w-full h-44 sm:h-56 bg-muted/20 overflow-hidden flex items-center justify-center">
                  <img src={selectedProduct.image || 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600'}
                    alt={selectedProduct.name} className="max-w-full max-h-full object-contain" />
                </div>
                <div className="px-4 py-3 border-b bg-white">
                  <h3 className="font-bold text-base sm:text-lg leading-tight">{selectedProduct.name}</h3>
                  {selectedProduct.subcategoryName && (
                    <p className="text-xs text-muted-foreground mt-0.5">{selectedProduct.subcategoryName}</p>
                  )}
                  {selectedProduct.description ? (
                    <p className="text-sm text-muted-foreground mt-1 line-clamp-3">{selectedProduct.description}</p>
                  ) : (
                    <p className="text-xs text-muted-foreground mt-0.5">Select quantities for each variant below</p>
                  )}
                </div>
              </div>

              {/* Flat variant list */}
              <div className="overflow-y-auto flex-1 divide-y">
                {modalVariants.map(v => renderVariantRow(v))}
              </div>

              {/* Footer */}
              <div className="border-t p-4 flex-shrink-0 bg-white">
                <div className="flex items-center gap-3">
                  {modalItemCount > 0 && (
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-muted-foreground leading-none mb-0.5">
                        {modalItemCount} item{modalItemCount !== 1 ? 's' : ''} selected
                      </p>
                      <p className="font-bold text-primary tabular-nums">₹{modalTotal.toLocaleString('en-IN')}</p>
                    </div>
                  )}
                  <Button
                    className={`h-11 ${modalItemCount === 0 ? 'w-full' : 'flex-shrink-0 px-8'}`}
                    variant={modalItemCount === 0 ? 'outline' : 'default'}
                    onClick={modalItemCount === 0 ? closeModal : handleAddToCart}>
                    {modalItemCount === 0 ? 'Close' : 'Add to Cart'}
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

// ============ SHOP VIEW (main page component) ============
export default function CategoriesPage() {
  const { user, logout, isLoading } = useApp();
  const router = useRouter();
  const [page, setPage] = useState('categories');
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [selectedSubcategory, setSelectedSubcategory] = useState(null);
  const [lastOrder, setLastOrder] = useState(null);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [showEditProfile, setShowEditProfile] = useState(false);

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
      case 'search':
        return (
          <SearchPage
            onSelectCategory={(cat) => { setSelectedCategory(cat); setPage('subcategories'); }}
            onSelectSubcategory={(sub) => {
              setSelectedCategory({ id: sub.categoryId, name: sub.categoryName });
              setSelectedSubcategory(sub);
              setPage('products');
            }}
          />
        );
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
        onEditProfile={() => setShowEditProfile(true)}
      />
      {renderPage()}
      <OnboardingDialog open={showOnboarding} onComplete={() => setShowOnboarding(false)} />
      <EditProfileDialog open={showEditProfile} onClose={() => setShowEditProfile(false)} />
      <InstallPrompt />
    </div>
  );
}
