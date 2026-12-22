'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useStore } from '@/context/StoreContext';
import { formatXOF, normalizeGwPhone } from '@/lib/formatters';
import { Product, Category } from '@/lib/types';
import { INITIAL_PRODUCTS } from '@/lib/data';
import { filterProductsByVendor, useVendorEmail, useVendorPhone } from '@/lib/vendor';
import VendorAdminGate from '@/components/VendorAdminGate';
import VendorOnboarding from '@/components/VendorOnboarding';
import { ArrowLeft, Plus, Package, X, Check } from 'lucide-react';

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
const MAX_STORED_IMAGE_BYTES = 512 * 1024;
const FALLBACK_PRODUCT_IMAGE =
  'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80';

function formatFileSize(bytes: number): string {
  return bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

async function createCompactImageDataUrl(file: File): Promise<{ dataUrl: string; size: number }> {
  if (!file.type.startsWith('image/')) {
    throw new Error('unsupported-image');
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error('image-too-large');
  }

  const bitmap = await createImageBitmap(file);
  const longestSide = Math.max(bitmap.width, bitmap.height);
  const resizeFactor = Math.min(1, 1280 / longestSide);
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * resizeFactor));
  canvas.height = Math.max(1, Math.round(bitmap.height * resizeFactor));
  const context = canvas.getContext('2d');
  if (!context) {
    bitmap.close();
    throw new Error('canvas-unavailable');
  }
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  for (const quality of [0.78, 0.65, 0.52]) {
    let dataUrl = canvas.toDataURL('image/webp', quality);
    if (!dataUrl.startsWith('data:image/webp')) {
      dataUrl = canvas.toDataURL('image/jpeg', quality);
    }

    const size = Math.ceil((dataUrl.length - dataUrl.indexOf(',') - 1) * 0.75);
    if (size <= MAX_STORED_IMAGE_BYTES) {
      return { dataUrl, size };
    }
  }

  throw new Error('compressed-image-too-large');
}

export default function AdminProductsPage() {
  return (
    <VendorAdminGate>
      <AdminProductsContent />
    </VendorAdminGate>
  );
}

