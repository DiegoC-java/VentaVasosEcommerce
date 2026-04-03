'use client';

import { useState, useEffect } from 'react';
import { createProduct, updateProduct, ProductPayload } from '@/services/adminService';
import { MultiImageUploader } from '@/components/MultiImageUploader';
import { deleteImage } from '@/lib/upload';

interface ProductModalProps {
  product: any | null;
  onClose: () => void;
  onSuccess: () => void;
}

export default function ProductModal({ product, onClose, onSuccess }: ProductModalProps) {
  const isEdit = !!product;
  const [loading, setLoading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [removedImageUrls, setRemovedImageUrls] = useState<string[]>([]);
  const [materialSelection, setMaterialSelection] = useState('');
  const [customMaterial, setCustomMaterial] = useState('');

  const materialOptions = [
    { value: 'ACERO_INOXIDABLE', label: 'Acero Inoxidable' },
    { value: 'PLASTICO', label: 'Plástico' },
    { value: 'VIDRIO', label: 'Vidrio' },
    { value: 'CERAMICA', label: 'Cerámica' },
    { value: 'ALUMINIO', label: 'Aluminio' },
  ];

  const isPresetMaterial = (value?: string) => {
    if (!value) return false;
    return materialOptions.some((option) => option.value === value);
  };
  const [formData, setFormData] = useState({
    sku: '',
    name: '',
    description: '',
    base_price_clp: '',
    stock: '',
    material: '',
    capacity: '',
    color: '',
    weight: '',
    height: '',
    width: '',
    length: '',
    images: [] as string[],
  });

  useEffect(() => {
    if (product) {
      setFormData({
        sku: product.sku || '',
        name: product.name || '',
        description: product.description || '',
        base_price_clp: product.base_price_clp?.toString() || '',
        stock: product.stock?.toString() || '',
        material: product.material || '',
        capacity: product.capacity?.toString() || '',
        color: product.color || '',
        weight: product.weight?.toString() || '',
        height: product.height?.toString() || '',
        width: product.width?.toString() || '',
        length: product.length?.toString() || '',
        images: Array.isArray(product.images) ? product.images : [],
      });
      setRemovedImageUrls([]);

      if (isPresetMaterial(product.material)) {
        setMaterialSelection(product.material);
        setCustomMaterial('');
      } else if (product.material) {
        setMaterialSelection('OTRO');
        setCustomMaterial(product.material);
      } else {
        setMaterialSelection('');
        setCustomMaterial('');
      }
    } else {
      setMaterialSelection('');
      setCustomMaterial('');
    }
  }, [product]);

  const syncImages = (images: string[]) => {
    setUploadError('');
    setFormData((prev) => {
      const removed = prev.images.filter((url) => !images.includes(url));
      if (removed.length > 0) {
        setRemovedImageUrls((prevRemoved) => {
          const merged = new Set([...prevRemoved, ...removed]);
          return Array.from(merged);
        });
      }
      return { ...prev, images };
    });
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleMaterialSelectChange = (value: string) => {
    setMaterialSelection(value);

    if (value === 'OTRO') {
      setFormData((prev) => ({ ...prev, material: customMaterial.trim() }));
      return;
    }

    if (!value) {
      setFormData((prev) => ({ ...prev, material: '' }));
      return;
    }

    setCustomMaterial('');
    setFormData((prev) => ({ ...prev, material: value }));
  };

  const handleCustomMaterialChange = (value: string) => {
    setCustomMaterial(value);
    setFormData((prev) => ({ ...prev, material: value.trim() }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setUploadError('');

    try {
      const payload: ProductPayload = {
        sku: formData.sku,
        name: formData.name,
        description: formData.description || undefined,
        base_price_clp: parseFloat(formData.base_price_clp),
        stock: parseInt(formData.stock),
        material: formData.material || undefined,
        capacity: formData.capacity ? parseInt(formData.capacity) : undefined,
        color: formData.color || undefined,
        weight: formData.weight ? parseFloat(formData.weight) : undefined,
        height: formData.height ? parseFloat(formData.height) : undefined,
        width: formData.width ? parseFloat(formData.width) : undefined,
        length: formData.length ? parseFloat(formData.length) : undefined,
        images: formData.images.length > 0 ? formData.images : [],
      };

      if (isEdit) {
        await updateProduct(product.id, payload);
      } else {
        await createProduct(payload);
      }

      if (removedImageUrls.length > 0) {
        await Promise.allSettled(removedImageUrls.map((url) => deleteImage(url)));
      }

      alert(isEdit ? 'Producto actualizado exitosamente' : 'Producto creado exitosamente');
      onSuccess();
    } catch (error: any) {
      console.error('Error saving product:', error);
      const errorMessage = error?.response?.data?.error || error.message || 'Error al guardar el producto';
      alert(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="admin-modal-overlay" onClick={onClose}>
      <div className="admin-modal" onClick={(e) => e.stopPropagation()}>
        <div className="admin-modal-header">
          <h2 className="admin-modal-title">
            {isEdit ? 'Editar Producto' : 'Crear Nuevo Producto'}
          </h2>
          <button className="admin-modal-close" onClick={onClose}>
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="admin-modal-body">
            {/* Información Básica */}
            <div style={{ marginBottom: '24px' }}>
              <h3 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '16px', color: '#1e293b' }}>
                📋 Información Básica
              </h3>

              <div className="admin-form-row">
                <div className="admin-form-group">
                  <label className="admin-form-label">SKU *</label>
                  <input
                    type="text"
                    name="sku"
                    className="admin-form-input"
                    value={formData.sku}
                    onChange={handleChange}
                    required
                    placeholder="Ej: VASO-TERM-001"
                  />
                </div>

                <div className="admin-form-group">
                  <label className="admin-form-label">Nombre *</label>
                  <input
                    type="text"
                    name="name"
                    className="admin-form-input"
                    value={formData.name}
                    onChange={handleChange}
                    required
                    placeholder="Ej: Vaso Térmico Premium"
                  />
                </div>
              </div>

              <div className="admin-form-group">
                <label className="admin-form-label">Descripción</label>
                <textarea
                  name="description"
                  className="admin-form-textarea"
                  value={formData.description}
                  onChange={handleChange}
                  placeholder="Descripción detallada del producto..."
                  rows={3}
                />
              </div>
            </div>

            {/* Precio y Stock */}
            <div style={{ marginBottom: '24px' }}>
              <h3 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '16px', color: '#1e293b' }}>
                💰 Precio y Stock
              </h3>

              <div className="admin-form-row">
                <div className="admin-form-group">
                  <label className="admin-form-label">Precio (CLP) *</label>
                  <input
                    type="number"
                    name="base_price_clp"
                    className="admin-form-input"
                    value={formData.base_price_clp}
                    onChange={handleChange}
                    required
                    min="0"
                    step="1"
                    placeholder="15000"
                  />
                </div>

                <div className="admin-form-group">
                  <label className="admin-form-label">Stock *</label>
                  <input
                    type="number"
                    name="stock"
                    className="admin-form-input"
                    value={formData.stock}
                    onChange={handleChange}
                    required
                    min="0"
                    placeholder="50"
                  />
                </div>
              </div>
            </div>

            {/* Características */}
            <div style={{ marginBottom: '24px' }}>
              <h3 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '16px', color: '#1e293b' }}>
                🎨 Características
              </h3>

              <div className="admin-form-row">
                <div className="admin-form-group">
                  <label className="admin-form-label">Material</label>
                  <select
                    name="material"
                    className="admin-form-select"
                    value={materialSelection}
                    onChange={(e) => handleMaterialSelectChange(e.target.value)}
                  >
                    <option value="">Seleccionar...</option>
                    {materialOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                    <option value="OTRO">Otro</option>
                  </select>
                  {materialSelection === 'OTRO' && (
                    <input
                      type="text"
                      className="admin-form-input"
                      value={customMaterial}
                      onChange={(e) => handleCustomMaterialChange(e.target.value)}
                      placeholder="Escribe el material personalizado"
                      style={{ marginTop: '8px' }}
                    />
                  )}
                </div>

                <div className="admin-form-group">
                  <label className="admin-form-label">Capacidad (ml)</label>
                  <input
                    type="number"
                    name="capacity"
                    className="admin-form-input"
                    value={formData.capacity}
                    onChange={handleChange}
                    min="0"
                    placeholder="500"
                  />
                </div>

                <div className="admin-form-group">
                  <label className="admin-form-label">Color</label>
                  <input
                    type="text"
                    name="color"
                    className="admin-form-input"
                    value={formData.color}
                    onChange={handleChange}
                    placeholder="Azul, Rojo, Negro..."
                  />
                </div>
              </div>
            </div>

            {/* Dimensiones y Peso */}
            <div style={{ marginBottom: '24px' }}>
              <h3 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '16px', color: '#1e293b' }}>
                📦 Dimensiones y Peso (para envíos)
              </h3>

              <div className="admin-form-row">
                <div className="admin-form-group">
                  <label className="admin-form-label">Peso (g)</label>
                  <input
                    type="number"
                    name="weight"
                    className="admin-form-input"
                    value={formData.weight}
                    onChange={handleChange}
                    min="0"
                    step="0.01"
                    placeholder="250"
                  />
                </div>

                <div className="admin-form-group">
                  <label className="admin-form-label">Alto (cm)</label>
                  <input
                    type="number"
                    name="height"
                    className="admin-form-input"
                    value={formData.height}
                    onChange={handleChange}
                    min="0"
                    step="0.1"
                    placeholder="15.5"
                  />
                </div>

                <div className="admin-form-group">
                  <label className="admin-form-label">Ancho (cm)</label>
                  <input
                    type="number"
                    name="width"
                    className="admin-form-input"
                    value={formData.width}
                    onChange={handleChange}
                    min="0"
                    step="0.1"
                    placeholder="8.0"
                  />
                </div>

                <div className="admin-form-group">
                  <label className="admin-form-label">Largo (cm)</label>
                  <input
                    type="number"
                    name="length"
                    className="admin-form-input"
                    value={formData.length}
                    onChange={handleChange}
                    min="0"
                    step="0.1"
                    placeholder="8.0"
                  />
                </div>
              </div>

              <div style={{ 
                fontSize: '13px', 
                color: '#64748b', 
                marginTop: '8px',
                padding: '12px',
                backgroundColor: '#f8fafc',
                borderRadius: '6px',
              }}>
                💡 <strong>Importante:</strong> Las dimensiones son necesarias para calcular el costo de envío automáticamente.
              </div>
            </div>

            {/* Imagenes */}
            <div style={{ marginBottom: '8px' }}>
              <h3 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '16px', color: '#1e293b' }}>
                🖼️ Imagenes del Producto
              </h3>

              <MultiImageUploader
                images={formData.images}
                onChange={syncImages}
                onError={(error) => setUploadError(error)}
                maxImages={6}
                folder={isEdit ? `products/${product.id}` : 'products'}
              />

              {uploadError && (
                <div
                  style={{
                    marginTop: '8px',
                    color: '#b91c1c',
                    backgroundColor: '#fef2f2',
                    border: '1px solid #fecaca',
                    borderRadius: '6px',
                    padding: '8px 10px',
                    fontSize: '13px',
                  }}
                >
                  {uploadError}
                </div>
              )}

              <div
                style={{
                  fontSize: '13px',
                  color: '#64748b',
                  marginTop: '8px',
                  padding: '12px',
                  backgroundColor: '#f8fafc',
                  borderRadius: '6px',
                }}
              >
                La imagen principal sera la primera de la lista. Se almacenan en MinIO.
              </div>
            </div>
          </div>

          <div className="admin-modal-footer">
            <button
              type="button"
              className="admin-btn admin-btn-secondary"
              onClick={onClose}
              disabled={loading}
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="admin-btn admin-btn-primary"
              disabled={loading}
            >
              {loading ? 'Guardando...' : isEdit ? 'Actualizar Producto' : 'Crear Producto'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
