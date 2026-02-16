/**
 * Componentes Reutilizables con Tailwind CSS
 * Este archivo muestra ejemplos de componentes que puedes usar en toda la app
 */

// ==================== BUTTONS ====================

interface ButtonProps {
  label: string;
  onClick?: () => void;
  disabled?: boolean;
  variant?: 'primary' | 'secondary' | 'danger' | 'success';
  size?: 'sm' | 'md' | 'lg';
  fullWidth?: boolean;
}

export const Button: React.FC<ButtonProps> = ({
  label,
  onClick,
  disabled = false,
  variant = 'primary',
  size = 'md',
  fullWidth = false,
}) => {
  const baseStyles = 'font-semibold rounded-lg transition duration-300 cursor-pointer border-0';
  
  const variantStyles = {
    primary: 'bg-blue-500 hover:bg-blue-600 text-white disabled:bg-blue-300',
    secondary: 'bg-gray-500 hover:bg-gray-600 text-white disabled:bg-gray-300',
    danger: 'bg-red-500 hover:bg-red-600 text-white disabled:bg-red-300',
    success: 'bg-green-500 hover:bg-green-600 text-white disabled:bg-green-300',
  };

  const sizeStyles = {
    sm: 'px-2 py-1 text-sm',
    md: 'px-4 py-2 text-base',
    lg: 'px-6 py-3 text-lg',
  };

  const widthClass = fullWidth ? 'w-full' : '';

  return (
    <button
      className={`${baseStyles} ${variantStyles[variant]} ${sizeStyles[size]} ${widthClass}`}
      onClick={onClick}
      disabled={disabled}
    >
      {label}
    </button>
  );
};

// ==================== CARDS ====================

interface CardProps {
  title?: string;
  children: React.ReactNode;
  padding?: 'sm' | 'md' | 'lg';
}

export const Card: React.FC<CardProps> = ({
  title,
  children,
  padding = 'md',
}) => {
  const paddingStyles = {
    sm: 'p-4',
    md: 'p-6',
    lg: 'p-8',
  };

  return (
    <div className={`bg-white rounded-lg shadow-md-light border border-gray-200 ${paddingStyles[padding]}`}>
      {title && <h2 className="text-xl font-bold text-gray-900 mb-4">{title}</h2>}
      {children}
    </div>
  );
};

// ==================== PRODUCT CARD ====================

interface ProductCardProps {
  id: number;
  name: string;
  description: string;
  price: number;
  image: string;
  stock: number;
  rating?: number;
  onViewDetails: (id: number) => void;
  onAddToCart: (id: number) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  id,
  name,
  description,
  price,
  image,
  stock,
  rating = 0,
  onViewDetails,
  onAddToCart,
}) => {
  return (
    <div className="bg-white rounded-lg overflow-hidden shadow-md-light hover:shadow-lg-light transition duration-300 transform hover:-translate-y-1">
      {/* Imagen */}
      <div className="relative w-full h-48 bg-gray-100 overflow-hidden">
        <img
          src={image}
          alt={name}
          className="w-full h-full object-cover hover:scale-110 transition duration-300"
        />
        {stock === 0 && (
          <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center">
            <span className="text-white font-bold">Sin Stock</span>
          </div>
        )}
      </div>

      {/* Contenido */}
      <div className="p-4 sm:p-6">
        {/* Nombre */}
        <h3 className="text-lg font-semibold text-gray-900 mb-2 line-clamp-2">
          {name}
        </h3>

        {/* Descripción */}
        <p className="text-sm text-gray-600 mb-4 line-clamp-2">
          {description}
        </p>

        {/* Rating */}
        {rating > 0 && (
          <div className="text-sm text-amber-500 font-medium mb-3">
            {'⭐'.repeat(Math.floor(rating))} ({rating.toFixed(1)})
          </div>
        )}

        {/* Footer */}
        <div className="flex justify-between items-center mb-4 flex-wrap gap-2">
          <span className="text-2xl font-bold text-blue-600">
            ${price.toLocaleString('es-CL')}
          </span>
          <span className={`text-sm font-medium ${stock > 0 ? 'text-green-600' : 'text-red-600'}`}>
            {stock > 0 ? `${stock} disponibles` : 'Sin stock'}
          </span>
        </div>

        {/* Botones */}
        <div className="space-y-2">
          <button
            onClick={() => onViewDetails(id)}
            className="w-full py-2 bg-blue-500 hover:bg-blue-600 text-white font-semibold rounded-lg transition duration-300"
          >
            Ver Detalles
          </button>
          <button
            onClick={() => onAddToCart(id)}
            disabled={stock === 0}
            className="w-full py-2 bg-green-500 hover:bg-green-600 disabled:bg-gray-300 text-white font-semibold rounded-lg transition duration-300"
          >
            {stock > 0 ? 'Agregar al Carrito' : 'No disponible'}
          </button>
        </div>
      </div>
    </div>
  );
};

