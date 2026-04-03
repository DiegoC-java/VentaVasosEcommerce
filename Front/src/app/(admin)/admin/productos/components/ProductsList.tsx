'use client';

import { useEffect, useState } from 'react';
import { getProducts } from '@/services/catalogService';
import { deleteProduct } from '@/services/adminService';
import { Pagination } from '@/components/Pagination';

interface Product {
  id: number;
  sku: string;
  name: string;
  base_price_clp: number;
  stock: number;
  material?: string;
  capacity?: number;
  color?: string;
  weight?: number;
  height?: number;
  width?: number;
  length?: number;
}

interface ProductsListProps {
  onEdit: (product: Product) => void;
  refreshTrigger: number;
}

function formatMaterialLabel(material?: string) {
  if (!material) return '-';

  return material
    .toLowerCase()
    .replace(/[_-]+/g, ' ')
    .split(' ')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

export default function ProductsList({ onEdit, refreshTrigger }: ProductsListProps) {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterMaterial, setFilterMaterial] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const limit = 20;

  useEffect(() => {
    fetchProducts();
  }, [refreshTrigger, currentPage, searchTerm, filterMaterial]);

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const response = await getProducts({
        page: currentPage,
        limit,
        search: searchTerm || undefined,
        material: filterMaterial || undefined,
      });
      setProducts(Array.isArray(response?.products) ? response.products : []);
      setTotal(response.total || 0);
      setTotalPages(response.total_pages || 1);
    } catch (error) {
      console.error('Error fetching products:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('¿Estás seguro de que deseas eliminar este producto? Esta acción no se puede deshacer.')) {
      return;
    }

    try {
      await deleteProduct(id);
      alert('Producto eliminado exitosamente');
      fetchProducts();
    } catch (error: any) {
      console.error('Error deleting product:', error);
      alert(error.message || 'Error al eliminar el producto');
    }
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  const materials = Array.from(
    new Set(
      products
        .map((p) => p?.material)
        .filter((material): material is string => typeof material === 'string' && material.length > 0)
    )
  );

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('es-CL', {
      style: 'currency',
      currency: 'CLP',
    }).format(amount);
  };

  const getStockBadge = (stock: number) => {
    if (stock === 0) return <span className="admin-badge danger">Sin Stock</span>;
    if (stock < 10) return <span className="admin-badge warning">Stock Bajo</span>;
    return <span className="admin-badge success">En Stock</span>;
  };

  return (
    <div className="admin-table-container">
      <div className="admin-table-header">
        <h2 className="admin-table-title">Productos ({total})</h2>
        <div className="admin-table-search">
          <input
            type="text"
            placeholder="Buscar por nombre o SKU..."
            className="admin-search-input"
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setCurrentPage(1);
            }}
          />
          <select
            className="admin-form-select"
            style={{ width: '180px' }}
            value={filterMaterial}
            onChange={(e) => {
              setFilterMaterial(e.target.value);
              setCurrentPage(1);
            }}
          >
            <option value="">Todos los materiales</option>
            {materials.map((material) => (
              <option key={material} value={material}>
                {formatMaterialLabel(material)}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <div className="admin-loading">Cargando productos...</div>
      ) : products.length === 0 ? (
        <div className="admin-empty">
          <div className="admin-empty-icon">📦</div>
          <div className="admin-empty-text">
            {searchTerm || filterMaterial
              ? 'No se encontraron productos con los filtros aplicados'
              : 'No hay productos registrados'}
          </div>
        </div>
      ) : (
        <>
          <div style={{ overflowX: 'auto' }}>
            <table className="admin-table">
              <thead>
                <tr>
                  <th>SKU</th>
                  <th>Nombre</th>
                  <th>Material</th>
                  <th>Capacidad</th>
                  <th>Precio</th>
                  <th>Stock</th>
                  <th>Dimensiones</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {products.map((product) => (
                  <tr key={product.id}>
                    <td>
                      <strong>{product.sku}</strong>
                    </td>
                    <td>
                      <div style={{ maxWidth: '200px' }}>
                        <div style={{ fontWeight: 600 }}>{product.name}</div>
                        {product.color && (
                          <div style={{ fontSize: '12px', color: '#64748b' }}>
                            Color: {product.color}
                          </div>
                        )}
                      </div>
                    </td>
                    <td>{formatMaterialLabel(product.material)}</td>
                    <td>{product.capacity ? `${product.capacity} ml` : '-'}</td>
                    <td>
                      <strong>{formatCurrency(product.base_price_clp)}</strong>
                    </td>
                    <td>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                        {getStockBadge(product.stock)}
                        <span style={{ fontSize: '12px', color: '#64748b' }}>
                          {product.stock} unidades
                        </span>
                      </div>
                    </td>
                    <td>
                      {product.weight || product.height ? (
                        <div style={{ fontSize: '12px', color: '#64748b' }}>
                          {product.weight && <div>Peso: {product.weight}g</div>}
                          {product.height && product.width && product.length && (
                            <div>
                              {product.height}×{product.width}×{product.length} cm
                            </div>
                          )}
                        </div>
                      ) : (
                        <span style={{ color: '#94a3b8' }}>Sin datos</span>
                      )}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button
                          onClick={() => onEdit(product)}
                          className="admin-btn admin-btn-secondary admin-btn-sm"
                        >
                          ✏️ Editar
                        </button>
                        <button
                          onClick={() => handleDelete(product.id)}
                          className="admin-btn admin-btn-danger admin-btn-sm"
                        >
                          🗑️
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          
          {totalPages > 1 && (
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={handlePageChange}
            />
          )}
        </>
      )}
    </div>
  );
}
