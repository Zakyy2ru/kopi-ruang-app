'use client';

import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, X, Flame } from 'lucide-react';
import { MenuItem } from '@/types';
import { formatRupiah } from '@/lib/formatters';

const CATEGORY_OPTIONS = [
  { key: 'SIGNATURE_COFFEE', label: 'Signature Coffee' },
  { key: 'NON_COFFEE', label: 'Non-Coffee' },
  { key: 'MAIN_COURSE', label: 'Main Course' },
  { key: 'PASTRY', label: 'Pastry' },
];

const INITIAL_FORM = {
  name: '',
  category: 'SIGNATURE_COFFEE',
  description: '',
  price: 25000,
  stock: 20,
  imageUrl: '',
  isAvailable: true,
  isBestseller: false,
  hasModifiers: true,
  hasHotOption: false,
};

export default function MenusManagementPage() {
  const [menus, setMenus] = useState<MenuItem[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingMenu, setEditingMenu] = useState<MenuItem | null>(null);
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [saving, setSaving] = useState(false);

  const loadMenus = async () => {
    const res = await fetch('/api/menus');
    const data = await res.json();
    if (Array.isArray(data)) setMenus(data);
  };

  useEffect(() => {
    loadMenus();
  }, []);

  const openAddModal = () => {
    setEditingMenu(null);
    setFormData(INITIAL_FORM);
    setModalOpen(true);
  };

  const openEditModal = (menu: MenuItem) => {
    setEditingMenu(menu);
    setFormData({
      name: menu.name,
      category: menu.category,
      description: menu.description || '',
      price: menu.price,
      stock: menu.stock,
      imageUrl: menu.imageUrl || '',
      isAvailable: menu.isAvailable,
      isBestseller: menu.isBestseller,
      hasModifiers: menu.hasModifiers,
      hasHotOption: Boolean(menu.hasHotOption),
    });
    setModalOpen(true);
  };

  const handleSaveMenu = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...formData,
        hasHotOption: formData.hasModifiers ? formData.hasHotOption : false,
      };

      if (editingMenu) {
        await fetch(`/api/menus/${editingMenu.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
      } else {
        await fetch('/api/menus', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
      }
      setModalOpen(false);
      loadMenus();
    } finally {
      setSaving(false);
    }
  };

  const toggleAvailability = async (menu: MenuItem) => {
    await fetch(`/api/menus/${menu.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isAvailable: !menu.isAvailable }),
    });
    loadMenus();
  };

  const handleDeleteMenu = async (menu: MenuItem) => {
    if (!confirm(`Hapus menu "${menu.name}"?`)) return;
    await fetch(`/api/menus/${menu.id}`, { method: 'DELETE' });
    loadMenus();
  };

  return (
    <div className="p-4 sm:p-6 space-y-5 sm:space-y-6">
      {/* Header & Tombol Tambah */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#1E1E1E]">
            Menu &amp; Stock Management
          </h1>
          <p className="text-xs text-neutral-500 mt-0.5">
            Tambah menu baru, ubah harga/foto/stok, atau atur opsi penyajian Hot / Ice secara real-time.
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="self-start sm:self-auto bg-[#2D5A4C] hover:bg-[#23473C] text-white text-xs font-semibold px-4 py-2.5 rounded-xl flex items-center gap-2 transition-colors shadow-xs whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Menu</span>
        </button>
      </div>

      {/* Petunjuk Geser di Layar HP */}
      <p className="sm:hidden text-[11px] text-neutral-400">
        ← Geser tabel ke samping untuk melihat harga, stok &amp; aksi →
      </p>

      {/* Tabel Daftar Menu (Scrollable Horizontal) */}
      <div className="bg-white rounded-2xl border border-neutral-200/80 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-xs">
            <thead className="bg-[#FAF8F5] border-b border-neutral-200/80 text-neutral-500">
              <tr>
                <th className="py-3.5 px-4 font-semibold whitespace-nowrap">Preview</th>
                <th className="py-3.5 px-4 font-semibold whitespace-nowrap">Menu</th>
                <th className="py-3.5 px-4 font-semibold whitespace-nowrap">Category</th>
                <th className="py-3.5 px-4 font-semibold whitespace-nowrap">Price</th>
                <th className="py-3.5 px-4 font-semibold whitespace-nowrap">Stock</th>
                <th className="py-3.5 px-4 font-semibold whitespace-nowrap">Status</th>
                <th className="py-3.5 px-4 font-semibold text-right whitespace-nowrap">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {menus.map((m) => (
                <tr key={m.id} className="hover:bg-neutral-50/60">
                  <td className="py-3 px-4">
                    <img
                      src={m.imageUrl || ''}
                      alt={m.name}
                      className="w-11 h-11 rounded-xl object-cover bg-neutral-100 shrink-0"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src =
                          'https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=200&q=80';
                      }}
                    />
                  </td>
                  <td className="py-3.5 px-4 min-w-[190px]">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <p className="font-bold text-[#1E1E1E]">{m.name}</p>
                      {m.hasModifiers && m.hasHotOption && (
                        <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold px-1.5 py-0.5 rounded bg-orange-50 text-orange-700 border border-orange-200/80">
                          <Flame className="w-2.5 h-2.5" /> Hot / Ice
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-neutral-400 line-clamp-1 max-w-xs">
                      {m.description}
                    </p>
                  </td>
                  <td className="py-3.5 px-4 text-neutral-500 whitespace-nowrap">
                    {m.category}
                  </td>
                  <td className="py-3.5 px-4 font-semibold whitespace-nowrap">
                    {formatRupiah(m.price)}
                  </td>
                  <td className="py-3.5 px-4 whitespace-nowrap">{m.stock}</td>
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <button
                      onClick={() => toggleAvailability(m)}
                      className={`px-3 py-1 rounded-full text-[11px] font-semibold transition-colors ${
                        m.isAvailable
                          ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                          : 'bg-red-50 text-red-600 hover:bg-red-100'
                      }`}
                    >
                      {m.isAvailable ? 'Available' : 'Sold Out'}
                    </button>
                  </td>
                  <td className="py-3.5 px-4 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        onClick={() => openEditModal(m)}
                        className="p-2 rounded-lg bg-[#FAF8F5] hover:bg-[#2D5A4C] hover:text-white text-neutral-600 border border-neutral-200/70 transition-colors"
                        title="Edit Menu"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDeleteMenu(m)}
                        className="p-2 rounded-lg bg-[#FAF8F5] hover:bg-red-600 hover:text-white text-neutral-600 border border-neutral-200/70 transition-colors"
                        title="Hapus Menu"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Form Add / Edit Menu */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px] flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveMenu}
            className="bg-white w-full max-w-lg rounded-3xl p-5 sm:p-6 shadow-xl space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
              <h2 className="text-base sm:text-lg font-bold text-[#1E1E1E]">
                {editingMenu ? `Edit Menu — ${editingMenu.name}` : 'Add New Menu'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="w-8 h-8 rounded-full bg-[#FAF8F5] flex items-center justify-center text-neutral-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="sm:col-span-2 space-y-1">
                <label className="font-semibold text-[#1E1E1E]">Menu Name *</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g. Caramel Macchiato"
                  className="w-full bg-[#FAF8F5] border border-neutral-200 rounded-xl px-3.5 py-2.5 focus:outline-none focus:border-[#2D5A4C]"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-[#1E1E1E]">Category *</label>
                <select
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  className="w-full bg-[#FAF8F5] border border-neutral-200 rounded-xl px-3.5 py-2.5 focus:outline-none focus:border-[#2D5A4C]"
                >
                  {CATEGORY_OPTIONS.map((c) => (
                    <option key={c.key} value={c.key}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-[#1E1E1E]">Price (Rp) *</label>
                <input
                  type="number"
                  required
                  min={0}
                  step={500}
                  value={formData.price}
                  onChange={(e) => setFormData({ ...formData, price: Number(e.target.value) })}
                  className="w-full bg-[#FAF8F5] border border-neutral-200 rounded-xl px-3.5 py-2.5 focus:outline-none focus:border-[#2D5A4C]"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-[#1E1E1E]">Stock</label>
                <input
                  type="number"
                  min={0}
                  value={formData.stock}
                  onChange={(e) => setFormData({ ...formData, stock: Number(e.target.value) })}
                  className="w-full bg-[#FAF8F5] border border-neutral-200 rounded-xl px-3.5 py-2.5 focus:outline-none focus:border-[#2D5A4C]"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-[#1E1E1E]">Image Path / URL</label>
                <input
                  type="text"
                  value={formData.imageUrl}
                  onChange={(e) => setFormData({ ...formData, imageUrl: e.target.value })}
                  placeholder="/images/menus/kopi.jpg"
                  className="w-full bg-[#FAF8F5] border border-neutral-200 rounded-xl px-3.5 py-2.5 focus:outline-none focus:border-[#2D5A4C]"
                />
              </div>

              <div className="sm:col-span-2 space-y-1">
                <label className="font-semibold text-[#1E1E1E]">Description</label>
                <textarea
                  rows={2}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Deskripsi singkat cita rasa menu..."
                  className="w-full bg-[#FAF8F5] border border-neutral-200 rounded-xl px-3.5 py-2.5 focus:outline-none focus:border-[#2D5A4C]"
                />
              </div>

              {/* Toggles */}
              <div className="sm:col-span-2 flex flex-col gap-2.5 pt-1 bg-[#FAF8F5] p-3.5 rounded-2xl border border-neutral-200/70">
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.hasModifiers}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        hasModifiers: e.target.checked,
                        hasHotOption: e.target.checked ? formData.hasHotOption : false,
                      })
                    }
                    className="w-4 h-4 rounded text-[#2D5A4C] shrink-0"
                  />
                  <span className="font-medium text-[#1E1E1E]">
                    Bisa pilih Sugar &amp; Ice (Minuman)
                  </span>
                </label>

                {formData.hasModifiers && (
                  <label className="flex items-center gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.hasHotOption}
                      onChange={(e) =>
                        setFormData({ ...formData, hasHotOption: e.target.checked })
                      }
                      className="w-4 h-4 rounded text-[#2D5A4C] shrink-0"
                    />
                    <span className="font-medium text-orange-800">
                      Tersedia pilihan penyajian Hot (selain Ice)
                    </span>
                  </label>
                )}

                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.isBestseller}
                    onChange={(e) =>
                      setFormData({ ...formData, isBestseller: e.target.checked })
                    }
                    className="w-4 h-4 rounded text-[#2D5A4C] shrink-0"
                  />
                  <span className="font-medium text-[#1E1E1E]">Badge Bestseller</span>
                </label>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-neutral-100">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2.5 rounded-xl text-xs font-semibold text-neutral-600 hover:bg-neutral-100"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="bg-[#2D5A4C] hover:bg-[#23473C] text-white px-5 py-2.5 rounded-xl text-xs font-semibold transition-colors"
              >
                {saving ? 'Saving...' : editingMenu ? 'Save Changes' : 'Create Menu'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}