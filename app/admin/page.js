'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import {
  ShoppingCart, Package, User, MapPin, Plus, Trash2, LogOut,
  LayoutDashboard, Users, ShoppingBag, Grid, AlertCircle, Edit,
  Upload, Download, CheckCircle, XCircle, FileSpreadsheet, Settings,
  EyeOff, RotateCcw, Clock, Menu, X
} from 'lucide-react';
import { useApp, api } from '@/app/providers';
import InstallPrompt from '@/components/install-prompt';

function UserAvatar({ user, size = 8 }) {
  const cls = `w-${size} h-${size} rounded-full object-cover flex-shrink-0`;
  const initials = (user?.name || user?.email || '?').charAt(0).toUpperCase();
  if (user?.photoURL) {
    return <img src={user.photoURL} alt={user.name || 'Admin'} className={cls} referrerPolicy="no-referrer" />;
  }
  return (
    <div className={`w-${size} h-${size} rounded-full bg-amber-100 flex items-center justify-center font-semibold text-amber-800 flex-shrink-0 text-sm`}>
      {initials}
    </div>
  );
}

export default function AdminPage() {
  const { user, logout, isLoading } = useApp();
  const router = useRouter();

  const [activeTab, setActiveTab] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [stats, setStats] = useState(null);
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  // Banner config state
  const [bannerConfig, setBannerConfig] = useState({ enabled: false, imageUrl: '', heading: '', subMessage: '' });
  const [bannerSaving, setBannerSaving] = useState(false);

  // Store config state (pricing & shipping)
  const [storeConfig, setStoreConfig] = useState(null);
  const [storeSaving, setStoreSaving] = useState(false);

  // Per-item action loading states
  const [deletingId, setDeletingId] = useState(null);
  const [archivingId, setArchivingId] = useState(null);
  const [restoringId, setRestoringId] = useState(null);
  // Modal save loading (category / product)
  const [modalSaving, setModalSaving] = useState(false);

  // Excel import refs and state
  const allFileRef = useRef(null);
  const [uploadLoading, setUploadLoading] = useState(false);
  const [showImportResults, setShowImportResults] = useState(false);
  const [importResults, setImportResults] = useState(null);

  // Add admin form
  const [showAddAdminModal, setShowAddAdminModal] = useState(false);
  const [addAdminForm, setAddAdminForm] = useState({ email: '', name: '', storeName: '', address: '' });
  const [addAdminLoading, setAddAdminLoading] = useState(false);
  const [userActionLoading, setUserActionLoading] = useState(null);

  // Modal states
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [showProductModal, setShowProductModal] = useState(false);
  const [showOrderDetailModal, setShowOrderDetailModal] = useState(false);
  const [showOrderHistoryModal, setShowOrderHistoryModal] = useState(false);
  const [historyOrder, setHistoryOrder] = useState(null);
  const [orderHistory, setOrderHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [editingProduct, setEditingProduct] = useState(null);
  const [selectedOrderDetail, setSelectedOrderDetail] = useState(null);

  // Order filter state (default: today)
  const todayStr = new Date().toISOString().slice(0, 10);
  const [orderDateFrom, setOrderDateFrom] = useState(todayStr);
  const [orderDateTo, setOrderDateTo] = useState(todayStr);
  const [orderStatusFilter, setOrderStatusFilter] = useState('all');
  const [ordersView, setOrdersView] = useState('list'); // 'list' | 'production'

  // Status change note modal
  const [showStatusNoteModal, setShowStatusNoteModal] = useState(false);
  const [pendingStatusChange, setPendingStatusChange] = useState(null); // { orderId, newStatus, order }
  const [statusNote, setStatusNote] = useState('');
  const [statusNoteLoading, setStatusNoteLoading] = useState(false);

  // Bulk order update (for confirmed orders)
  const [selectedOrderIds, setSelectedOrderIds] = useState(new Set());
  const [bulkStatus, setBulkStatus] = useState('');
  const [bulkUpdating, setBulkUpdating] = useState(false);

  // Form states
  const [categoryForm, setCategoryForm] = useState({ code: '', name: '', description: '', image: '' });
  const [productForm, setProductForm] = useState({
    code: '', name: '', description: '', image: '', categoryId: '', price: '', sku: '', gstSlab: '5'
  });

  // Auth guard
  useEffect(() => {
    if (!isLoading) {
      if (!user) { router.replace('/login'); return; }
      if (!user.isAdmin) { router.replace('/categories'); return; }
    }
  }, [user, isLoading, router]);

  useEffect(() => {
    if (user?.isAdmin) loadAdminData();
  }, [user]);

  useEffect(() => {
    setSelectedOrderIds(new Set());
    setBulkStatus('');
  }, [orderStatusFilter]);

  const loadAdminData = async () => {
    try {
      const [statsData, catsData, prodsData, ordersData, usersData, bannerData, storeData] = await Promise.all([
        api.get('/admin/stats'),
        api.get('/categories?all=true'),
        api.get('/products?all=true'),
        api.get('/orders?admin=true'),
        api.get('/users'),
        api.get('/configurations/promotionBanner'),
        api.get('/configurations/store-config'),
      ]);
      setStats(statsData);
      setCategories(Array.isArray(catsData) ? catsData : []);
      setProducts(Array.isArray(prodsData) ? prodsData : []);
      setOrders(Array.isArray(ordersData) ? ordersData : []);
      setUsers(Array.isArray(usersData) ? usersData : []);
      if (!bannerData.error) setBannerConfig(prev => ({ ...prev, ...bannerData }));
      if (!storeData.error) setStoreConfig(storeData);
    } catch {
      toast.error('Failed to load admin data');
    }
    setLoading(false);
  };

  const refreshCatalog = async () => {
    const [catsData, statsData] = await Promise.all([
      api.get('/categories?all=true'), api.get('/admin/stats')
    ]);
    setCategories(Array.isArray(catsData) ? catsData : []);
    setStats(statsData);
  };

  const refreshProducts = async () => {
    const [prodsData, statsData] = await Promise.all([api.get('/products?all=true'), api.get('/admin/stats')]);
    setProducts(Array.isArray(prodsData) ? prodsData : []);
    setStats(statsData);
  };


  const refreshUsers = async () => {
    const usersData = await api.get('/users');
    setUsers(Array.isArray(usersData) ? usersData : []);
  };

  // Archive: soft-disable with cascade (item hidden from shop, restorable)
  const handleArchive = async (type, id) => {
    setArchivingId(id);
    try {
      await api.put(`/${type}/${id}`, { isActive: false });
      toast.success('Archived — hidden from shop');
      if (type === 'categories') {
        setCategories(prev => prev.map(c => c.id === id ? { ...c, isActive: false } : c));
        setProducts(prev => prev.map(p => p.categoryId === id ? { ...p, isActive: false } : p));
      } else if (type === 'products') {
        setProducts(prev => prev.map(p => p.id === id ? { ...p, isActive: false } : p));
      }
    } catch { toast.error('Failed to archive'); }
    setArchivingId(null);
  };

  // Restore: re-enable with cascade
  const handleRestore = async (type, id) => {
    setRestoringId(id);
    try {
      await api.put(`/${type}/${id}`, { isActive: true });
      toast.success('Restored successfully');
      if (type === 'categories') {
        setCategories(prev => prev.map(c => c.id === id ? { ...c, isActive: true } : c));
        setProducts(prev => prev.map(p => p.categoryId === id ? { ...p, isActive: true } : p));
      } else if (type === 'products') {
        setProducts(prev => prev.map(p => p.id === id ? { ...p, isActive: true } : p));
      }
    } catch { toast.error('Failed to restore'); }
    setRestoringId(null);
  };

  // Hard delete: permanent, with cascade — cannot be undone
  const handleHardDelete = async (type, id) => {
    const label = type === 'categories' ? 'category AND all its products' : 'product';
    if (!confirm(`PERMANENTLY DELETE this ${label}?\n\nThis cannot be undone!`)) return;
    setDeletingId(id);
    try {
      await api.delete(`/${type}/${id}`);
      toast.success('Permanently deleted');
      if (type === 'categories') {
        setCategories(prev => prev.filter(c => c.id !== id));
        setProducts(prev => prev.filter(p => p.categoryId !== id));
      } else if (type === 'products') {
        setProducts(prev => prev.filter(p => p.id !== id));
      }
    } catch { toast.error('Failed to delete'); }
    setDeletingId(null);
  };

  const executeStatusChange = async (orderId, newStatus, note) => {
    try {
      await api.put(`/orders/${orderId}`, { status: newStatus, ...(note ? { note } : {}) });
      setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status: newStatus } : o));
      toast.success('Order updated');
    } catch { toast.error('Failed to update order'); }
  };

  const handleUpdateOrder = (orderId, status) => {
    if (status === 'confirmed' || status === 'cancelled') {
      const order = orders.find(o => o.id === orderId);
      setPendingStatusChange({ orderId, newStatus: status, order });
      setStatusNote('');
      setShowStatusNoteModal(true);
      return;
    }
    executeStatusChange(orderId, status);
  };

  const confirmStatusChange = async () => {
    if (!pendingStatusChange) return;
    setStatusNoteLoading(true);
    await executeStatusChange(pendingStatusChange.orderId, pendingStatusChange.newStatus, statusNote.trim() || undefined);
    setStatusNoteLoading(false);
    setShowStatusNoteModal(false);
    setPendingStatusChange(null);
    setStatusNote('');
  };

  const handleBulkUpdate = async () => {
    if (!bulkStatus || selectedOrderIds.size === 0) return;
    setBulkUpdating(true);
    try {
      await Promise.all([...selectedOrderIds].map(id =>
        api.put(`/orders/${id}`, { status: bulkStatus })
      ));
      setOrders(prev => prev.map(o => selectedOrderIds.has(o.id) ? { ...o, status: bulkStatus } : o));
      toast.success(`${selectedOrderIds.size} order${selectedOrderIds.size !== 1 ? 's' : ''} updated to "${bulkStatus}"`);
      setSelectedOrderIds(new Set());
      setBulkStatus('');
    } catch { toast.error('Failed to bulk update orders'); }
    setBulkUpdating(false);
  };

  const handleDeleteOrder = async (order) => {
    if (!confirm(`Permanently delete order ${order.orderNumber}?\n\nThis will also delete all status history. This cannot be undone.`)) return;
    try {
      await api.delete(`/orders/${order.id}`);
      setOrders(prev => prev.filter(o => o.id !== order.id));
      toast.success('Order deleted');
    } catch { toast.error('Failed to delete order'); }
  };

  const handleViewHistory = async (order, e) => {
    e?.stopPropagation();
    setHistoryOrder(order);
    setShowOrderHistoryModal(true);
    setLoadingHistory(true);
    try {
      const result = await api.get(`/orders/${order.id}/history`);
      setOrderHistory(Array.isArray(result) ? result : []);
    } catch {
      toast.error('Failed to load history');
      setOrderHistory([]);
    }
    setLoadingHistory(false);
  };

  const handleMakeAdmin = async (targetUser, makeAdmin) => {
    if (!confirm(`Are you sure you want to ${makeAdmin ? 'make this user an admin' : 'revoke admin access'}?`)) return;
    try {
      const result = await api.put(`/users/${targetUser.id}`, { isAdmin: makeAdmin });
      if (result.error) { toast.error(result.error); return; }
      toast.success(makeAdmin ? `${targetUser.name || targetUser.email} is now an admin` : 'Admin access revoked');
      refreshUsers();
    } catch { toast.error('Failed to update user'); }
  };

  const handleApproveUser = async (userId, status) => {
    setUserActionLoading(userId);
    try {
      const result = await api.put(`/users/${userId}`, { status });
      if (result.error) { toast.error(result.error); return; }
      toast.success(status === 'approved' ? 'User approved — they can now place orders' : 'User rejected');
      refreshUsers();
    } catch { toast.error('Failed to update user'); }
    setUserActionLoading(null);
  };

  const handleAddAdminByEmail = async () => {
    const email = addAdminForm.email.trim().toLowerCase();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { toast.error('Enter a valid email address'); return; }
    if (!addAdminForm.name.trim()) { toast.error('Name is required'); return; }
    setAddAdminLoading(true);
    try {
      const result = await api.post('/users', {
        email,
        name: addAdminForm.name.trim() || undefined,
        storeName: addAdminForm.storeName.trim() || undefined,
        address: addAdminForm.address.trim() || undefined,
      });
      if (result.error) {
        toast.error(result.error);
      } else {
        toast.success(`${result.user?.name || email} is now an admin`);
        setShowAddAdminModal(false);
        setAddAdminForm({ email: '', name: '', storeName: '', address: '' });
        refreshUsers();
      }
    } catch { toast.error('Failed to add admin'); }
    setAddAdminLoading(false);
  };

  const openCategoryModal = (category = null) => {
    setEditingCategory(category);
    setCategoryForm(category ? { code: category.code || '', name: category.name, description: category.description || '', image: category.image || '' } : { code: '', name: '', description: '', image: '' });
    setShowCategoryModal(true);
  };

  const saveCategory = async () => {
    if (!categoryForm.code?.trim()) { toast.error('Code is required'); return; }
    if (!categoryForm.name) { toast.error('Category name is required'); return; }
    setModalSaving(true);
    try {
      const result = editingCategory
        ? await api.put(`/categories/${editingCategory.id}`, categoryForm)
        : await api.post('/categories', categoryForm);
      if (result?.error) { toast.error(result.error); setModalSaving(false); return; }
      toast.success(editingCategory ? 'Category updated' : 'Category created');
      setShowCategoryModal(false);
      refreshCatalog();
    } catch { toast.error('Failed to save category'); }
    setModalSaving(false);
  };

  const openProductModal = (product = null) => {
    setEditingProduct(product);
    if (product) {
      setProductForm({
        code: product.code || '', name: product.name, description: product.description || '',
        image: product.image || '', categoryId: product.categoryId || '',
        price: product.price !== undefined && product.price !== null ? String(product.price) : '',
        sku: product.sku || '',
        gstSlab: product.gstSlab !== undefined && product.gstSlab !== null ? String(product.gstSlab) : '5',
      });
    } else {
      setProductForm({ code: '', name: '', description: '', image: '', categoryId: '', price: '', sku: '', gstSlab: '5' });
    }
    setShowProductModal(true);
  };

  const saveProduct = async () => {
    if (!productForm.code?.trim()) { toast.error('Product code is required'); return; }
    if (!productForm.name || !productForm.categoryId) { toast.error('Name and category are required'); return; }
    if (productForm.price === '' || productForm.price === null || productForm.price === undefined) {
      toast.error('Price is required'); return;
    }
    const gstSlabNum = Number(productForm.gstSlab);
    if (![0, 5, 12, 18].includes(gstSlabNum)) { toast.error('GST slab must be 0%, 5%, 12%, or 18%'); return; }
    setModalSaving(true);
    try {
      const payload = {
        code: productForm.code.trim().toUpperCase(),
        name: productForm.name,
        description: productForm.description,
        image: productForm.image,
        categoryId: productForm.categoryId,
        price: Number(productForm.price),
        gstSlab: gstSlabNum,
        sku: productForm.sku || ''
      };
      const result = editingProduct
        ? await api.put(`/products/${editingProduct.id}`, payload)
        : await api.post('/products', payload);
      if (result?.error) { toast.error(result.error); setModalSaving(false); return; }
      toast.success(editingProduct ? 'Product updated' : 'Product created');
      setShowProductModal(false);
      refreshProducts();
    } catch { toast.error('Failed to save product'); }
    setModalSaving(false);
  };

  const handleExcelUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // reset so same file can be re-uploaded
    if (!file) return;

    const allowed = ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.ms-excel', 'text/csv'];
    if (!allowed.includes(file.type) && !file.name.match(/\.(xlsx|xls|csv)$/i)) {
      toast.error('Please upload an Excel (.xlsx, .xls) or CSV file');
      return;
    }

    setUploadLoading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const result = await api.upload('/import', fd);

      if (result.error) {
        toast.error(result.error);
      } else {
        setImportResults({ ...result, type: 'catalog' });
        setShowImportResults(true);
        if (result.created > 0 || result.updated > 0) {
          refreshCatalog();
          refreshProducts();
        }
      }
    } catch {
      toast.error('Upload failed. Please try again.');
    }
    setUploadLoading(false);
  };

  const downloadExport = async () => {
    try {
      const token = localStorage.getItem('b2b_token');
      const res = await fetch(`/api/export`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        toast.error(err.error || 'Export failed');
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `catalog_export.xlsx`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      toast.error('Failed to download export');
    }
  };

  const downloadOrderExport = async () => {
    try {
      const token = localStorage.getItem('b2b_token');
      const params = new URLSearchParams();
      if (orderDateFrom) params.set('from', orderDateFrom);
      if (orderDateTo) params.set('to', orderDateTo);
      if (orderStatusFilter && orderStatusFilter !== 'all') params.set('status', orderStatusFilter);
      const res = await fetch(`/api/export-orders?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        toast.error(err.error || 'Export failed');
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `orders_${orderDateFrom || 'all'}.xlsx`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      toast.error('Failed to download order export');
    }
  };

  const downloadProductionExport = async () => {
    try {
      const token = localStorage.getItem('b2b_token');
      const params = new URLSearchParams();
      if (orderDateFrom) params.set('from', orderDateFrom);
      if (orderDateTo) params.set('to', orderDateTo);
      if (orderStatusFilter && orderStatusFilter !== 'all') params.set('status', orderStatusFilter);
      const res = await fetch(`/api/export-production?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        toast.error(err.error || 'Export failed');
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `production_${orderDateFrom || 'all'}.xlsx`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      toast.error('Failed to download production export');
    }
  };

  const isValidImageUrl = (url) => !url || (url.startsWith('https://') && url.length > 10);

  const saveBannerConfig = async () => {
    if (!isValidImageUrl(bannerConfig.imageUrl)) {
      toast.error('Image URL must be a valid HTTPS URL');
      return;
    }
    setBannerSaving(true);
    try {
      const result = await api.put('/configurations/promotionBanner', bannerConfig);
      if (result.error) { toast.error(result.error); return; }
      setBannerConfig(prev => ({ ...prev, ...result }));
      toast.success('Banner updated');
    } catch { toast.error('Failed to save banner'); }
    setBannerSaving(false);
  };

  const saveStoreConfig = async () => {
    // Normalize all numeric fields (inputs store raw strings while typing)
    const n = (val, fallback = 0) => { const p = parseFloat(val); return isNaN(p) ? fallback : p; };
    const normalized = {
      ...storeConfig,
      shipping: {
        ...storeConfig.shipping,
        defaultFee: n(storeConfig.shipping.defaultFee),
        freeShippingThreshold: n(storeConfig.shipping.freeShippingThreshold),
        zones: storeConfig.shipping.zones.map(z => ({
          ...z, fee: n(z.fee), minDays: Math.max(1, n(z.minDays, 1)), maxDays: Math.max(1, n(z.maxDays, 1)),
        })),
      },
      discount: {
        ...storeConfig.discount,
        value: n(storeConfig.discount.value),
        minOrderAmount: n(storeConfig.discount.minOrderAmount),
        maxDiscountAmount: n(storeConfig.discount.maxDiscountAmount),
      },
      shippingDiscount: { ...storeConfig.shippingDiscount, value: n(storeConfig.shippingDiscount.value) },
    };

    // Validate
    if (normalized.discount.enabled) {
      if (normalized.discount.type === 'percentage' && (normalized.discount.value < 0 || normalized.discount.value > 100)) {
        toast.error('Discount percentage must be between 0-100'); return;
      }
      if (normalized.discount.type === 'fixed' && normalized.discount.value < 0) {
        toast.error('Discount amount cannot be negative'); return;
      }
    }

    setStoreSaving(true);
    try {
      const result = await api.put('/configurations/store-config', normalized);
      if (result.error) {
        toast.error(result.error);
        setStoreSaving(false);
        return;
      }
      setStoreConfig(result);
      toast.success('Store configuration updated successfully');
    } catch (err) {
      toast.error('Failed to save store configuration');
    }
    setStoreSaving(false);
  };

  const getStatusColor = (status) => {
    const map = { pending: 'bg-yellow-100 text-yellow-800', confirmed: 'bg-amber-100 text-amber-800',
      shipped: 'bg-blue-100 text-blue-800', delivered: 'bg-green-100 text-green-800',
      cancelled: 'bg-red-100 text-red-800' };
    return map[status] || 'bg-gray-100 text-gray-800';
  };

  const handleLogout = () => { logout(); router.replace('/login'); };

  if (isLoading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  if (!user.isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-muted/30">
        <Card className="p-8 text-center max-w-sm">
          <AlertCircle className="w-12 h-12 text-destructive mx-auto mb-4" />
          <h2 className="text-xl font-bold mb-2">Access Denied</h2>
          <p className="text-muted-foreground mb-4">You don't have permission to access the admin panel.</p>
          <Button onClick={() => router.replace('/categories')}>Go to Shop</Button>
        </Card>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  const navItems = [
    { value: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-5 h-5" /> },
    { value: 'categories', label: 'Categories', icon: <Grid className="w-5 h-5" /> },
    { value: 'products', label: 'Products', icon: <Package className="w-5 h-5" /> },
    { value: 'orders', label: 'Orders', icon: <ShoppingBag className="w-5 h-5" /> },
    { value: 'users', label: 'Customers', icon: <Users className="w-5 h-5" /> },
    { value: 'settings', label: 'Settings', icon: <Settings className="w-5 h-5" /> },
  ];

  return (
    <div className="min-h-screen bg-muted/30">
      {/* Sidebar Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-40"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Slide-out Sidebar */}
      <div className={`fixed top-0 left-0 h-full w-64 bg-white shadow-xl z-50 flex flex-col transform transition-transform duration-300 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        {/* Sidebar Header */}
        <div className="flex items-center justify-between px-4 py-4 border-b">
          <div className="flex items-center gap-2">
            <img src="/logo.jpg" alt="UBCL Logo" className="w-8 h-8 rounded-lg object-contain" />
            <span className="font-bold text-sm">Admin Panel</span>
          </div>
          <button onClick={() => setSidebarOpen(false)} className="p-1 rounded hover:bg-muted">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Nav Items */}
        <nav className="flex-1 overflow-y-auto py-3">
          {navItems.map(item => (
            <button
              key={item.value}
              onClick={() => { setActiveTab(item.value); setSidebarOpen(false); }}
              className={`w-full flex items-center gap-3 px-4 py-3 text-left text-sm font-medium transition-colors hover:bg-muted/60 ${activeTab === item.value ? 'text-amber-700 bg-amber-50 border-r-2 border-amber-600' : 'text-foreground'}`}
            >
              <span className={activeTab === item.value ? 'text-amber-700' : 'text-muted-foreground'}>{item.icon}</span>
              {item.label}
            </button>
          ))}
        </nav>

        {/* Sidebar Footer */}
        <div className="border-t p-4 space-y-2">
          <button
            onClick={() => { router.push('/categories'); setSidebarOpen(false); }}
            className="w-full flex items-center gap-3 px-2 py-2 text-sm text-foreground rounded hover:bg-muted/60"
          >
            <ShoppingCart className="w-4 h-4 text-muted-foreground" /> View Shop
          </button>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-2 py-2 text-sm text-foreground rounded hover:bg-muted/60"
          >
            <LogOut className="w-4 h-4 text-muted-foreground" /> Logout
          </button>
        </div>
      </div>

      {/* Admin Header */}
      <header className="bg-white border-b sticky top-0 z-30">
        <div className="container mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="p-2 rounded-lg hover:bg-muted transition-colors"
              title="Menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <img src="/logo.jpg" alt="UBCL Logo" className="w-8 h-8 rounded-lg object-contain" />
            <div>
              <h1 className="font-bold text-sm leading-tight">
                {navItems.find(n => n.value === activeTab)?.label || 'Admin Panel'}
              </h1>
              <p className="text-xs text-muted-foreground">UBCL · {user?.name || user?.email}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => router.push('/categories')} title="View Shop">
              <ShoppingCart className="w-4 h-4" />
            </Button>
            <UserAvatar user={user} size={8} />
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-6">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="hidden" />

          {/* Dashboard */}
          <TabsContent value="dashboard">
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
              {[
                { label: 'Categories', value: stats?.totalCategories || 0, icon: <Grid className="w-6 h-6" style={{color:'#AA7418'}} />, bg: 'bg-amber-100' },
                { label: 'Products', value: stats?.totalProducts || 0, icon: <Package className="w-6 h-6 text-green-600" />, bg: 'bg-green-100' },
                { label: 'Orders', value: stats?.totalOrders || 0, icon: <ShoppingBag className="w-6 h-6" style={{color:'#AA7418'}} />, bg: 'bg-amber-100' },
                { label: 'Customers', value: stats?.totalUsers || 0, icon: <Users className="w-6 h-6 text-orange-600" />, bg: 'bg-orange-100' },
              ].map(({ label, value, icon, bg }) => (
                <Card key={label} className="p-6">
                  <div className="flex items-center gap-4">
                    <div className={`w-12 h-12 ${bg} rounded-lg flex items-center justify-center`}>{icon}</div>
                    <div><p className="text-2xl font-bold">{value}</p><p className="text-sm text-muted-foreground">{label}</p></div>
                  </div>
                </Card>
              ))}
            </div>
            <Card className="p-6">
              <h3 className="font-semibold mb-4">Recent Orders</h3>
              {!stats?.recentOrders?.length ? (
                <p className="text-muted-foreground text-center py-8">No orders yet</p>
              ) : (
                <div className="space-y-3">
                  {stats.recentOrders.map(order => (
                    <div key={order.id} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                      <div>
                        <p className="font-medium">{order.orderNumber}</p>
                        <p className="text-sm text-muted-foreground">{order.customerDetails?.name || 'Customer'}</p>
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
            <Card className="p-4 sm:p-6 overflow-hidden">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
                <h3 className="font-semibold shrink-0">Categories</h3>
                <Button size="sm" className="shrink-0" onClick={() => openCategoryModal()}>
                  <Plus className="w-4 h-4 shrink-0" />
                  <span className="ml-1.5">Add</span>
                </Button>
              </div>
              {/* Active categories */}
              <div className="space-y-4">
                {categories.filter(c => c.isActive !== false).map(cat => (
                  <div key={cat.id} className="border rounded-lg p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <img src={cat.image || 'https://via.placeholder.com/48'} alt={cat.name} className="w-12 h-12 rounded-lg object-cover" />
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="font-medium">{cat.name}</h4>
                            {cat.code && <Badge variant="outline" className="text-[10px] px-1.5 py-0 font-mono text-muted-foreground">{cat.code}</Badge>}
                          </div>
                          <p className="text-sm text-muted-foreground">{cat.description}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <Button variant="ghost" size="icon" title="Edit" onClick={() => openCategoryModal(cat)}><Edit className="w-4 h-4" /></Button>
                        <Button variant="ghost" size="icon" title="Archive" onClick={() => handleArchive('categories', cat.id)} disabled={archivingId === cat.id}>
                          {archivingId === cat.id ? <div className="w-4 h-4 border-2 border-muted-foreground border-t-transparent rounded-full animate-spin" /> : <EyeOff className="w-4 h-4 text-muted-foreground" />}
                        </Button>
                        <Button variant="ghost" size="icon" title="Permanently delete" onClick={() => handleHardDelete('categories', cat.id)} disabled={deletingId === cat.id}>
                          {deletingId === cat.id ? <div className="w-4 h-4 border-2 border-destructive border-t-transparent rounded-full animate-spin" /> : <Trash2 className="w-4 h-4 text-destructive" />}
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Archived items section */}
              {categories.some(c => c.isActive === false) && (
                <div className="mt-6 border-t pt-4">
                  <p className="text-sm font-medium text-muted-foreground flex items-center gap-2 mb-3">
                    <EyeOff className="w-4 h-4" />
                    Archived
                    <Badge variant="secondary" className="text-xs">
                      {categories.filter(c => c.isActive === false).length}
                    </Badge>
                  </p>
                  <div className="space-y-2">
                    {categories.filter(c => c.isActive === false).map(cat => (
                      <div key={cat.id} className="flex items-center justify-between p-3 border rounded-lg bg-muted/30 opacity-70">
                        <div className="flex items-center gap-2 min-w-0">
                          <img src={cat.image || 'https://via.placeholder.com/32'} alt={cat.name} className="w-8 h-8 rounded object-cover grayscale flex-shrink-0" />
                          <div className="min-w-0">
                            <span className="text-sm font-medium text-muted-foreground truncate">{cat.name}</span>
                            {cat.code && <Badge variant="outline" className="ml-1 text-[10px] font-mono">{cat.code}</Badge>}
                            <Badge variant="secondary" className="ml-1 text-[10px]">Category</Badge>
                          </div>
                        </div>
                        <div className="flex items-center gap-1 flex-shrink-0 ml-2">
                          <Button variant="ghost" size="sm" className="h-8 text-xs" onClick={() => handleRestore('categories', cat.id)} disabled={restoringId === cat.id}>
                            {restoringId === cat.id ? <span className="inline-block w-3 h-3 border border-primary border-t-transparent rounded-full animate-spin mr-1" /> : <RotateCcw className="w-3 h-3 mr-1" />}
                            Restore
                          </Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleHardDelete('categories', cat.id)} disabled={deletingId === cat.id}>
                            {deletingId === cat.id ? <span className="inline-block w-3 h-3 border border-destructive border-t-transparent rounded-full animate-spin" /> : <Trash2 className="w-3 h-3 text-destructive" />}
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </Card>
          </TabsContent>

          {/* Products */}
          <TabsContent value="products">
            <Card className="p-4 sm:p-6 overflow-hidden">
              <div className="flex items-center justify-between gap-2 mb-4">
                <h3 className="font-semibold shrink-0">Products ({products.filter(p => p.isActive !== false).length})</h3>
                <div className="flex items-center gap-1 sm:gap-1.5">
                  <Button variant="outline" size="icon" className="h-8 w-8 shrink-0" onClick={downloadExport} title="Download All (Excel)">
                    <Download className="w-4 h-4" />
                  </Button>
                  <Button variant="outline" size="icon" className="h-8 w-8 shrink-0" onClick={() => allFileRef.current?.click()} disabled={uploadLoading} title="Upload All (Excel)">
                    <Upload className="w-4 h-4" />
                  </Button>
                  <span className="w-px h-5 bg-border shrink-0" />
                  <Button size="sm" className="shrink-0" onClick={() => openProductModal()}>
                    <Plus className="w-4 h-4 shrink-0" />
                    <span className="ml-1.5">Add</span>
                  </Button>
                </div>
              </div>
              <input type="file" ref={allFileRef} accept=".xlsx,.xls,.csv" className="hidden"
                onChange={handleExcelUpload} />
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left py-3 px-2">Product</th>
                      <th className="text-left py-3 px-2 hidden sm:table-cell">Category</th>
                      <th className="text-left py-3 px-2">Price</th>
                      <th className="text-left py-3 px-2 hidden sm:table-cell">SKU</th>
                      <th className="text-left py-3 px-2">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {products.filter(p => p.isActive !== false).map(product => (
                      <tr key={product.id} className="border-b hover:bg-muted/50">
                        <td className="py-3 px-2">
                          <div className="flex items-center gap-3">
                            <img src={product.image || 'https://via.placeholder.com/40'} alt={product.name} className="w-10 h-10 rounded object-cover" />
                            <div>
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="font-medium text-sm">{product.name}</span>
                                {product.code && <span className="text-[10px] font-mono text-muted-foreground bg-muted px-1 rounded">{product.code}</span>}
                              </div>
                              <p className="text-xs text-muted-foreground line-clamp-1">{product.description}</p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-2 hidden sm:table-cell"><span className="text-sm">{categories.find(c => c.id === product.categoryId)?.name || 'N/A'}</span></td>
                        <td className="py-3 px-2">
                          <div>
                            <span className="text-sm font-medium">{product.price !== undefined && product.price !== null ? `₹${product.price}` : '—'}</span>
                            {product.gstSlab !== undefined && product.gstSlab !== null && (
                              <span className="ml-1 text-[10px] bg-amber-100 text-amber-800 px-1 rounded font-medium">GST {product.gstSlab}%</span>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-2 hidden sm:table-cell"><span className="text-xs font-mono text-muted-foreground">{product.sku || '—'}</span></td>
                        <td className="py-3 px-2">
                          <div className="flex items-center gap-1">
                            <Button variant="ghost" size="icon" title="Edit" onClick={() => openProductModal(product)}><Edit className="w-4 h-4" /></Button>
                            <Button variant="ghost" size="icon" title="Archive" onClick={() => handleArchive('products', product.id)} disabled={archivingId === product.id}>
                              {archivingId === product.id ? <div className="w-4 h-4 border-2 border-muted-foreground border-t-transparent rounded-full animate-spin" /> : <EyeOff className="w-4 h-4 text-muted-foreground" />}
                            </Button>
                            <Button variant="ghost" size="icon" title="Permanently delete" onClick={() => handleHardDelete('products', product.id)} disabled={deletingId === product.id}>
                              {deletingId === product.id ? <div className="w-4 h-4 border-2 border-destructive border-t-transparent rounded-full animate-spin" /> : <Trash2 className="w-4 h-4 text-destructive" />}
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Archived products section */}
              {products.some(p => p.isActive === false) && (
                <div className="mt-6 border-t pt-4">
                  <p className="text-sm font-medium text-muted-foreground flex items-center gap-2 mb-3">
                    <EyeOff className="w-4 h-4" />
                    Archived Products
                    <Badge variant="secondary" className="text-xs">{products.filter(p => p.isActive === false).length}</Badge>
                  </p>
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <tbody>
                        {products.filter(p => p.isActive === false).map(product => (
                          <tr key={product.id} className="border-b last:border-0 opacity-60 hover:opacity-80">
                            <td className="py-2 px-2">
                              <div className="flex items-center gap-2">
                                <img src={product.image || 'https://via.placeholder.com/32'} alt={product.name} className="w-8 h-8 rounded object-cover grayscale flex-shrink-0" />
                                <div>
                                  <span className="text-sm font-medium text-muted-foreground">{product.name}</span>
                                  {product.code && <span className="ml-1 text-[10px] font-mono text-muted-foreground bg-muted px-1 rounded">{product.code}</span>}
                                </div>
                              </div>
                            </td>
                            <td className="py-2 px-2 text-sm text-muted-foreground">{categories.find(c => c.id === product.categoryId)?.name || 'N/A'}</td>
                            <td className="py-2 px-2">
                              <div className="flex items-center gap-1">
                                <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => handleRestore('products', product.id)} disabled={restoringId === product.id}>
                                  {restoringId === product.id ? <span className="inline-block w-3 h-3 border border-primary border-t-transparent rounded-full animate-spin mr-1" /> : <RotateCcw className="w-3 h-3 mr-1" />}
                                  Restore
                                </Button>
                                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleHardDelete('products', product.id)} disabled={deletingId === product.id}>
                                  {deletingId === product.id ? <span className="inline-block w-3 h-3 border border-destructive border-t-transparent rounded-full animate-spin" /> : <Trash2 className="w-3 h-3 text-destructive" />}
                                </Button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </Card>
          </TabsContent>

          {/* Orders */}
          <TabsContent value="orders">
            {/* Filters row */}
            <Card className="p-3 sm:p-4 mb-3">
              <div className="flex flex-wrap gap-2 items-end">
                <div className="flex flex-col gap-1 min-w-0">
                  <Label className="text-xs">From</Label>
                  <Input type="date" className="h-9 text-sm w-36" value={orderDateFrom} onChange={e => setOrderDateFrom(e.target.value)} />
                </div>
                <div className="flex flex-col gap-1 min-w-0">
                  <Label className="text-xs">To</Label>
                  <Input type="date" className="h-9 text-sm w-36" value={orderDateTo} onChange={e => setOrderDateTo(e.target.value)} />
                </div>
                <div className="flex flex-col gap-1 min-w-0">
                  <Label className="text-xs">Status</Label>
                  <Select value={orderStatusFilter} onValueChange={setOrderStatusFilter}>
                    <SelectTrigger className="h-9 text-sm w-32"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All</SelectItem>
                      <SelectItem value="pending">Pending</SelectItem>
                      <SelectItem value="confirmed">Confirmed</SelectItem>
                      <SelectItem value="shipped">Shipped</SelectItem>
                      <SelectItem value="delivered">Delivered</SelectItem>
                      <SelectItem value="cancelled">Cancelled</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Button size="sm" className="h-9" variant="outline" onClick={() => { setOrderDateFrom(todayStr); setOrderDateTo(todayStr); setOrderStatusFilter('all'); }}>Today</Button>
                <Button size="sm" className="h-9" variant="outline" onClick={() => { setOrderDateFrom(''); setOrderDateTo(''); setOrderStatusFilter('all'); }}>All Time</Button>
                <div className="flex-1" />
                <Button size="sm" className="h-9 gap-1.5" variant="outline"
                  onClick={ordersView === 'production' ? downloadProductionExport : downloadOrderExport}>
                  <Download className="w-4 h-4" />
                  {ordersView === 'production' ? 'Export Production' : 'Export Orders'}
                </Button>
              </div>
            </Card>

            {/* Sub-view toggle */}
            <div className="flex items-center gap-2 mb-3">
              <Button size="sm" variant={ordersView === 'list' ? 'default' : 'outline'} onClick={() => setOrdersView('list')}>Orders List</Button>
              <Button size="sm" variant={ordersView === 'production' ? 'default' : 'outline'} onClick={() => setOrdersView('production')}>Production Sheet</Button>
            </div>

            {(() => {
              // Filter orders
              const filtered = orders.filter(o => {
                if (orderDateFrom) {
                  const from = new Date(orderDateFrom); from.setHours(0,0,0,0);
                  if (new Date(o.createdAt) < from) return false;
                }
                if (orderDateTo) {
                  const to = new Date(orderDateTo); to.setHours(23,59,59,999);
                  if (new Date(o.createdAt) > to) return false;
                }
                if (orderStatusFilter !== 'all' && o.status !== orderStatusFilter) return false;
                return true;
              });

              if (ordersView === 'production') {
                // Consolidate by category
                const productMap = new Map(products.map(p => [p.id, p]));
                const categoryMap = new Map(categories.map(c => [c.id, c]));
                const byCategory = new Map();
                filtered.forEach(o => {
                  (o.items || []).forEach(item => {
                    const product = productMap.get(item.productId);
                    const catId = product?.categoryId;
                    const catName = (catId && categoryMap.get(catId)?.name) || item.categoryName || 'Uncategorized';
                    if (!byCategory.has(catName)) byCategory.set(catName, new Map());
                    const catItems = byCategory.get(catName);
                    const key = item.productId || item.productName;
                    if (!catItems.has(key)) catItems.set(key, { name: item.productName, sku: item.sku || '', image: item.image || '', qty: 0 });
                    catItems.get(key).qty += (item.quantity || 1);
                  });
                });
                // Sort categories by original order
                const catOrder = categories.map(c => c.name);
                const sortedCats = [...byCategory.keys()].sort((a, b) => {
                  const ai = catOrder.indexOf(a), bi = catOrder.indexOf(b);
                  if (ai === -1 && bi === -1) return a.localeCompare(b);
                  if (ai === -1) return 1; if (bi === -1) return -1;
                  return ai - bi;
                });
                const totalItems = [...byCategory.values()].reduce((s, m) => s + m.size, 0);
                const totalUnits = [...byCategory.values()].reduce((s, m) => s + [...m.values()].reduce((ss, i) => ss + i.qty, 0), 0);

                return (
                  <Card className="p-4">
                    <h3 className="font-semibold mb-4">Production Sheet — {filtered.length} order{filtered.length !== 1 ? 's' : ''}</h3>
                    {byCategory.size === 0 ? (
                      <p className="text-muted-foreground text-center py-8">No items in selected date range</p>
                    ) : (
                      <div className="space-y-6">
                        {sortedCats.map(catName => {
                          const catItems = [...byCategory.get(catName).values()].sort((a, b) => b.qty - a.qty);
                          const catTotal = catItems.reduce((s, i) => s + i.qty, 0);
                          return (
                            <div key={catName}>
                              <div className="flex items-center justify-between mb-2 pb-1 border-b-2" style={{borderColor: '#AA7418'}}>
                                <h4 className="font-bold text-sm" style={{color: '#AA7418'}}>{catName}</h4>
                                <span className="text-xs text-muted-foreground">{catItems.length} SKUs · {catTotal} units</span>
                              </div>
                              <div className="space-y-1.5">
                                {catItems.map((item, idx) => (
                                  <div key={idx} className="flex items-center gap-3 py-2 px-3 rounded-lg hover:bg-muted/50">
                                    <div className="flex-1 min-w-0">
                                      <p className="font-medium text-sm">{item.name}</p>
                                      {item.sku && <p className="text-xs font-mono text-muted-foreground">{item.sku}</p>}
                                    </div>
                                    <div className="text-right flex-shrink-0 min-w-[3rem]">
                                      <p className="text-xl font-bold">{item.qty}</p>
                                      <p className="text-xs text-muted-foreground">units</p>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          );
                        })}
                        <div className="pt-3 border-t-2 text-sm text-muted-foreground flex justify-between font-medium">
                          <span>Total SKUs: {totalItems}</span>
                          <span>Total Units: {totalUnits}</span>
                        </div>
                      </div>
                    )}
                  </Card>
                );
              }

              return (
                <Card className="p-4 sm:p-6">
                  <div className="flex items-center gap-3 mb-4">
                    {orderStatusFilter === 'confirmed' && filtered.length > 0 && (
                      <input
                        type="checkbox"
                        className="h-4 w-4 rounded border-gray-300 accent-amber-600 flex-shrink-0"
                        checked={selectedOrderIds.size === filtered.length}
                        onChange={(e) => {
                          if (e.target.checked) setSelectedOrderIds(new Set(filtered.map(o => o.id)));
                          else setSelectedOrderIds(new Set());
                        }}
                      />
                    )}
                    <h3 className="font-semibold flex-1">Orders ({filtered.length})</h3>
                  </div>

                  {orderStatusFilter === 'confirmed' && selectedOrderIds.size > 0 && (
                    <div className="flex items-center gap-2 p-3 mb-3 bg-amber-50 border border-amber-200 rounded-lg flex-wrap">
                      <span className="text-sm font-medium text-amber-800">
                        {selectedOrderIds.size} order{selectedOrderIds.size !== 1 ? 's' : ''} selected
                      </span>
                      <div className="flex-1" />
                      <Select value={bulkStatus} onValueChange={setBulkStatus}>
                        <SelectTrigger className="w-40 h-8 text-xs">
                          <SelectValue placeholder="Change status to…" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="shipped">Shipped</SelectItem>
                          <SelectItem value="delivered">Delivered</SelectItem>
                          <SelectItem value="cancelled">Cancelled</SelectItem>
                        </SelectContent>
                      </Select>
                      <Button size="sm" className="h-8" onClick={handleBulkUpdate} disabled={!bulkStatus || bulkUpdating}>
                        {bulkUpdating ? 'Updating…' : 'Apply'}
                      </Button>
                      <Button size="sm" variant="ghost" className="h-8 text-muted-foreground" onClick={() => setSelectedOrderIds(new Set())}>
                        Clear
                      </Button>
                    </div>
                  )}

                  {filtered.length === 0 ? (
                    <p className="text-muted-foreground text-center py-8">No orders found</p>
                  ) : (
                    <div className="space-y-3">
                      {filtered.map(order => (
                        <div key={order.id} className="border rounded-lg p-3 sm:p-4 hover:shadow-md transition-shadow">
                          <div className="flex items-start gap-2">
                            {orderStatusFilter === 'confirmed' && (
                              <input
                                type="checkbox"
                                className="mt-1 h-4 w-4 rounded border-gray-300 accent-amber-600 flex-shrink-0"
                                checked={selectedOrderIds.has(order.id)}
                                onChange={(e) => {
                                  setSelectedOrderIds(prev => {
                                    const next = new Set(prev);
                                    if (e.target.checked) next.add(order.id);
                                    else next.delete(order.id);
                                    return next;
                                  });
                                }}
                              />
                            )}
                            <div className="flex-1 min-w-0">
                              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-2">
                                <div className="cursor-pointer" onClick={() => { setSelectedOrderDetail(order); setShowOrderDetailModal(true); }}>
                                  <p className="font-semibold text-primary hover:underline text-sm">{order.orderNumber}</p>
                                  <p className="text-xs text-muted-foreground">{new Date(order.createdAt).toLocaleString('en-IN')}</p>
                                </div>
                                <div className="flex items-center gap-2 flex-wrap">
                                  <Button variant="ghost" size="icon" className="h-8 w-8 flex-shrink-0" title="Status history" onClick={(e) => handleViewHistory(order, e)}>
                                    <Clock className="w-4 h-4 text-muted-foreground" />
                                  </Button>
                                  <Button variant="ghost" size="icon" className="h-8 w-8 flex-shrink-0" title="Delete order" onClick={() => handleDeleteOrder(order)}>
                                    <Trash2 className="w-4 h-4 text-destructive" />
                                  </Button>
                                  <Select value={order.status} onValueChange={(v) => handleUpdateOrder(order.id, v)}>
                                    <SelectTrigger className="w-28 h-8 text-xs"><SelectValue /></SelectTrigger>
                                    <SelectContent>
                                      <SelectItem value="pending">Pending</SelectItem>
                                      <SelectItem value="confirmed">Confirmed</SelectItem>
                                      <SelectItem value="shipped">Shipped</SelectItem>
                                      <SelectItem value="delivered">Delivered</SelectItem>
                                      <SelectItem value="cancelled">Cancelled</SelectItem>
                                    </SelectContent>
                                  </Select>
                                  <p className="font-bold text-sm">₹{order.totalAmount}</p>
                                </div>
                              </div>
                              <div className="text-xs text-muted-foreground">
                                <span className="font-medium">{order.customerName || order.customerDetails?.name || 'N/A'}</span>
                                {order.storeName && <span> · {order.storeName}</span>}
                                <span> · {order.items?.length || 0} items</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </Card>
              );
            })()}
          </TabsContent>

          {/* Users */}
          <TabsContent value="users">
            <Card className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold">Customers ({users.length})</h3>
                <Button onClick={() => setShowAddAdminModal(true)}><Plus className="w-4 h-4 mr-2" /> Add Admin</Button>
              </div>

              {/* Pending Approval */}
              {users.filter(u => u.status === 'pending' && !u.isAdmin).length > 0 && (
                <div className="mb-6">
                  <p className="text-sm font-semibold text-orange-700 mb-3 flex items-center gap-2">
                    <Clock className="w-4 h-4" />
                    Pending Approval ({users.filter(u => u.status === 'pending' && !u.isAdmin).length})
                  </p>
                  <div className="space-y-3">
                    {users.filter(u => u.status === 'pending' && !u.isAdmin).map(u => (
                      <div key={u.id} className="flex flex-col sm:flex-row sm:items-center justify-between p-4 border border-orange-200 rounded-lg bg-orange-50 gap-3">
                        <div>
                          <p className="font-medium">{u.name || <span className="text-muted-foreground italic">No name yet</span>}</p>
                          <p className="text-sm text-muted-foreground">{u.email}</p>
                          {u.storeName && <p className="text-sm text-muted-foreground">{u.storeName}</p>}
                          {u.phone && <p className="text-sm text-muted-foreground">{u.phone}</p>}
                          {u.address && <p className="text-xs text-muted-foreground">{u.address}</p>}
                        </div>
                        <div className="flex items-center gap-2 flex-shrink-0">
                          <Button size="sm" variant="outline"
                            className="text-green-700 border-green-600 hover:bg-green-50"
                            onClick={() => handleApproveUser(u.id, 'approved')}
                            disabled={userActionLoading === u.id}>
                            {userActionLoading === u.id ? <span className="w-3 h-3 border border-green-700 border-t-transparent rounded-full animate-spin inline-block mr-1" /> : null}
                            Approve
                          </Button>
                          <Button size="sm" variant="outline"
                            className="text-destructive border-destructive hover:bg-destructive/10"
                            onClick={() => handleApproveUser(u.id, 'rejected')}
                            disabled={userActionLoading === u.id}>
                            Reject
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="border-t my-4" />
                </div>
              )}

              {/* All other users */}
              <div className="space-y-3">
                {users.filter(u => u.status !== 'pending' || u.isAdmin).map(u => (
                  <div key={u.id} className={`flex flex-col sm:flex-row sm:items-center justify-between p-4 border rounded-lg gap-3 ${u.status === 'rejected' ? 'border-red-200 bg-red-50' : ''}`}>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-medium">{u.name || <span className="text-muted-foreground italic">No name</span>}</p>
                        {u.isAdmin && <Badge variant="secondary" className="text-amber-800 bg-amber-100 text-xs">Admin</Badge>}
                        {u.status === 'rejected' && <Badge variant="outline" className="text-xs text-destructive border-destructive">Rejected</Badge>}
                        {u.status === 'approved' && !u.isAdmin && <Badge variant="outline" className="text-xs text-green-700 border-green-600">Approved</Badge>}
                      </div>
                      {u.email && <p className="text-sm text-muted-foreground">{u.email}</p>}
                      {u.phone && <p className="text-sm text-muted-foreground">{u.phone}</p>}
                      {u.storeName && <p className="text-sm text-muted-foreground">{u.storeName}</p>}
                      {u.address && <p className="text-xs text-muted-foreground truncate">{u.address}</p>}
                    </div>
                    <div className="flex items-center gap-2 flex-wrap flex-shrink-0">
                      {u.status === 'rejected' && u.id !== user.id && (
                        <Button variant="outline" size="sm" className="text-green-700 border-green-600 hover:bg-green-50"
                          onClick={() => handleApproveUser(u.id, 'approved')} disabled={userActionLoading === u.id}>
                          Re-approve
                        </Button>
                      )}
                      {u.id !== user.id && (
                        <Button variant="outline" size="sm"
                          onClick={() => handleMakeAdmin(u, !u.isAdmin)}
                          className={u.isAdmin ? 'text-destructive border-destructive hover:bg-destructive/10' : ''}>
                          {u.isAdmin ? 'Revoke Admin' : 'Make Admin'}
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </TabsContent>

          {/* Settings */}
          <TabsContent value="settings">
            <div className="space-y-4">
              {/* Store Configuration Loading State */}
              {!storeConfig ? (
                <Card className="p-6">
                  <div className="flex items-center justify-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
                  </div>
                </Card>
              ) : (
                <>
                  {/* Shipping Configuration */}
                  <Card className="p-4 md:p-6">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="font-semibold text-base md:text-lg">Shipping Configuration</h3>
                      <Badge variant={storeConfig.shipping.enabled ? 'default' : 'secondary'}
                        className={storeConfig.shipping.enabled ? 'bg-green-100 text-green-800' : ''}>
                        {storeConfig.shipping.enabled ? 'Active' : 'Off'}
                      </Badge>
                    </div>
                    <div className="space-y-4">
                      <div className="flex items-center gap-3">
                        <Switch
                          id="shipping-enabled"
                          checked={storeConfig.shipping.enabled}
                          onCheckedChange={(val) => setStoreConfig(prev => ({ ...prev, shipping: { ...prev.shipping, enabled: val } }))}
                        />
                        <Label htmlFor="shipping-enabled" className="text-sm">Enable shipping fees</Label>
                      </div>

                      {storeConfig.shipping.enabled && (
                        <>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div className="space-y-2">
                              <Label className="text-sm">Default Shipping Fee (₹)</Label>
                              <Input
                                type="number"
                                min="0"
                                value={storeConfig.shipping.defaultFee}
                                onChange={(e) => setStoreConfig(prev => ({
                                  ...prev, shipping: { ...prev.shipping, defaultFee: e.target.value }
                                }))}
                              />
                            </div>
                            <div className="space-y-2">
                              <Label className="text-sm">Free Shipping Above (₹)</Label>
                              <Input
                                type="number"
                                min="0"
                                value={storeConfig.shipping.freeShippingThreshold}
                                onChange={(e) => setStoreConfig(prev => ({
                                  ...prev, shipping: { ...prev.shipping, freeShippingThreshold: e.target.value }
                                }))}
                              />
                              <p className="text-xs text-muted-foreground">Set to 0 to disable free shipping</p>
                            </div>
                          </div>

                          {/* Shipping Zones */}
                          <div className="space-y-3">
                            <Label className="text-sm font-semibold">Shipping Zones</Label>
                            {storeConfig.shipping.zones.map((zone, idx) => (
                              <Card key={idx} className="p-3 bg-muted/30">
                                <div className="flex items-center justify-between mb-2">
                                  <span className="font-medium text-sm">{zone.name}</span>
                                  {storeConfig.shipping.defaultZone === zone.name && (
                                    <Badge variant="outline" className="text-xs">Default</Badge>
                                  )}
                                </div>
                                <div className="grid grid-cols-3 gap-2">
                                  <div className="space-y-1">
                                    <Label className="text-xs">Fee (₹)</Label>
                                    <Input
                                      type="number"
                                      min="0"
                                      className="h-9 text-sm"
                                      value={zone.fee}
                                      onChange={(e) => {
                                        const newZones = [...storeConfig.shipping.zones];
                                        newZones[idx].fee = e.target.value;
                                        setStoreConfig(prev => ({ ...prev, shipping: { ...prev.shipping, zones: newZones } }));
                                      }}
                                    />
                                  </div>
                                  <div className="space-y-1">
                                    <Label className="text-xs">Min Days</Label>
                                    <Input
                                      type="number"
                                      min="1"
                                      className="h-9 text-sm"
                                      value={zone.minDays}
                                      onChange={(e) => {
                                        const newZones = [...storeConfig.shipping.zones];
                                        newZones[idx].minDays = e.target.value;
                                        setStoreConfig(prev => ({ ...prev, shipping: { ...prev.shipping, zones: newZones } }));
                                      }}
                                    />
                                  </div>
                                  <div className="space-y-1">
                                    <Label className="text-xs">Max Days</Label>
                                    <Input
                                      type="number"
                                      min="1"
                                      className="h-9 text-sm"
                                      value={zone.maxDays}
                                      onChange={(e) => {
                                        const newZones = [...storeConfig.shipping.zones];
                                        newZones[idx].maxDays = e.target.value;
                                        setStoreConfig(prev => ({ ...prev, shipping: { ...prev.shipping, zones: newZones } }));
                                      }}
                                    />
                                  </div>
                                </div>
                              </Card>
                            ))}
                          </div>
                        </>
                      )}
                    </div>
                  </Card>

                  {/* Product Discount */}
                  <Card className="p-4 md:p-6">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="font-semibold text-base md:text-lg">Product Discount</h3>
                      <Badge variant={storeConfig.discount.enabled ? 'default' : 'secondary'}
                        className={storeConfig.discount.enabled ? 'bg-green-100 text-green-800' : ''}>
                        {storeConfig.discount.enabled ? 'Active' : 'Off'}
                      </Badge>
                    </div>
                    <div className="space-y-4">
                      <div className="flex items-center gap-3">
                        <Switch
                          id="discount-enabled"
                          checked={storeConfig.discount.enabled}
                          onCheckedChange={(val) => setStoreConfig(prev => ({ ...prev, discount: { ...prev.discount, enabled: val } }))}
                        />
                        <Label htmlFor="discount-enabled" className="text-sm">Enable product discount</Label>
                      </div>

                      {storeConfig.discount.enabled && (
                        <>
                          <div className="space-y-2">
                            <Label className="text-sm">Discount Type</Label>
                            <Select
                              value={storeConfig.discount.type}
                              onValueChange={(val) => setStoreConfig(prev => ({ ...prev, discount: { ...prev.discount, type: val } }))}
                            >
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="percentage">Percentage (%)</SelectItem>
                                <SelectItem value="fixed">Fixed Amount (₹)</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div className="space-y-2">
                              <Label className="text-sm">
                                {storeConfig.discount.type === 'percentage' ? 'Discount (%)' : 'Discount Amount (₹)'}
                              </Label>
                              <Input
                                type="number"
                                min="0"
                                max={storeConfig.discount.type === 'percentage' ? 100 : undefined}
                                value={storeConfig.discount.value}
                                onChange={(e) => setStoreConfig(prev => ({
                                  ...prev, discount: { ...prev.discount, value: e.target.value }
                                }))}
                              />
                            </div>
                            <div className="space-y-2">
                              <Label className="text-sm">Display Label</Label>
                              <Input
                                placeholder="e.g. Special Discount"
                                value={storeConfig.discount.label}
                                onChange={(e) => setStoreConfig(prev => ({
                                  ...prev, discount: { ...prev.discount, label: e.target.value }
                                }))}
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div className="space-y-2">
                              <Label className="text-sm">Min Order Amount (₹)</Label>
                              <Input
                                type="number"
                                min="0"
                                value={storeConfig.discount.minOrderAmount}
                                onChange={(e) => setStoreConfig(prev => ({
                                  ...prev, discount: { ...prev.discount, minOrderAmount: e.target.value }
                                }))}
                              />
                              <p className="text-xs text-muted-foreground">Apply only if order ≥ this amount</p>
                            </div>
                            <div className="space-y-2">
                              <Label className="text-sm">Max Discount Cap (₹)</Label>
                              <Input
                                type="number"
                                min="0"
                                value={storeConfig.discount.maxDiscountAmount}
                                onChange={(e) => setStoreConfig(prev => ({
                                  ...prev, discount: { ...prev.discount, maxDiscountAmount: e.target.value }
                                }))}
                              />
                              <p className="text-xs text-muted-foreground">0 = unlimited</p>
                            </div>
                          </div>
                        </>
                      )}
                    </div>
                  </Card>

                  {/* Shipping Discount */}
                  <Card className="p-4 md:p-6">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="font-semibold text-base md:text-lg">Shipping Discount</h3>
                      <Badge variant={storeConfig.shippingDiscount.enabled ? 'default' : 'secondary'}
                        className={storeConfig.shippingDiscount.enabled ? 'bg-green-100 text-green-800' : ''}>
                        {storeConfig.shippingDiscount.enabled ? 'Active' : 'Off'}
                      </Badge>
                    </div>
                    <div className="space-y-4">
                      <div className="flex items-center gap-3">
                        <Switch
                          id="shipping-discount-enabled"
                          checked={storeConfig.shippingDiscount.enabled}
                          onCheckedChange={(val) => setStoreConfig(prev => ({ ...prev, shippingDiscount: { ...prev.shippingDiscount, enabled: val } }))}
                        />
                        <Label htmlFor="shipping-discount-enabled" className="text-sm">Enable shipping discount</Label>
                      </div>

                      {storeConfig.shippingDiscount.enabled && (
                        <>
                          <div className="space-y-2">
                            <Label className="text-sm">Discount Type</Label>
                            <Select
                              value={storeConfig.shippingDiscount.type}
                              onValueChange={(val) => setStoreConfig(prev => ({ ...prev, shippingDiscount: { ...prev.shippingDiscount, type: val } }))}
                            >
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="percentage">Percentage (%)</SelectItem>
                                <SelectItem value="fixed">Fixed Amount (₹)</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div className="space-y-2">
                              <Label className="text-sm">
                                {storeConfig.shippingDiscount.type === 'percentage' ? 'Discount (%)' : 'Discount Amount (₹)'}
                              </Label>
                              <Input
                                type="number"
                                min="0"
                                max={storeConfig.shippingDiscount.type === 'percentage' ? 100 : undefined}
                                value={storeConfig.shippingDiscount.value}
                                onChange={(e) => setStoreConfig(prev => ({
                                  ...prev, shippingDiscount: { ...prev.shippingDiscount, value: e.target.value }
                                }))}
                              />
                            </div>
                            <div className="space-y-2">
                              <Label className="text-sm">Display Label</Label>
                              <Input
                                placeholder="e.g. Shipping Discount"
                                value={storeConfig.shippingDiscount.label}
                                onChange={(e) => setStoreConfig(prev => ({
                                  ...prev, shippingDiscount: { ...prev.shippingDiscount, label: e.target.value }
                                }))}
                              />
                            </div>
                          </div>
                        </>
                      )}
                    </div>
                  </Card>

                  {/* Save Button */}
                  <Card className="p-4 md:p-6 bg-muted/30">
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                      <div>
                        <h4 className="font-medium text-sm">Store Configuration</h4>
                        <p className="text-xs text-muted-foreground mt-1">
                          Changes apply to all new orders immediately
                        </p>
                      </div>
                      <Button onClick={saveStoreConfig} disabled={storeSaving} className="w-full sm:w-auto">
                        {storeSaving ? 'Saving...' : 'Save Configuration'}
                      </Button>
                    </div>
                  </Card>

                  {/* Promotion Banner Section */}
                  <Card className="p-4 md:p-6">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="font-semibold text-base md:text-lg">Promotion Banner</h3>
                      <Badge variant={bannerConfig.enabled ? 'default' : 'secondary'}
                        className={bannerConfig.enabled ? 'bg-green-100 text-green-800' : ''}>
                        {bannerConfig.enabled ? 'Live' : 'Off'}
                      </Badge>
                    </div>
                    <div className="space-y-4">
                      <div className="flex items-center gap-3">
                        <Switch
                          id="banner-enabled"
                          checked={bannerConfig.enabled}
                          onCheckedChange={(val) => setBannerConfig(prev => ({ ...prev, enabled: val }))}
                        />
                        <Label htmlFor="banner-enabled" className="text-sm">Show banner to all users</Label>
                      </div>

                      <div className="space-y-2">
                        <Label className="text-sm">Image URL</Label>
                        <Input
                          placeholder="https://example.com/banner.jpg"
                          value={bannerConfig.imageUrl}
                          onChange={(e) => setBannerConfig(prev => ({ ...prev, imageUrl: e.target.value }))}
                          className={bannerConfig.imageUrl && !isValidImageUrl(bannerConfig.imageUrl) ? 'border-destructive' : ''}
                        />
                        <p className="text-xs text-muted-foreground">Recommended: 1200×400px, landscape image. Must be an HTTPS URL.</p>
                        {bannerConfig.imageUrl && isValidImageUrl(bannerConfig.imageUrl) && (
                          <div className="w-full h-32 rounded-md overflow-hidden border">
                            <img src={bannerConfig.imageUrl} alt="Banner preview" className="w-full h-full object-cover" />
                          </div>
                        )}
                        {bannerConfig.imageUrl && !isValidImageUrl(bannerConfig.imageUrl) && (
                          <p className="text-xs text-destructive">URL must start with https://</p>
                        )}
                      </div>

                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <Label className="text-sm">Heading</Label>
                          <span className="text-xs text-muted-foreground">{bannerConfig.heading.length}/100</span>
                        </div>
                        <Input
                          placeholder="e.g. Special Offer — 20% off this week!"
                          maxLength={100}
                          value={bannerConfig.heading}
                          onChange={(e) => setBannerConfig(prev => ({ ...prev, heading: e.target.value }))}
                        />
                      </div>

                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <Label className="text-sm">Sub-message</Label>
                          <span className="text-xs text-muted-foreground">{bannerConfig.subMessage.length}/200</span>
                        </div>
                        <Textarea
                          placeholder="e.g. Use code SAVE20 at checkout. Valid until Sunday."
                          maxLength={200}
                          rows={3}
                          value={bannerConfig.subMessage}
                          onChange={(e) => setBannerConfig(prev => ({ ...prev, subMessage: e.target.value }))}
                        />
                      </div>

                      <Button onClick={saveBannerConfig} disabled={bannerSaving || (bannerConfig.imageUrl && !isValidImageUrl(bannerConfig.imageUrl))} className="w-full sm:w-auto">
                        {bannerSaving ? 'Saving...' : 'Save Banner'}
                      </Button>
                    </div>
                  </Card>
                </>
              )}
            </div>
          </TabsContent>
        </Tabs>
      </div>

      {/* Category Modal */}
      <Dialog open={showCategoryModal} onOpenChange={setShowCategoryModal}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editingCategory ? 'Edit Category' : 'Add Category'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Code <span className="text-destructive">*</span></Label>
                <Input placeholder="e.g. CAT-001" value={categoryForm.code}
                  onChange={(e) => setCategoryForm(prev => ({ ...prev, code: e.target.value.toUpperCase() }))} />
              </div>
              <div className="space-y-2">
                <Label>Name <span className="text-destructive">*</span></Label>
                <Input placeholder="Category name" value={categoryForm.name}
                  onChange={(e) => setCategoryForm(prev => ({ ...prev, name: e.target.value }))} />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <Input placeholder="Category description" value={categoryForm.description}
                onChange={(e) => setCategoryForm(prev => ({ ...prev, description: e.target.value }))} />
            </div>
            <div className="space-y-2">
              <Label>Image URL</Label>
              <div className="flex gap-2">
                <Input placeholder="https://example.com/image.jpg" value={categoryForm.image}
                  onChange={(e) => setCategoryForm(prev => ({ ...prev, image: e.target.value }))} className="flex-1" />
                {categoryForm.image && (
                  <div className="w-10 h-10 rounded border overflow-hidden flex-shrink-0">
                    <img src={categoryForm.image} alt="preview" className="w-full h-full object-cover" />
                  </div>
                )}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCategoryModal(false)} disabled={modalSaving}>Cancel</Button>
            <Button onClick={saveCategory} disabled={modalSaving}>{modalSaving ? 'Saving...' : (editingCategory ? 'Update' : 'Create')}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Product Modal */}
      <Dialog open={showProductModal} onOpenChange={setShowProductModal}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto overflow-x-hidden">
          <DialogHeader>
            <DialogTitle>{editingProduct ? 'Edit Product' : 'Add Product'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Code <span className="text-destructive">*</span></Label>
                <Input placeholder="e.g. PRD-001" value={productForm.code}
                  onChange={(e) => setProductForm(prev => ({ ...prev, code: e.target.value.toUpperCase() }))} />
              </div>
              <div className="space-y-2">
                <Label>Product Name <span className="text-destructive">*</span></Label>
                <Input placeholder="Product name" value={productForm.name}
                  onChange={(e) => setProductForm(prev => ({ ...prev, name: e.target.value }))} />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Category <span className="text-destructive">*</span></Label>
              <Select value={productForm.categoryId} onValueChange={(v) => setProductForm(prev => ({ ...prev, categoryId: v }))}>
                <SelectTrigger><SelectValue placeholder="Select category" /></SelectTrigger>
                <SelectContent>
                  {categories.filter(c => c.isActive !== false).map(cat => <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <Input placeholder="Product description" value={productForm.description}
                onChange={(e) => setProductForm(prev => ({ ...prev, description: e.target.value }))} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Price (₹) <span className="text-destructive">*</span></Label>
                <Input type="number" min="0" placeholder="0" value={productForm.price}
                  onChange={(e) => setProductForm(prev => ({ ...prev, price: e.target.value }))} />
                <p className="text-xs text-muted-foreground">Enter the GST-inclusive (landing) price</p>
              </div>
              <div className="space-y-2">
                <Label>GST Slab <span className="text-destructive">*</span></Label>
                <Select value={productForm.gstSlab} onValueChange={(v) => setProductForm(prev => ({ ...prev, gstSlab: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="0">0% (Exempt)</SelectItem>
                    <SelectItem value="5">5% GST</SelectItem>
                    <SelectItem value="12">12% GST</SelectItem>
                    <SelectItem value="18">18% GST</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label>SKU</Label>
              <Input className="font-mono" placeholder="SKU-001" value={productForm.sku}
                onChange={(e) => setProductForm(prev => ({ ...prev, sku: e.target.value.toUpperCase() }))} />
            </div>
            <div className="space-y-2">
              <Label>Product Image URL</Label>
              <div className="flex gap-2">
                <Input placeholder="https://example.com/product.jpg" value={productForm.image}
                  onChange={(e) => setProductForm(prev => ({ ...prev, image: e.target.value }))} className="flex-1" />
                {productForm.image && (
                  <div className="w-10 h-10 rounded border overflow-hidden flex-shrink-0">
                    <img src={productForm.image} alt="preview" className="w-full h-full object-cover" />
                  </div>
                )}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowProductModal(false)} disabled={modalSaving}>Cancel</Button>
            <Button onClick={saveProduct} disabled={modalSaving}>{modalSaving ? 'Saving...' : (editingProduct ? 'Update' : 'Create')}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Order Detail Modal */}
      <Dialog open={showOrderDetailModal} onOpenChange={setShowOrderDetailModal}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Order Details</DialogTitle>
            <DialogDescription>{selectedOrderDetail?.orderNumber}</DialogDescription>
          </DialogHeader>
          {selectedOrderDetail && (
            <div className="space-y-4 py-2">
              <div className="grid grid-cols-2 gap-4">
                <div className="p-3 bg-muted rounded-lg">
                  <p className="text-xs text-muted-foreground mb-1">Status</p>
                  <Badge className={getStatusColor(selectedOrderDetail.status)}>{selectedOrderDetail.status}</Badge>
                </div>
                <div className="p-3 bg-muted rounded-lg">
                  <p className="text-xs text-muted-foreground mb-1">Total</p>
                  <p className="font-bold">₹{selectedOrderDetail.pricing?.total || selectedOrderDetail.totalAmount}</p>
                </div>
              </div>

              {/* Order Items */}
              <div className="space-y-2">
                <h4 className="font-semibold text-sm">Order Items</h4>
                {selectedOrderDetail.items?.map((item, idx) => (
                  <div key={idx} className="flex gap-3 p-3 border rounded-lg">
                    <div className="w-12 h-12 bg-muted rounded overflow-hidden flex-shrink-0">
                      <img src={item.image || 'https://via.placeholder.com/48'} alt={item.productName} className="w-full h-full object-cover" />
                    </div>
                    <div className="flex-1">
                      <p className="font-medium text-sm">{item.productName}</p>
                      {item.sku && <p className="text-xs text-muted-foreground">{item.sku}</p>}
                      <div className="flex justify-between mt-1">
                        <span className="text-xs">₹{item.price} × {item.quantity}</span>
                        <span className="text-sm font-semibold">₹{item.price * item.quantity}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Pricing Breakdown */}
              {selectedOrderDetail.pricing && (
                <div className="p-4 border rounded-lg bg-muted/30">
                  <h4 className="font-semibold text-sm mb-3">Pricing Breakdown</h4>
                  <div className="space-y-2 text-sm">
                    {/* Subtotal */}
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Subtotal ({selectedOrderDetail.pricing.items} items)</span>
                      <span className="font-medium">₹{selectedOrderDetail.pricing.subtotal}</span>
                    </div>

                    {/* Product Discount */}
                    {selectedOrderDetail.pricing.discount?.applied && (
                      <>
                        <div className="flex justify-between text-green-600">
                          <span>
                            {selectedOrderDetail.pricing.discount.label}
                            {selectedOrderDetail.pricing.discount.type === 'percentage'
                              ? ` (${selectedOrderDetail.pricing.discount.value}%)`
                              : ` (-₹${selectedOrderDetail.pricing.discount.value})`}
                          </span>
                          <span>-₹{selectedOrderDetail.pricing.discount.amount}</span>
                        </div>
                        <div className="flex justify-between font-medium">
                          <span>After discount</span>
                          <span>₹{selectedOrderDetail.pricing.discountedSubtotal}</span>
                        </div>
                      </>
                    )}

                    {/* Shipping */}
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">
                        Shipping ({selectedOrderDetail.pricing.shipping?.zone || 'Standard'})
                      </span>
                      <span className={selectedOrderDetail.pricing.shipping?.freeShippingApplied ? 'text-green-600 font-medium' : 'font-medium'}>
                        {selectedOrderDetail.pricing.shipping?.freeShippingApplied ? 'FREE' : `₹${selectedOrderDetail.pricing.shipping?.finalFee || 0}`}
                      </span>
                    </div>

                    {/* Shipping Discount */}
                    {selectedOrderDetail.pricing.shipping?.discount?.applied && (
                      <div className="flex justify-between text-green-600 text-xs">
                        <span>{selectedOrderDetail.pricing.shipping.discount.label}</span>
                        <span>-₹{selectedOrderDetail.pricing.shipping.discount.amount}</span>
                      </div>
                    )}

                    {/* Tax */}
                    {selectedOrderDetail.pricing.tax?.applied && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">{selectedOrderDetail.pricing.tax.label}</span>
                        <span className="font-medium">₹{selectedOrderDetail.pricing.tax.amount}</span>
                      </div>
                    )}

                    {/* Separator */}
                    <div className="border-t pt-2 mt-2" />

                    {/* Total */}
                    <div className="flex justify-between font-bold text-base">
                      <span>Total</span>
                      <span>₹{selectedOrderDetail.pricing.total}</span>
                    </div>

                    {/* Savings */}
                    {selectedOrderDetail.pricing.savings?.total > 0 && (
                      <div className="bg-green-50 rounded p-2 mt-2">
                        <p className="text-green-700 font-semibold text-center text-xs">
                          Customer Saved: ₹{selectedOrderDetail.pricing.savings.total}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Customer & Delivery Details */}
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="p-4 border rounded-lg">
                  <h4 className="font-semibold mb-2 flex items-center gap-2"><User className="w-4 h-4" /> Customer</h4>
                  <p className="text-sm font-medium">{selectedOrderDetail.customerName || 'N/A'}</p>
                  {selectedOrderDetail.customerPhone && <p className="text-sm text-muted-foreground">{selectedOrderDetail.customerPhone}</p>}
                  {selectedOrderDetail.storeName && <p className="text-sm text-muted-foreground">{selectedOrderDetail.storeName}</p>}
                  {selectedOrderDetail.transportMode && (
                    <p className="text-xs text-muted-foreground mt-1 capitalize">Transport: {selectedOrderDetail.transportMode}</p>
                  )}
                </div>
                <div className="p-4 border rounded-lg">
                  <h4 className="font-semibold mb-2 flex items-center gap-2"><MapPin className="w-4 h-4" /> Delivery</h4>
                  <p className="text-sm">{selectedOrderDetail.deliveryAddress || 'N/A'}</p>
                  {selectedOrderDetail.shippingZone && (
                    <p className="text-xs text-muted-foreground mt-1">Zone: {selectedOrderDetail.shippingZone}</p>
                  )}
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowOrderDetailModal(false)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Import Results Modal */}
      <Dialog open={showImportResults} onOpenChange={setShowImportResults}>
        <DialogContent className="sm:max-w-2xl max-h-[85vh] overflow-y-auto overflow-x-hidden">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileSpreadsheet className="w-5 h-5" />
              Import Results
            </DialogTitle>
            <DialogDescription>
              {importResults?.total} record{importResults?.total !== 1 ? 's' : ''} processed
            </DialogDescription>
          </DialogHeader>

          {importResults && (
            <div className="space-y-4 py-2">
              {/* Summary cards */}
              <div className="grid grid-cols-3 gap-3">
                <div className="flex items-center gap-3 p-3 bg-green-50 rounded-lg border border-green-200">
                  <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0" />
                  <div>
                    <p className="text-lg font-bold text-green-700">{importResults.created}</p>
                    <p className="text-xs text-green-600">Created</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 p-3 bg-blue-50 rounded-lg border border-blue-200">
                  <Edit className="w-5 h-5 text-blue-600 flex-shrink-0" />
                  <div>
                    <p className="text-lg font-bold text-blue-700">{importResults.updated}</p>
                    <p className="text-xs text-blue-600">Updated</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 p-3 bg-red-50 rounded-lg border border-red-200">
                  <XCircle className="w-5 h-5 text-red-600 flex-shrink-0" />
                  <div>
                    <p className="text-lg font-bold text-red-700">{importResults.failed}</p>
                    <p className="text-xs text-red-600">Failed</p>
                  </div>
                </div>
              </div>

              {/* Per-sheet breakdown (success only) */}
              {importResults.errors?.length === 0 && importResults.details && (
                <div className="grid grid-cols-2 gap-2 text-center text-xs text-muted-foreground">
                  <div className="p-2 border rounded">
                    <p className="font-semibold text-foreground">{importResults.details.categories}</p>
                    <p>Categories rows</p>
                  </div>
                  <div className="p-2 border rounded">
                    <p className="font-semibold text-foreground">{importResults.details.products}</p>
                    <p>Product codes</p>
                  </div>
                </div>
              )}

              {/* Error table — shows sheet + row + column + message */}
              {importResults.errors?.length > 0 && (
                <div>
                  <p className="text-sm font-semibold text-destructive mb-2">
                    {importResults.errors.length} error{importResults.errors.length !== 1 ? 's' : ''} found — nothing was imported. Fix all errors and re-upload.
                  </p>
                  <div className="border rounded-lg overflow-hidden max-h-64 overflow-y-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-muted sticky top-0">
                        <tr>
                          <th className="text-left px-3 py-2 font-medium whitespace-nowrap">Sheet</th>
                          <th className="text-left px-3 py-2 font-medium w-12">Row</th>
                          <th className="text-left px-3 py-2 font-medium whitespace-nowrap">Column</th>
                          <th className="text-left px-3 py-2 font-medium">Error</th>
                        </tr>
                      </thead>
                      <tbody>
                        {importResults.errors.map((err, idx) => (
                          <tr key={idx} className="border-t">
                            <td className="px-3 py-2 font-medium text-primary whitespace-nowrap">{err.sheet || '—'}</td>
                            <td className="px-3 py-2 text-muted-foreground font-mono">{err.row}</td>
                            <td className="px-3 py-2 font-mono text-orange-600 whitespace-nowrap">{err.column}</td>
                            <td className="px-3 py-2 text-destructive">{err.message}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {importResults.errors?.length === 0 && (
                <div className="flex items-center gap-2 p-3 bg-green-50 rounded-lg text-green-700">
                  <CheckCircle className="w-4 h-4" />
                  <span className="text-sm font-medium">Import completed successfully!</span>
                </div>
              )}
            </div>
          )}

          <DialogFooter>
            <Button onClick={() => setShowImportResults(false)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Status Change Note Modal */}
      <Dialog open={showStatusNoteModal} onOpenChange={(open) => {
        if (!open && !statusNoteLoading) { setShowStatusNoteModal(false); setPendingStatusChange(null); setStatusNote(''); }
      }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {pendingStatusChange?.newStatus === 'confirmed' ? 'Confirm Order' : 'Cancel Order'}
            </DialogTitle>
            <DialogDescription>
              Changing <span className="font-semibold">{pendingStatusChange?.order?.orderNumber}</span> to{' '}
              <span className="font-semibold capitalize">{pendingStatusChange?.newStatus}</span>.
              Add a note for clarity (optional).
            </DialogDescription>
          </DialogHeader>
          <div className="py-2 space-y-1">
            <Textarea
              placeholder={
                pendingStatusChange?.newStatus === 'confirmed'
                  ? 'e.g. Order confirmed and being prepared for dispatch'
                  : 'e.g. Order cancelled due to item unavailability'
              }
              value={statusNote}
              onChange={(e) => setStatusNote(e.target.value)}
              rows={3}
              maxLength={300}
            />
            <p className="text-xs text-muted-foreground text-right">{statusNote.length}/300</p>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => { setShowStatusNoteModal(false); setPendingStatusChange(null); setStatusNote(''); }}
              disabled={statusNoteLoading}
            >
              Cancel
            </Button>
            <Button onClick={confirmStatusChange} disabled={statusNoteLoading}>
              {statusNoteLoading ? 'Updating…' : 'Confirm'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Admin Modal */}
      {/* Order Status History Modal */}
      <Dialog open={showOrderHistoryModal} onOpenChange={setShowOrderHistoryModal}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Clock className="w-4 h-4" /> Status History
            </DialogTitle>
            <DialogDescription>{historyOrder?.orderNumber}</DialogDescription>
          </DialogHeader>

          <div className="max-h-[60vh] overflow-y-auto space-y-2 py-2">
            {loadingHistory ? (
              <div className="flex justify-center py-8">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary" />
              </div>
            ) : orderHistory.length === 0 ? (
              <p className="text-center text-muted-foreground text-sm py-8">No history recorded</p>
            ) : (
              orderHistory.map((record) => (
                <div key={record.id} className="flex gap-3 p-3 border rounded-lg">
                  <div className="flex-shrink-0 mt-1.5">
                    <div className={`w-2.5 h-2.5 rounded-full ${record.note ? 'bg-muted-foreground' : 'bg-primary'}`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5 mb-0.5">
                      {record.note ? (
                        <span className="text-sm font-medium text-muted-foreground">{record.note}</span>
                      ) : (
                        <>
                          <Badge className={`text-xs ${getStatusColor(record.toStatus)}`}>{record.toStatus}</Badge>
                          {record.fromStatus && record.fromStatus !== record.toStatus && (
                            <span className="text-xs text-muted-foreground">from {record.fromStatus}</span>
                          )}
                          {record.toPaymentStatus && record.toPaymentStatus !== record.fromPaymentStatus && (
                            <Badge variant="outline" className="text-xs">{record.toPaymentStatus} (payment)</Badge>
                          )}
                        </>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {new Date(record.updatedAt).toLocaleString('en-IN')}
                      {record.updatedBy?.name && ` · ${record.updatedBy.name}`}
                      {!record.updatedBy?.name && record.updatedBy?.phone && ` · ${record.updatedBy.phone}`}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowOrderHistoryModal(false)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showAddAdminModal} onOpenChange={setShowAddAdminModal}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add New Admin</DialogTitle>
            <DialogDescription>
              Grant admin access by email. If the user has already signed in, their account will be upgraded. Otherwise a placeholder admin account will be created.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Google Email <span className="text-destructive">*</span></Label>
              <Input type="email" placeholder="admin@example.com" value={addAdminForm.email}
                onChange={(e) => setAddAdminForm(prev => ({ ...prev, email: e.target.value }))} />
            </div>
            <div className="space-y-2">
              <Label>Full Name <span className="text-destructive">*</span></Label>
              <Input placeholder="Admin's full name" value={addAdminForm.name}
                onChange={(e) => setAddAdminForm(prev => ({ ...prev, name: e.target.value }))} />
            </div>
            <div className="space-y-2">
              <Label>Store Name</Label>
              <Input placeholder="Business/store name" value={addAdminForm.storeName}
                onChange={(e) => setAddAdminForm(prev => ({ ...prev, storeName: e.target.value }))} />
            </div>
            <div className="space-y-2">
              <Label>Address</Label>
              <Input placeholder="Business address" value={addAdminForm.address}
                onChange={(e) => setAddAdminForm(prev => ({ ...prev, address: e.target.value }))} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddAdminModal(false)}>Cancel</Button>
            <Button onClick={handleAddAdminByEmail} disabled={addAdminLoading}>
              {addAdminLoading ? 'Adding...' : 'Add Admin'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <InstallPrompt />

      {/* Excel Upload Processing Overlay */}
      {uploadLoading && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl p-8 flex flex-col items-center gap-4 max-w-xs w-full mx-4">
            <div className="relative w-16 h-16">
              <div className="absolute inset-0 rounded-full border-4 border-muted" />
              <div className="absolute inset-0 rounded-full border-4 border-primary border-t-transparent animate-spin" />
              <FileSpreadsheet className="absolute inset-0 m-auto w-6 h-6 text-primary" />
            </div>
            <div className="text-center">
              <p className="font-semibold text-base">Processing Excel file…</p>
              <p className="text-sm text-muted-foreground mt-1">Validating and importing all data. This may take a moment.</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
