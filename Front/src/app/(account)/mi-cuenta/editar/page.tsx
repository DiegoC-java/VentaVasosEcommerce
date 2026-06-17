'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { getProfile, updateProfile } from '@/services/userService';
import { sanitizeText } from '@/lib/sanitize';

export default function EditarPerfilPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    phone: '',
    address: '',
    city: '',
    region: '',
  });

  useEffect(() => {
    loadProfile();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadProfile = async () => {
    try {
      setLoading(true);
      const profile = await getProfile();
      setFormData({
        first_name: profile.firstName || '',
        last_name: profile.lastName || '',
        phone: profile.phone || '',
        address: profile.address || '',
        city: profile.city || '',
        region: profile.region || '',
      });
    } catch (err: any) {
      const msg = (err.message || '').toLowerCase();
      if (msg.includes('user not found') || msg.includes('sesión inválida') || msg.includes('unauthorized') || msg.includes('not found')) {
        router.replace('/login');
        return;
      }
      setError(err.message || 'Error al cargar el perfil');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!formData.first_name.trim() || !formData.last_name.trim()) {
      setError('El nombre y apellido son obligatorios');
      return;
    }

    try {
      setSaving(true);
      const sanitizedData = {
        first_name: sanitizeText(formData.first_name),
        last_name: sanitizeText(formData.last_name),
        phone: formData.phone ? sanitizeText(formData.phone) : undefined,
        address: formData.address ? sanitizeText(formData.address) : undefined,
        city: formData.city ? sanitizeText(formData.city) : undefined,
        region: formData.region ? sanitizeText(formData.region) : undefined,
      };

      const result = await updateProfile(sanitizedData);
      console.log('Respuesta del servidor:', result);
      setSuccess('Perfil actualizado correctamente');

      setTimeout(() => {
        router.push('/mi-cuenta');
        router.refresh();
      }, 1500);
    } catch (err: any) {
      console.error('Error al actualizar perfil:', err);
      setError(err.message || 'Error al actualizar el perfil');
    } finally {
      setSaving(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F9FAFB] flex items-center justify-center">
        <p className="text-[#6B7280]">Cargando perfil...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F9FAFB] py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-2xl mx-auto">

        <div className="mb-6">
          <button
            type="button"
            onClick={() => router.push('/mi-cuenta')}
            className="text-sm font-medium text-[#374151] hover:text-[#111827] mb-4 block"
          >
            Volver a Mi Cuenta
          </button>
          <h1 className="text-3xl font-bold text-[#111827]">Editar Perfil</h1>
          <p className="text-[#6B7280] mt-1">Actualiza tu información personal</p>
        </div>

        {error && (
          <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded text-red-700 text-sm">
            {error}
          </div>
        )}

        {success && (
          <div className="mb-4 p-4 bg-green-50 border border-green-200 rounded text-green-700 text-sm">
            {success}
          </div>
        )}

        <form onSubmit={handleSubmit} className="bg-white rounded border border-[#E5E7EB] overflow-hidden">

          <div className="p-6 border-b border-[#E5E7EB]">
            <h2 className="text-base font-semibold text-[#111827] mb-4">Información Personal</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <div>
                <label htmlFor="first_name" className="block text-sm font-medium text-[#374151] mb-1">
                  Nombre <span className="text-[#EF4444]">*</span>
                </label>
                <input
                  id="first_name"
                  type="text"
                  name="first_name"
                  value={formData.first_name}
                  onChange={handleChange}
                  required
                  className="w-full px-3 py-2.5 border border-[#D1D5DB] rounded text-[#111827] text-sm focus:outline-none focus:border-[#FACC15] focus:ring-1 focus:ring-[#FACC15]/40"
                  placeholder="Ingresa tu nombre"
                />
              </div>
              <div>
                <label htmlFor="last_name" className="block text-sm font-medium text-[#374151] mb-1">
                  Apellido <span className="text-[#EF4444]">*</span>
                </label>
                <input
                  id="last_name"
                  type="text"
                  name="last_name"
                  value={formData.last_name}
                  onChange={handleChange}
                  required
                  className="w-full px-3 py-2.5 border border-[#D1D5DB] rounded text-[#111827] text-sm focus:outline-none focus:border-[#FACC15] focus:ring-1 focus:ring-[#FACC15]/40"
                  placeholder="Ingresa tu apellido"
                />
              </div>
            </div>
            <div>
              <label htmlFor="phone" className="block text-sm font-medium text-[#374151] mb-1">Teléfono</label>
              <input
                id="phone"
                type="tel"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                className="w-full px-3 py-2.5 border border-[#D1D5DB] rounded text-[#111827] text-sm focus:outline-none focus:border-[#FACC15] focus:ring-1 focus:ring-[#FACC15]/40"
                placeholder="+56912345678"
              />
            </div>
          </div>

          <div className="p-6 bg-[#F9FAFB] border-b border-[#E5E7EB]">
            <h2 className="text-base font-semibold text-[#111827] mb-4">Dirección de Envío</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <div>
                <label htmlFor="city" className="block text-sm font-medium text-[#374151] mb-1">Ciudad</label>
                <input
                  id="city"
                  type="text"
                  name="city"
                  value={formData.city}
                  onChange={handleChange}
                  className="w-full px-3 py-2.5 border border-[#D1D5DB] rounded bg-white text-[#111827] text-sm focus:outline-none focus:border-[#FACC15] focus:ring-1 focus:ring-[#FACC15]/40"
                  placeholder="Ej: Santiago"
                />
              </div>
              <div>
                <label htmlFor="region" className="block text-sm font-medium text-[#374151] mb-1">Región</label>
                <select
                  id="region"
                  name="region"
                  value={formData.region}
                  onChange={handleChange}
                  className="w-full px-3 py-2.5 border border-[#D1D5DB] rounded bg-white text-[#111827] text-sm focus:outline-none focus:border-[#FACC15] focus:ring-1 focus:ring-[#FACC15]/40"
                >
                  <option value="">Selecciona una región</option>
                  <option value="Metropolitana">Región Metropolitana</option>
                  <option value="Valparaíso">Valparaíso</option>
                  <option value="Biobío">Biobío</option>
                  <option value="Araucanía">La Araucanía</option>
                  <option value="Los Lagos">Los Lagos</option>
                  <option value="Maule">Maule</option>
                  <option value="Coquimbo">Coquimbo</option>
                  <option value="Atacama">Atacama</option>
                  <option value="Antofagasta">Antofagasta</option>
                  <option value="Tarapacá">Tarapacá</option>
                  <option value="Arica y Parinacota">Arica y Parinacota</option>
                  <option value="Los Ríos">Los Ríos</option>
                  <option value="Aysén">Aysén</option>
                  <option value="Magallanes">Magallanes</option>
                  <option value="O'Higgins">O&apos;Higgins</option>
                  <option value="Ñuble">Ñuble</option>
                </select>
              </div>
            </div>
            <div>
              <label htmlFor="address" className="block text-sm font-medium text-[#374151] mb-1">Dirección Completa</label>
              <textarea
                id="address"
                name="address"
                value={formData.address}
                onChange={handleChange}
                rows={3}
                maxLength={500}
                className="w-full px-3 py-2.5 border border-[#D1D5DB] rounded bg-white text-[#111827] text-sm focus:outline-none focus:border-[#FACC15] focus:ring-1 focus:ring-[#FACC15]/40 resize-none"
                placeholder="Calle, número, departamento, referencias..."
              />
              <p className="text-xs text-[#9CA3AF] mt-1 text-right">{formData.address.length}/500</p>
            </div>
          </div>

          <div className="px-6 py-5 bg-white flex flex-col sm:flex-row gap-3">
            <button
              type="submit"
              disabled={saving}
              className="flex-1 px-6 py-3 bg-[#FACC15] text-[#000000] rounded font-semibold hover:bg-[#EAB308] disabled:bg-[#F3F4F6] disabled:text-[#9CA3AF] disabled:cursor-not-allowed transition text-sm"
            >
              {saving ? 'Guardando...' : 'Guardar Cambios'}
            </button>
            <button
              type="button"
              onClick={() => router.push('/mi-cuenta')}
              disabled={saving}
              className="px-6 py-3 bg-white text-[#374151] border border-[#D1D5DB] rounded font-semibold hover:bg-[#F9FAFB] disabled:opacity-50 transition text-sm"
            >
              Cancelar
            </button>
          </div>
        </form>

      </div>
    </div>
  );
}
