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

// ============ USER AVATAR ============
function UserAvatar({ user, size = 8 }) {
  const cls = `w-${size} h-${size} rounded-full object-cover flex-shrink-0`;
  const initials = (user?.name || user?.email || '?').charAt(0).toUpperCase();
  if (user?.photoURL) {
    return <img src={user.photoURL} alt={user.name || 'User'} className={cls} referrerPolicy="no-referrer" />;
  }
  return (
    <div className={`w-${size} h-${size} rounded-full bg-amber-100 flex items-center justify-center font-semibold text-amber-800 flex-shrink-0 text-sm`}>
      {initials}
    </div>
  );
}

// ============ SHARED PROFILE FORM VALIDATION ============
function validateProfileForm(form) {
  const errs = {};
  if (!form.name.trim()) errs.name = 'Name is required';
  return errs;
}

// ============ ONBOARDING DIALOG ============
function OnboardingDialog({ open, onComplete }) {
  const { user, login } = useApp();
  const [form, setForm] = useState({ name: '', phone: '', storeName: '', address: '' });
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
            <Label htmlFor="ob-phone">Phone Number</Label>
            <Input id="ob-phone" type="tel" placeholder="10-digit mobile number" value={form.phone}
              onChange={(e) => setField('phone', e.target.value.replace(/\D/g, '').slice(0, 10))} />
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
  const [form, setForm] = useState({ name: '', phone: '', storeName: '', address: '' });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open && user) {
      setForm({
        name: user.name || '',
        phone: user.phone || '',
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
          {/* Email — read-only (from Google account) */}
          <div className="space-y-2">
            <Label>Google Account</Label>
            <Input value={user?.email || ''} disabled className="bg-muted text-muted-foreground" />
            <p className="text-xs text-muted-foreground">Email is linked to your Google account and cannot be changed</p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="ep-name">Your Name <span className="text-destructive">*</span></Label>
            <Input id="ep-name" placeholder="Enter your name" value={form.name}
              onChange={(e) => setField('name', e.target.value)} />
            {errors.name && <p className="text-xs text-destructive">{errors.name}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="ep-phone">Phone Number</Label>
            <Input id="ep-phone" type="tel" placeholder="10-digit mobile number" value={form.phone || ''}
              onChange={(e) => setField('phone', e.target.value.replace(/\D/g, '').slice(0, 10))} />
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
              <img src="/logo.jpg" alt="UBCL Logo" className="w-10 h-10 rounded-lg object-contain" />
              <div className="hidden sm:block">
                <h1 className="font-bold text-lg">UBCL</h1>
                <p className="text-xs text-muted-foreground">United Bakers&apos; Co-op</p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {user?.isAdmin && onSwitchToAdmin && (
              <Button variant="outline" size="sm" onClick={onSwitchToAdmin}
                className="hidden sm:flex" style={{color:'#AA7418',borderColor:'#AA7418',backgroundColor:'transparent'}} onMouseEnter={e=>e.currentTarget.style.backgroundColor='#AA741810'} onMouseLeave={e=>e.currentTarget.style.backgroundColor='transparent'}>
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
              <UserAvatar user={user} size={8} />
              <div className="text-right">
                <p className="text-sm font-medium">{user?.name || user?.email}</p>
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
                <Button variant="ghost" className="justify-start" style={{color:'#AA7418'}}
                  onClick={() => { onSwitchToAdmin(); setMenuOpen(false); }}>
                  <Settings className="w-4 h-4 mr-2" /> Admin Panel
                </Button>
              )}
              <Separator />
              <div className="flex items-center justify-between px-4 py-2">
                <div className="flex items-center gap-2">
                  <UserAvatar user={user} size={8} />
                  <div>
                    <p className="text-sm font-medium">{user?.name || user?.email}</p>
                    <p className="text-xs text-muted-foreground">{user?.storeName || 'Customer'}</p>
                  </div>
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

// ============ GST BREAKDOWN HELPER ============
function calcGst(price, gstSlab) {
  if (!gstSlab || gstSlab === 0) return null;
  const taxable = price / (1 + gstSlab / 100);
  const gstAmt = price - taxable;
  return {
    taxable: taxable.toFixed(2),
    cgst: (gstAmt / 2).toFixed(2),
    sgst: (gstAmt / 2).toFixed(2),
    rate: gstSlab,
  };
}

// Groups cart items by GST slab and extracts the GST component from each group.
// Prices are GST-inclusive, so GST is extracted (not added on top).
function calcCartGstBreakdown(cart) {
  const slabTotals = {};
  for (const item of cart) {
    const slab = item.gstSlab || 0;
    const lineTotal = (item.price || 0) * (item.quantity || 1);
    slabTotals[slab] = (slabTotals[slab] || 0) + lineTotal;
  }
  let totalGst = 0;
  const slabs = Object.entries(slabTotals)
    .map(([slab, total]) => {
      const rate = Number(slab);
      if (rate === 0) return { rate, total, taxable: total, gst: 0, cgst: 0, sgst: 0 };
      const taxable = total / (1 + rate / 100);
      const gst = total - taxable;
      totalGst += gst;
      return { rate, total, taxable, gst, cgst: gst / 2, sgst: gst / 2 };
    })
    .sort((a, b) => a.rate - b.rate);
  return { slabs, totalGst };
}

// ============ PRODUCT PAGE ============
function ProductPage({ category, onBack }) {
  const { cart, addToCart, updateCartQuantity, removeFromCart } = useApp();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    api.get(`/products?categoryId=${category.id}`).then(data => {
      if (!cancelled) setProducts(Array.isArray(data) ? data : []);
    }).catch(() => {
      toast.error('Failed to load products');
    }).finally(() => {
      if (!cancelled) setLoading(false);
    });
    return () => { cancelled = true; };
  }, [category.id]);

  const getCartQty = (productId) => {
    const item = cart.find(i => i.productId === productId);
    return item ? item.quantity : 0;
  };

  const handleAdd = (product) => {
    addToCart({
      productId: product.id,
      productName: product.name,
      price: product.price,
      quantity: 1,
      image: product.image,
      sku: product.sku || '',
      gstSlab: product.gstSlab || 0,
    });
    toast.success(`${product.name} added to cart`);
  };

  const handleIncrease = (product) => {
    const qty = getCartQty(product.id);
    updateCartQuantity(product.id, qty + 1);
  };

  const handleDecrease = (product) => {
    const qty = getCartQty(product.id);
    if (qty <= 1) {
      removeFromCart(product.id);
    } else {
      updateCartQuantity(product.id, qty - 1);
    }
  };

  const activeProducts = products.filter(p => p.isActive !== false);

  return (
    <div className="container mx-auto px-3 sm:px-4 py-4 sm:py-6">
      <Button variant="ghost" onClick={onBack} className="mb-4 -ml-2">
        <ChevronLeft className="w-4 h-4 mr-1" /> Back
      </Button>
      <div className="mb-4">
        <h2 className="text-xl sm:text-2xl font-bold">{category.name}</h2>
        <p className="text-sm text-muted-foreground">Browse and add products to your cart</p>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
        </div>
      ) : activeProducts.length === 0 ? (
        <Card className="p-8 text-center"><p className="text-muted-foreground">No products available</p></Card>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3">
          {activeProducts.map(product => {
            const qty = getCartQty(product.id);
            const gst = calcGst(product.price || 0, product.gstSlab);
            return (
              <div
                key={product.id}
                className={`relative rounded-xl border bg-white shadow-sm overflow-hidden flex flex-col ${
                  qty > 0 ? 'border-primary/60 ring-1 ring-primary/20' : 'border-border'
                }`}
              >
                {/* Cart badge */}
                {qty > 0 && (
                  <div className="absolute top-2 right-2 z-10 bg-primary text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center shadow">
                    {qty}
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
                <div className="p-2.5 border-t bg-white flex flex-col flex-1">
                  <h3 className="text-sm sm:text-base font-semibold leading-tight line-clamp-2 mb-1">{product.name}</h3>
                  {product.description && (
                    <p className="text-xs text-muted-foreground leading-tight line-clamp-2 mb-1">{product.description}</p>
                  )}
                  {product.sku && (
                    <p className="text-[10px] font-mono text-muted-foreground mb-1">SKU: {product.sku}</p>
                  )}
                  <p className="text-sm sm:text-base font-bold text-primary mb-0.5">
                    ₹{(product.price || 0).toLocaleString('en-IN')}
                  </p>
                  {gst ? (
                    <div className="text-[10px] text-muted-foreground mb-2 leading-tight">
                      <span>Incl. {gst.rate}% GST</span>
                      <span className="mx-1">·</span>
                      <span>Taxable ₹{gst.taxable}</span>
                      <span className="mx-1">·</span>
                      <span>CGST ₹{gst.cgst} + SGST ₹{gst.sgst}</span>
                    </div>
                  ) : (
                    <div className="text-[10px] text-muted-foreground mb-2">0% GST (Exempt)</div>
                  )}
                  {/* Swiggy-style cart control */}
                  <div className="mt-auto">
                    {qty === 0 ? (
                      <button
                        onClick={() => handleAdd(product)}
                        className="w-full h-9 rounded-lg border-2 border-primary text-primary font-bold text-sm flex items-center justify-center gap-1 hover:bg-primary/5 active:bg-primary/10 transition-colors"
                      >
                        <Plus className="w-4 h-4" /> Add
                      </button>
                    ) : (
                      <div className="flex items-center gap-0 border-2 border-primary rounded-lg overflow-hidden h-9">
                        <button
                          onClick={() => handleDecrease(product)}
                          className="h-full flex-shrink-0 w-10 flex items-center justify-center text-primary hover:bg-primary/10 active:bg-primary/20 transition-colors font-bold text-lg"
                        >
                          <Minus className="w-4 h-4" />
                        </button>
                        <span className="flex-1 text-center font-bold text-sm text-primary tabular-nums">{qty}</span>
                        <button
                          onClick={() => handleIncrease(product)}
                          className="h-full flex-shrink-0 w-10 flex items-center justify-center text-primary hover:bg-primary/10 active:bg-primary/20 transition-colors font-bold text-lg"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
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
            <Card key={item.productId} className="p-4">
              <div className="flex gap-3">
                <div className="w-16 h-16 sm:w-20 sm:h-20 bg-muted rounded-lg overflow-hidden flex-shrink-0">
                  <img src={item.image || 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400&h=300&fit=crop'}
                    alt={item.productName} className="w-full h-full object-cover" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="font-semibold text-sm sm:text-base truncate">{item.productName}</h3>
                      {item.sku && <p className="text-[10px] text-muted-foreground font-mono">SKU: {item.sku}</p>}
                      <p className="font-medium text-primary text-sm">₹{item.price}</p>
                    </div>
                    <Button variant="ghost" size="icon" className="h-9 w-9 flex-shrink-0"
                      onClick={() => removeFromCart(item.productId)}>
                      <Trash2 className="w-4 h-4 text-destructive" />
                    </Button>
                  </div>
                  <div className="flex items-center justify-between mt-2">
                    <div className="flex items-center gap-2">
                      <Button variant="outline" size="icon" className="h-9 w-9"
                        onClick={() => updateCartQuantity(item.productId, Math.max(0, item.quantity - 1))}>
                        <Minus className="w-3 h-3" />
                      </Button>
                      <input
                        type="number"
                        min="1"
                        value={item.quantity}
                        onChange={(e) => {
                          const val = parseInt(e.target.value, 10);
                          if (!isNaN(val) && val >= 1) {
                            updateCartQuantity(item.productId, val);
                          }
                        }}
                        onFocus={(e) => e.target.select()}
                        className="w-14 h-9 text-center font-medium border rounded-md focus:outline-none focus:ring-2 focus:ring-primary/40 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                      />
                      <Button variant="outline" size="icon" className="h-9 w-9"
                        onClick={() => updateCartQuantity(item.productId, item.quantity + 1)}>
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
        <div className="hidden lg:block">
          <Card className="p-6 sticky top-24">
            <h3 className="font-semibold text-lg mb-4">Order Summary</h3>
            <div className="space-y-3">
              <div className="flex justify-between"><span className="text-muted-foreground">Subtotal ({cart.length} items)</span><span>₹{cartTotal}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Shipping</span><span className="text-green-600">Free</span></div>
              <Separator />
              <div className="flex justify-between text-lg font-bold"><span>Total</span><span>₹{cartTotal}</span></div>
            </div>
            {/* GST Breakdown */}
            {(() => {
              const { slabs, totalGst } = calcCartGstBreakdown(cart);
              if (slabs.length === 0) return null;
              return (
                <div className="mt-4 pt-4 border-t">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">GST Breakdown (incl. in total)</p>
                  <div className="space-y-1">
                    {slabs.map(s => (
                      <div key={s.rate} className="text-xs text-muted-foreground">
                        {s.rate === 0 ? (
                          <div className="flex justify-between">
                            <span>0% GST (Exempt)</span>
                            <span>₹{s.total.toFixed(2)}</span>
                          </div>
                        ) : (
                          <div className="space-y-0.5">
                            <div className="flex justify-between font-medium text-foreground">
                              <span>{s.rate}% GST items</span>
                              <span>₹{s.total.toFixed(2)}</span>
                            </div>
                            <div className="flex justify-between pl-2">
                              <span>Taxable value</span>
                              <span>₹{s.taxable.toFixed(2)}</span>
                            </div>
                            <div className="flex justify-between pl-2">
                              <span>CGST @{s.rate / 2}%</span>
                              <span>₹{s.cgst.toFixed(2)}</span>
                            </div>
                            <div className="flex justify-between pl-2">
                              <span>SGST @{s.rate / 2}%</span>
                              <span>₹{s.sgst.toFixed(2)}</span>
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                    {totalGst > 0 && (
                      <div className="flex justify-between text-xs font-semibold pt-1 border-t mt-1">
                        <span>Total GST included</span>
                        <span>₹{totalGst.toFixed(2)}</span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}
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
                        {item.name} × {item.quantity}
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
                      You Save: ₹{pricing.savings.total}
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

                {/* GST Breakdown */}
                {(() => {
                  const { slabs, totalGst } = calcCartGstBreakdown(cart);
                  if (slabs.length === 0) return null;
                  return (
                    <div className="mt-4 pt-4 border-t">
                      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">GST Breakdown (incl. in total)</p>
                      <div className="space-y-1">
                        {slabs.map(s => (
                          <div key={s.rate} className="text-xs text-muted-foreground">
                            {s.rate === 0 ? (
                              <div className="flex justify-between">
                                <span>0% GST (Exempt)</span>
                                <span>₹{s.total.toFixed(2)}</span>
                              </div>
                            ) : (
                              <div className="space-y-0.5">
                                <div className="flex justify-between font-medium text-foreground">
                                  <span>{s.rate}% GST items</span>
                                  <span>₹{s.total.toFixed(2)}</span>
                                </div>
                                <div className="flex justify-between pl-2">
                                  <span>Taxable value</span>
                                  <span>₹{s.taxable.toFixed(2)}</span>
                                </div>
                                <div className="flex justify-between pl-2">
                                  <span>CGST @{s.rate / 2}%</span>
                                  <span>₹{s.cgst.toFixed(2)}</span>
                                </div>
                                <div className="flex justify-between pl-2">
                                  <span>SGST @{s.rate / 2}%</span>
                                  <span>₹{s.sgst.toFixed(2)}</span>
                                </div>
                              </div>
                            )}
                          </div>
                        ))}
                        {totalGst > 0 && (
                          <div className="flex justify-between text-xs font-semibold pt-1 border-t mt-1">
                            <span>Total GST included</span>
                            <span>₹{totalGst.toFixed(2)}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })()}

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
    const map = { pending: 'bg-yellow-100 text-yellow-800', confirmed: 'bg-amber-100 text-amber-800',
      shipped: 'bg-blue-100 text-blue-800', delivered: 'bg-green-100 text-green-800',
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
function SearchPage({ onSelectCategory }) {
  const { addToCart } = useApp();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  // productId → qty for search results
  const [quantities, setQuantities] = useState({});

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

  const handleQtyChange = (productId, delta) => {
    setQuantities(prev => ({ ...prev, [productId]: Math.max(0, (prev[productId] || 0) + delta) }));
  };

  const handleAddToCart = (product) => {
    const qty = quantities[product.id] || 0;
    if (qty <= 0) { toast.error('Set a quantity first'); return; }
    addToCart({
      productId: product.id,
      productName: product.name,
      price: product.price,
      quantity: qty,
      image: product.image,
      sku: product.sku || '',
      gstSlab: product.gstSlab || 0,
    });
    setQuantities(prev => ({ ...prev, [product.id]: 0 }));
    toast.success(`${product.name} added to cart`);
  };

  const hasResults = results && (results.categories.length + results.products.length) > 0;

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

          {/* Products */}
          {results.products.length > 0 && (
            <section>
              <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-3">
                Products <span className="ml-1 text-primary">{results.products.length}</span>
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3">
                {results.products.map(product => {
                  if (product.isActive === false) return null;
                  const qty = quantities[product.id] || 0;
                  return (
                    <div key={product.id}
                      className={`relative rounded-xl border bg-white shadow-sm overflow-hidden flex flex-col ${
                        qty > 0 ? 'border-primary/60 ring-1 ring-primary/20' : 'border-border'
                      }`}>
                      {qty > 0 && (
                        <div className="absolute top-2 right-2 z-10 bg-primary text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center shadow">
                          {qty}
                        </div>
                      )}
                      <div className="aspect-square overflow-hidden bg-muted/20">
                        <img src={product.image || 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=300'}
                          alt={product.name} className="w-full h-full object-contain p-2" />
                      </div>
                      <div className="p-2.5 border-t bg-white flex flex-col flex-1">
                        <h3 className="text-xs sm:text-sm font-semibold leading-tight line-clamp-2 mb-1">{product.name}</h3>
                        {product.categoryName && (
                          <p className="text-[10px] text-muted-foreground mb-1">{product.categoryName}</p>
                        )}
                        {product.sku && (
                          <p className="text-[10px] font-mono text-muted-foreground mb-1">SKU: {product.sku}</p>
                        )}
                        <p className="text-xs font-bold text-primary mb-2">
                          ₹{(product.price || 0).toLocaleString('en-IN')}
                        </p>
                        {/* Qty stepper */}
                        <div className="flex items-center gap-1.5 mt-auto">
                          <button
                            onClick={() => handleQtyChange(product.id, -1)}
                            disabled={qty === 0}
                            className={`h-8 w-8 rounded-lg border flex items-center justify-center transition-colors flex-shrink-0 ${
                              qty === 0
                                ? 'border-border/40 text-muted-foreground/30 cursor-not-allowed bg-muted/30'
                                : 'border-border bg-white hover:border-primary/60 hover:bg-primary/5'
                            }`}
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <input
                            type="number"
                            min="0"
                            value={qty === 0 ? '' : qty}
                            placeholder="0"
                            onChange={(e) => {
                              const val = Math.max(0, parseInt(e.target.value, 10) || 0);
                              setQuantities(prev => ({ ...prev, [product.id]: val }));
                            }}
                            onFocus={(e) => e.target.select()}
                            className={`flex-1 min-w-0 h-8 text-center text-sm font-bold tabular-nums border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/40 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none ${
                              qty > 0 ? 'text-primary border-primary/40 bg-primary/5' : 'text-muted-foreground/50 border-border bg-white'
                            }`}
                          />
                          <button
                            onClick={() => handleQtyChange(product.id, 1)}
                            className="h-8 w-8 rounded-lg border border-border bg-white flex items-center justify-center hover:border-primary/60 hover:bg-primary/5 transition-colors flex-shrink-0"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                        <Button
                          size="sm"
                          className="w-full mt-2 h-8 text-xs"
                          disabled={qty === 0}
                          onClick={() => handleAddToCart(product)}
                        >
                          <ShoppingCart className="w-3 h-3 mr-1" />
                          Add to Cart
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}

// ============ SHOP VIEW (main page component) ============
export default function CategoriesPage() {
  const { user, logout, isLoading } = useApp();
  const router = useRouter();
  const [page, setPage] = useState('categories');
  const [selectedCategory, setSelectedCategory] = useState(null);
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
            onSelectCategory={(cat) => { setSelectedCategory(cat); setPage('products'); }}
          />
        );
      case 'categories':
        return (
          <CategoryPage onSelectCategory={(cat) => { setSelectedCategory(cat); setPage('products'); }} />
        );
      case 'products':
        return (
          selectedCategory && (
            <ProductPage
              category={selectedCategory}
              onBack={() => navigate('categories')}
            />
          )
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
        return <CategoryPage onSelectCategory={(cat) => { setSelectedCategory(cat); setPage('products'); }} />;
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
