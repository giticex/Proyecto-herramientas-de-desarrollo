// Arma la sesión que guarda clienteStore a partir de la respuesta del backend
// y de los datos del formulario. Al registrar, el backend ya devuelve nombre
// y apellido; al iniciar sesión pueden venir vacíos y se usan los del form.
export function construirSesionCliente(respuesta, datos = {}) {
  const correo = respuesta.correo || datos.email || datos.correo || '';
  return {
    idCliente: respuesta.idCliente ?? null,
    nombre: respuesta.nombre || datos.nombre || correo.split('@')[0],
    apellido: respuesta.apellido || datos.apellido || '',
    correo,
    email: correo,
    token: respuesta.token,
    rol: respuesta.rol,
  };
}