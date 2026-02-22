'use client';

import { useState } from 'react';
import ProductsList from './components/ProductsList';
import ProductModal from '../components/ProductModal';

export default function ProductosAdminPage() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<any>(null);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const handleCreate = () => {
    setSelectedProduct(null);
    setIsModalOpen(true);
  };

  const handleEdit = (product: any) => {
    setSelectedProduct(product);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedProduct(null);
  };

  const handleSaveSuccess = () => {
    setIsModalOpen(false);
    setSelectedProduct(null);
    setRefreshTrigger(prev => prev + 1);
  };

  return (
    <>
      <div className="admin-header">
        <h1 className="admin-header-title">Gestión de Productos</h1>
        <div className="admin-header-actions">
          <button
            onClick={handleCreate}
            className="admin-btn admin-btn-primary"
          >
            ➕ Crear Producto
          </button>
        </div>
      </div>

      <ProductsList 
        onEdit={handleEdit}
        refreshTrigger={refreshTrigger}
      />

      {isModalOpen && (
        <ProductModal
          product={selectedProduct}
          onClose={handleCloseModal}
          onSuccess={handleSaveSuccess}
        />
      )}
    </>
  );
}