function AdminProductsContent() {
  const { products: allProducts, addProduct, language, t } = useStore();
  const vendorEmail = useVendorEmail();
  const vendorPhone = useVendorPhone();
  const products = filterProductsByVendor(allProducts, vendorEmail ?? '');
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Form State for new product
  const [name, setName] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [category, setCategory] = useState<Category>('eletronicos');
  const [price, setPrice] = useState('');
  const [originalPrice, setOriginalPrice] = useState('');
  const [stockCount, setStockCount] = useState('10');
  const [image, setImage] = useState('');
  const [uploadedImage, setUploadedImage] = useState('');
  const [uploadedImageSize, setUploadedImageSize] = useState('');
  const [imageError, setImageError] = useState('');
  const [description, setDescription] = useState('');
  const [isFlashDeal, setIsFlashDeal] = useState(false);
  const [successMsg, setSuccessMsg] = useState(false);

  const handleImageUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;

    setImageError('');
    try {
      const preparedImage = await createCompactImageDataUrl(file);
      setUploadedImage(preparedImage.dataUrl);
      setUploadedImageSize(`${formatFileSize(file.size)} → ${formatFileSize(preparedImage.size)}`);
      setImage('');
    } catch (error) {
      setUploadedImage('');
      setUploadedImageSize('');
      setImageError(
        error instanceof Error && error.message === 'image-too-large'
          ? t.admin.imageTooLarge
          : t.admin.imageConversionFailed
      );
    } finally {
      input.value = '';
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!vendorEmail) return;
    const newProd: Product = {
      id: `prod-${Date.now()}`,
      vendorEmail,
      vendorPhone: normalizeGwPhone(vendorPhone ?? '') || undefined,
      name,
      nameEn: nameEn || name,
      description,
      descriptionEn: description,
      category,
      price: Number(price),
      originalPrice: originalPrice ? Number(originalPrice) : undefined,
      stockCount: Number(stockCount),
      inStock: Number(stockCount) > 0,
      image: uploadedImage || image || FALLBACK_PRODUCT_IMAGE,
      isFlashDeal,
    };

    try {
      addProduct(newProd);
    } catch {
      setImageError(t.admin.productSaveFailed);
      return;
    }
    setSuccessMsg(true);
    setTimeout(() => {
      setSuccessMsg(false);
      setIsModalOpen(false);
      // Reset
      setName('');
      setNameEn('');
      setPrice('');
      setOriginalPrice('');
      setDescription('');
      setImage('');
      setUploadedImage('');
      setUploadedImageSize('');
      setImageError('');
    }, 1200);
  };

  return (
    <>
      <div className="max-w-7xl mx-auto px-4 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 text-xs text-gray-500 hover:text-brand-orange font-semibold mb-2 transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> {t.admin.backDashboard}
          </Link>
          <h1 className="text-2xl sm:text-3xl font-black text-gray-900">{t.admin.productManagement}</h1>
          <p className="text-xs text-gray-500 mt-0.5">
            {products.length === 0
              ? t.admin.productCountZero
              : t.admin.productCount.replace('{count}', String(products.length))}
          </p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="px-4 py-2.5 rounded-xl bg-brand-orange hover:bg-orange-600 text-white font-bold text-xs shadow-md flex items-center gap-2 transition"
        >
          <Plus className="w-4 h-4" />
          <span>{t.admin.addProduct}</span>
        </button>
      </div>

      {products.length === 0 ? (
        <VendorOnboarding
          vendorPhone={vendorPhone}
          onAddProduct={() => setIsModalOpen(true)}
        />
      ) : (
      <div className="p-6 rounded-3xl bg-white border border-gray-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-gray-100 text-gray-400 uppercase tracking-wider font-semibold">
                <th className="pb-3 px-2">{t.admin.item}</th>
                <th className="pb-3 px-2">{t.admin.category}</th>
                <th className="pb-3 px-2">{t.admin.price}</th>
                <th className="pb-3 px-2">{t.admin.availability}</th>
                <th className="pb-3 px-2">{t.admin.featured}</th>
                <th className="pb-3 px-2 text-right">{t.admin.action}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {products.map((p) => (
                <tr key={p.id} className="hover:bg-gray-50/80 transition">
                  {/* Item Image & Title */}
                  <td className="py-3 px-2 flex items-center gap-3">
                    <div className="relative w-12 h-12 rounded-xl overflow-hidden bg-gray-100 flex-shrink-0">
                      <Image
                        src={p.image}
                        alt={p.name}
                        fill
                        className="object-cover"
                      />
                    </div>
                    <div>
                      <div className="font-bold text-gray-900 line-clamp-1">{p.name}</div>
                      <div className="text-[10px] text-gray-400 font-mono">{t.admin.idLabel}: {p.id}</div>
                    </div>
                  </td>

                  {/* Category */}
                  <td className="py-3 px-2 uppercase font-bold text-brand-orange text-[10px]">
                    {t.categories[p.category]}
                  </td>

                  {/* Price */}
                  <td className="py-3 px-2 font-black text-gray-900 whitespace-nowrap">
                    {formatXOF(p.price, language)}
                  </td>

                  {/* Stock */}
                  <td className="py-3 px-2">
                    <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 font-bold text-[11px]">
                      {p.inStock && p.stockCount > 0
                        ? `${p.stockCount} ${t.admin.units}`
                        : t.products.outOfStock}
                    </span>
                  </td>

                  {/* Flash Deal */}
                  <td className="py-3 px-2">
                    {p.isFlashDeal ? (
                      <span className="px-2 py-0.5 rounded bg-red-100 text-brand-red font-bold text-[10px]">
                        {t.admin.offer}
                      </span>
                    ) : (
                      <span className="text-gray-400">-</span>
                    )}
                  </td>

                  {/* Link */}
                  <td className="py-3 px-2 text-right">
                    <Link
                      href={
                        INITIAL_PRODUCTS.some((product) => product.id === p.id)
                          ? `/products/${p.id}`
                          : `/products?product=${encodeURIComponent(p.id)}`
                      }
                      className="text-brand-orange hover:underline font-semibold"
                    >
                      {t.admin.viewInStore}
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      )}

      {/* Add Product Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <h3 className="font-bold text-base text-gray-900 flex items-center gap-2">
                <Package className="w-5 h-5 text-brand-orange" />
                <span>{t.admin.addProductTitle}</span>
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {successMsg ? (
              <div className="p-8 text-center space-y-3">
                <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                  <Check className="w-8 h-8" />
                </div>
                <h4 className="font-bold text-gray-900 text-lg">{t.admin.productCreated}</h4>
                <p className="text-xs text-gray-500">{t.admin.productVisible}</p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4 text-xs">
                <div>
                  <label className="block font-bold text-gray-700 mb-1">{t.admin.namePt}</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={t.admin.namePlaceholder}
                    className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-brand-orange"
                  />
                </div>

                <div>
                  <label className="block font-bold text-gray-700 mb-1">{t.admin.nameEn}</label>
                  <input
                    type="text"
                    value={nameEn}
                    onChange={(e) => setNameEn(e.target.value)}
                    className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-brand-orange"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">{t.admin.categoryRequired}</label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value as Category)}
                      className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-brand-orange font-medium"
                    >
                      <option value="eletronicos">{t.categories.eletronicos}</option>
                      <option value="alimentacao">{t.categories.alimentacao}</option>
                      <option value="moda">{t.categories.moda}</option>
                      <option value="eletrodomesticos">{t.categories.eletrodomesticos}</option>
                      <option value="beleza">{t.categories.beleza}</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-bold text-gray-700 mb-1">{t.admin.stockRequired}</label>
                    <input
                      type="number"
                      required
                      min={1}
                      value={stockCount}
                      onChange={(e) => setStockCount(e.target.value)}
                      className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-brand-orange"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">{t.admin.priceRequired}</label>
                    <input
                      type="number"
                      required
                      min={100}
                      value={price}
                      onChange={(e) => setPrice(e.target.value)}
                      placeholder="25000"
                      className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-brand-orange font-bold"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-gray-700 mb-1">{t.admin.originalPrice}</label>
                    <input
                      type="number"
                      value={originalPrice}
                      onChange={(e) => setOriginalPrice(e.target.value)}
                      placeholder="30000"
                      className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-brand-orange"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-gray-700 mb-1">{t.admin.imageUrl}</label>
                  <input
                    type="url"
                    value={image}
                    onChange={(e) => {
                      setImage(e.target.value);
                      setUploadedImage('');
                      setUploadedImageSize('');
                      setImageError('');
                    }}
                    placeholder={t.admin.imageUrlPlaceholder}
                    className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-brand-orange font-mono text-[11px]"
                  />
                </div>

                <div>
                  <label htmlFor="product-image-upload" className="block font-bold text-gray-700 mb-1">
                    {t.admin.uploadImage}
                  </label>
                  <input
                    id="product-image-upload"
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 text-xs"
                  />
                  <p className="mt-1 text-[11px] text-gray-500">{t.admin.imageHelp}</p>
                  {uploadedImageSize && (
                    <p className="mt-1 text-[11px] text-emerald-700">
                      {t.admin.imageSelected.replace('{size}', uploadedImageSize)}
                    </p>
                  )}
                  {imageError && <p role="alert" className="mt-1 text-[11px] text-red-700">{imageError}</p>}
                  {(uploadedImage || image) && (
                    <div className="mt-3 flex items-center gap-3">
                      <div className="relative h-16 w-16 overflow-hidden rounded-lg bg-gray-100">
                        <Image
                          src={uploadedImage || image}
                          alt={t.admin.imagePreview}
                          fill
                          unoptimized
                          className="object-cover"
                        />
                      </div>
                      {uploadedImage && (
                        <button
                          type="button"
                          onClick={() => {
                            setUploadedImage('');
                            setUploadedImageSize('');
                          }}
                          className="text-xs font-semibold text-red-700 hover:underline"
                        >
                          {t.admin.removeImage}
                        </button>
                      )}
                    </div>
                  )}
                </div>

                <div>
                  <label className="block font-bold text-gray-700 mb-1">{t.admin.descriptionRequired}</label>
                  <textarea
                    required
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder={t.admin.descriptionPlaceholder}
                    className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-brand-orange"
                  ></textarea>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="checkbox"
                    id="flashDeal"
                    checked={isFlashDeal}
                    onChange={(e) => setIsFlashDeal(e.target.checked)}
                    className="text-brand-orange focus:ring-brand-orange rounded"
                  />
                  <label htmlFor="flashDeal" className="font-semibold text-gray-700 cursor-pointer">
                    {t.admin.flashDeal}
                  </label>
                </div>

                <div className="flex items-center gap-3 pt-3">
                  <button
                    type="submit"
                    className="flex-1 py-3 rounded-xl bg-brand-orange hover:bg-orange-600 text-white font-bold shadow-md transition"
                  >
                    {t.admin.saveProduct}
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-4 py-3 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold"
                  >
                    {t.admin.cancel}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
      </div>
    </>
  );
}
