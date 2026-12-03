import { useState, useEffect } from 'react';
import { useNavigate, useParams, useLocation, useOutletContext } from 'react-router-dom';
import { destinoCliente } from './rutasTienda';
import { useClienteStore } from './clienteStore';
import { loginApi, registroClienteApi } from '../auth/authApi';
import { construirSesionCliente } from './clienteSesion';
import { showToast } from '../components/toastBus';
import './ClienteAuth.css';

export default function ClienteAuth() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { tienda } = useOutletContext();
  const { loginCliente, cliente } = useClienteStore();

  // Si el checkout manda al login, vuelve a esa ruta al terminar.
  const destino = destinoCliente(slug, location.state?.from);

  const [isLogin, setIsLogin] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [formData, setFormData] = useState({
    nombre: '',
    apellido: '',
    email: '',
    password: '',
    telefono: '',
  });

  // Si el cliente ya está logueado, lo redirigimos a donde intentaba ir.
  useEffect(() => {
    if (cliente?.token && (!cliente.rol || cliente.rol === 'CLIENTE')) {
      navigate(destino, { replace: true });
    }
  }, [cliente, navigate, destino]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validación básica
    if (!formData.email || !formData.password) {
      showToast('Por favor, completa todos los campos requeridos.');
      return;
    }

    if (!isLogin) {
      if (!formData.nombre.trim() || !formData.apellido.trim()) {
        showToast('Por favor, completa nombre y apellido.');
        return;
      }
      if (formData.password.length < 8) {
        showToast('La contraseña debe tener al menos 8 caracteres.');
        return;
      }
    }

    setEnviando(true);
    try {
      const respuesta = isLogin
        ? await loginApi(formData.email.trim(), formData.password)
        : await registroClienteApi({
            nombre: formData.nombre.trim(),
            apellido: formData.apellido.trim(),
            correo: formData.email.trim(),
            contrasena: formData.password,
            telefono: formData.telefono.trim(),
          });

      if (respuesta.rol !== 'CLIENTE') {
        showToast('Tu cuenta no tiene el rol CLIENTE para comprar en esta tienda.');
        return;
      }

      const sesion = construirSesionCliente(respuesta, formData);
      loginCliente(sesion);
      showToast(
        isLogin
          ? `¡Bienvenida/o a ${tienda.nombre}, ${sesion.nombre}!`
          : `¡Cuenta creada! Bienvenida/o a ${tienda.nombre}, ${sesion.nombre}!`,
      );
      navigate(destino, { replace: true });
    } catch (problema) {
      if (problema.status === 409) {
        showToast('Ese correo ya está registrado.');
      } else {
        showToast(problema.message || 'No se pudo completar la operación.');
      }
    } finally {
      setEnviando(false);
    }
  };

  return (
      <main className="auth-page">
        <div className="auth-container">
          <div className="auth-header">
            <h1>{isLogin ? 'Iniciar sesión' : 'Crear cuenta'}</h1>
            <p>Para comprar en <strong>{tienda.nombre || 'nuestra tienda'}</strong></p>
          </div>

          <form className="auth-form" onSubmit={handleSubmit}>
            {!isLogin && (
              <>
                <div className="field">
                  <label htmlFor="cliente-nombre">Nombre</label>
                  <input
                    type="text"
                    name="nombre"
                    id="cliente-nombre"
                    autoComplete="given-name"
                    placeholder="Ej. Anelhi"
                    value={formData.nombre}
                    onChange={handleChange}
                  />
                </div>
                <div className="field">
                  <label htmlFor="cliente-apellido">Apellido</label>
                  <input
                    type="text"
                    name="apellido"
                    id="cliente-apellido"
                    autoComplete="family-name"
                    placeholder="Ej. Marcos"
                    value={formData.apellido}
                    onChange={handleChange}
                  />
                </div>
              </>
            )}

            <div className="field">
              <label htmlFor="cliente-email">Correo electrónico</label>
              <input
                type="email"
                name="email"
                id="cliente-email"
                autoComplete="email"
                placeholder="tu@email.com"
                value={formData.email}
                onChange={handleChange}
              />
            </div>

            {!isLogin && (
              <div className="field">
                <label htmlFor="cliente-telefono">Teléfono (opcional)</label>
                <input
                  type="tel"
                  name="telefono"
                  id="cliente-telefono"
                  autoComplete="tel"
                  placeholder="+34 600 000 000"
                  value={formData.telefono}
                  onChange={handleChange}
                />
              </div>
            )}

            <div className="field">
              <label htmlFor="cliente-clave">Contraseña</label>
              <input
                type="password"
                name="password"
                id="cliente-clave"
                autoComplete={isLogin ? "current-password" : "new-password"}
                placeholder="••••••••"
                value={formData.password}
                onChange={handleChange}
              />
            </div>

            <button type="submit" className="btn block" style={{ marginTop: 12 }} disabled={enviando}>
              {isLogin ? 'Ingresar a mi cuenta' : 'Registrarme ahora'}
            </button>
          </form>

          <div className="auth-footer">
            <p>
              {isLogin ? '¿No tienes una cuenta aún?' : '¿Ya tienes una cuenta registrada?'}{' '}
              <button
                type="button"
                className="btn-link"
                onClick={() => setIsLogin(!isLogin)}
              >
                {isLogin ? 'Crea una aquí' : 'Inicia sesión'}
              </button>
            </p>
          </div>
        </div>
      </main>
  );
}
