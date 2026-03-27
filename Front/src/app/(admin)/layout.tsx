'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import AdminSidebar from './components/AdminSidebar';
import { getApiAuthToken } from '@/lib/auth-client';
import '@/Diseño/admin.css';

interface Usuario {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
}

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    verificarAutenticacion();
  }, []);

  const verificarAutenticacion = async () => {
    const token = await getApiAuthToken();
    
    if (!token) {
      router.replace('/login?redirect=/admin');
      return;
    }

    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080/api/v1';
      const response = await fetch(`${API_URL}/auth/me`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        router.replace('/login?redirect=/admin');
        return;
      }

      const data = await response.json();
      
      if (!data.success || !data.data) {
        router.replace('/login?redirect=/admin');
        return;
      }

      const user = data.data;
      
      if (user.role !== 'ADMIN') {
        router.replace('/?error=unauthorized');
        return;
      }

      setUsuario(user);
      setLoading(false);
    } catch (error) {
      console.error('Error verificando autenticación:', error);
      router.replace('/login?redirect=/admin');
    }
  };

  if (loading) {
    return (
      <div style={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center', 
        height: '100vh',
        fontSize: '18px',
        color: '#64748b'
      }}>
        Verificando autenticación...
      </div>
    );
  }

  if (!usuario) {
    return null;
  }

  return (
    <div className="admin-container">
      <AdminSidebar usuario={{
        nombre: `${usuario.firstName} ${usuario.lastName}`,
        email: usuario.email
      }} />
      <main className="admin-main">
        {children}
      </main>
    </div>
  );
}
