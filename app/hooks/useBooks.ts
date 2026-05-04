import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../utils/supabase';
import { useAuth } from '../context/AuthContext';

export interface Libro {
  id: string;
  nombre: string;
  uri: string;
  paginas?: number;
  paginaActual?: number;
  fechaAgregado: string;
  coverColorIndex?: number;
}

export function useBooks() {
  const { user } = useAuth();
  const [libros, setLibros] = useState<Libro[]>([]);
  const [loading, setLoading] = useState(true);

  const loadBooks = useCallback(async () => {
    if (!user) {
      setLibros([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('libros')
        .select('*')
        .eq('usuario_id', user.id)
        .order('fecha_agregado', { ascending: false });

      if (error) throw error;

      if (data) {
        const formatted: Libro[] = data.map(item => ({
          id: item.id,
          nombre: item.nombre,
          uri: item.uri,
          paginas: item.paginas,
          paginaActual: item.pagina_actual,
          fechaAgregado: item.fecha_agregado,
          coverColorIndex: item.cover_color_index,
        }));
        setLibros(formatted);
      }
    } catch (e) {
      console.error('Error loading books from Supabase', e);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadBooks();
  }, [loadBooks]);

  const agregarLibro = async (nombre: string, uri: string, totalPaginas?: number) => {
    if (!user) throw new Error('Debes iniciar sesión para agregar libros.');

    const nombreLimpio = nombre
      .replace(/\.pdf$/i, '')
      .replace(/[-_]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .split(' ')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join(' ');
    
    // Validar duplicado localmente para feedback rápido
    const existe = libros.find(l => l.nombre.toLowerCase() === nombreLimpio.toLowerCase());
    if (existe) {
      throw new Error('Este libro ya se encuentra en tu librería.');
    }

    const { data, error } = await supabase.from('libros').insert({
      usuario_id: user.id,
      nombre: nombreLimpio,
      uri,
      paginas: totalPaginas || 0,
      pagina_actual: 0,
      cover_color_index: Math.floor(Math.random() * 8),
    }).select().single();

    if (error) throw error;

    if (data) {
      const nuevo: Libro = {
        id: data.id,
        nombre: data.nombre,
        uri: data.uri,
        paginas: data.paginas,
        paginaActual: data.pagina_actual,
        fechaAgregado: data.fecha_agregado,
        coverColorIndex: data.cover_color_index,
      };
      setLibros([nuevo, ...libros]);
      return nuevo;
    }
  };

  const actualizarProgreso = async (id: string, pagina: number) => {
    if (!user) return;

    // Actualizar remotamente
    const { error } = await supabase
      .from('libros')
      .update({ pagina_actual: pagina })
      .eq('id', id);

    if (error) {
      console.error('Error updating progress in Supabase', error);
      return;
    }

    // Actualizar localmente
    setLibros(prev => prev.map(l => 
      l.id === id ? { ...l, paginaActual: pagina } : l
    ));
  };

  const eliminarLibro = async (id: string) => {
    if (!user) return;

    const { error } = await supabase
      .from('libros')
      .delete()
      .eq('id', id);

    if (error) throw error;

    setLibros(prev => prev.filter(l => l.id !== id));
  };

  return {
    libros,
    loading,
    agregarLibro,
    actualizarProgreso,
    eliminarLibro,
    reload: loadBooks
  };
}
