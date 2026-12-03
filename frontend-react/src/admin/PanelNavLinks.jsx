import { NavLink, useNavigate } from 'react-router-dom';
import { LayoutDashboard, LogOut, Package, Palette, Receipt, Scale, ScanBarcode, Settings, Users, Wallet } from 'lucide-react';
import { useSesion } from '../auth/sesionStore';

// Navegación del panel. Vive en la barra lateral (ver PanelLayout).
// Segregación de funciones: "Punto de venta" es una tarea operativa que
// solo ven VENDEDOR/CAJERO. Un ADMIN no debe operar caja, así que el enlace
// se oculta por completo para su rol (y la ruta se bloquea en el router).
export default function PanelNavLinks() {
  const rol = useSesion((estado) => estado.rol);
  const logout = useSesion((estado) => estado.logout);
  const navigate = useNavigate();
  const esAdmin = rol === 'ADMIN';
  const puedeVender = rol === 'VENDEDOR' || rol === 'CAJERO';

  function salir() {
    logout();
    navigate('/admin/login');
  }

  return (
    <nav className="panel-menu">
      {esAdmin && (
        <NavLink to="/admin" end className="panel-menu-link">
          <LayoutDashboard size={18} aria-hidden="true" />
          Dashboard
        </NavLink>
      )}
      {puedeVender && (
        <NavLink to="/admin/pos" className="panel-menu-link">
          <ScanBarcode size={18} aria-hidden="true" />
          Punto de venta
        </NavLink>
      )}
      {esAdmin && (
        <NavLink to="/admin/marca" className="panel-menu-link">
          <Palette size={18} aria-hidden="true" />
          Marca
        </NavLink>
      )}
      {esAdmin && (
        <NavLink to="/admin/productos" className="panel-menu-link">
          <Package size={18} aria-hidden="true" />
          Productos
        </NavLink>
      )}
      {esAdmin && (
        <NavLink to="/admin/personal" className="panel-menu-link">
          <Users size={18} aria-hidden="true" />
          Personal
        </NavLink>
      )}
      {esAdmin && (
        <NavLink to="/admin/configuracion" className="panel-menu-link">
          <Settings size={18} aria-hidden="true" />
          Configuración
        </NavLink>
      )}
      <NavLink to="/admin/ventas" className="panel-menu-link">
        <Receipt size={18} aria-hidden="true" />
        {esAdmin ? 'Ventas' : 'Historial de ventas'}
      </NavLink>
      {esAdmin && (
        <NavLink to="/admin/arqueo" className="panel-menu-link">
          <Scale size={18} aria-hidden="true" />
          Corte de caja
        </NavLink>
      )}
      <NavLink to="/admin/creditos" className="panel-menu-link">
        <Wallet size={18} aria-hidden="true" />
        Créditos
      </NavLink>
      <button className="panel-menu-link salir" type="button" onClick={salir}>
        <LogOut size={18} aria-hidden="true" />
        Salir
      </button>
    </nav>
  );
}