// ==================== ALERTS ====================

interface AlertProps {
  type: 'error' | 'success' | 'warning' | 'info';
  message: string;
  onClose?: () => void;
}

export const Alert: React.FC<AlertProps> = ({ type, message, onClose }) => {
  const styles = {
    error: 'bg-red-100 text-red-700 border border-red-300',
    success: 'bg-green-100 text-green-700 border border-green-300',
    warning: 'bg-yellow-100 text-yellow-700 border border-yellow-300',
    info: 'bg-blue-100 text-blue-700 border border-blue-300',
  };

  return (
    <div className={`p-4 rounded-lg mb-4 text-sm flex justify-between items-center ${styles[type]}`}>
      <span>{message}</span>
      {onClose && (
        <button onClick={onClose} className="font-bold ml-4">
          ✕
        </button>
      )}
    </div>
  );
};

// ==================== FORM INPUT ====================

interface FormInputProps {
  label: string;
  type?: 'text' | 'email' | 'password' | 'number' | 'tel';
  placeholder?: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  required?: boolean;
}

export const FormInput: React.FC<FormInputProps> = ({
  label,
  type = 'text',
  placeholder,
  value,
  onChange,
  error,
  required = false,
}) => {
  return (
    <div className="mb-4">
      <label className="block text-sm font-medium text-gray-700 mb-2">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      <input
        type={type}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-200 transition ${
          error
            ? 'border-red-300 focus:border-red-500'
            : 'border-gray-300 focus:border-blue-500'
        }`}
      />
      {error && <p className="text-red-500 text-sm mt-1">{error}</p>}
    </div>
  );
};

// ==================== BADGE ====================

interface BadgeProps {
  label: string;
  variant?: 'primary' | 'secondary' | 'success' | 'danger';
}

export const Badge: React.FC<BadgeProps> = ({ label, variant = 'primary' }) => {
  const styles = {
    primary: 'bg-blue-100 text-blue-800',
    secondary: 'bg-gray-100 text-gray-800',
    success: 'bg-green-100 text-green-800',
    danger: 'bg-red-100 text-red-800',
  };

  return (
    <span className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${styles[variant]}`}>
      {label}
    </span>
  );
};

// ==================== MODAL ====================

interface ModalProps {
  isOpen: boolean;
  title: string;
  children: React.ReactNode;
  onClose: () => void;
  actionLabel?: string;
  onAction?: () => void;
}

export const Modal: React.FC<ModalProps> = ({
  isOpen,
  title,
  children,
  onClose,
  actionLabel = 'Aceptar',
  onAction,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-lg max-w-md w-full mx-4">
        {/* Header */}
        <div className="flex justify-between items-center p-6 border-b border-gray-200">
          <h2 className="text-xl font-bold text-gray-900">{title}</h2>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700 text-2xl font-bold"
          >
            ×
          </button>
        </div>

        {/* Content */}
        <div className="p-6">{children}</div>

        {/* Footer */}
        <div className="flex gap-3 p-6 border-t border-gray-200">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-2 bg-gray-300 hover:bg-gray-400 text-gray-900 font-semibold rounded-lg transition"
          >
            Cancelar
          </button>
          {onAction && (
            <button
              onClick={onAction}
              className="flex-1 px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white font-semibold rounded-lg transition"
            >
              {actionLabel}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

// ==================== LOADING SPINNER ====================

export const Spinner: React.FC<{ size?: 'sm' | 'md' | 'lg' }> = ({ size = 'md' }) => {
  const sizeClasses = {
    sm: 'w-4 h-4',
    md: 'w-8 h-8',
    lg: 'w-12 h-12',
  };

  return (
    <div className={`inline-block ${sizeClasses[size]} border-4 border-gray-300 border-t-blue-500 rounded-full animate-spin`} />
  );
};

// ==================== GRID LAYOUT ====================

interface GridProps {
  children: React.ReactNode;
  columns?: 1 | 2 | 3 | 4;
}

export const Grid: React.FC<GridProps> = ({ children, columns = 4 }) => {
  const colsClass = {
    1: 'grid-cols-1',
    2: 'grid-cols-1 sm:grid-cols-2',
    3: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
    4: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4',
  };

  return (
    <div className={`grid ${colsClass[columns]} gap-6`}>
      {children}
    </div>
  );
};
