import assert from 'node:assert/strict';
import { test } from 'node:test';
import { construirSesionCliente } from '../src/tienda/clienteSesion.js';

test('Registro: respuesta completa → conserva idCliente, nombre, apellido, correo, token, rol, y duplica correo en email', () => {
  const respuesta = {
    idCliente: 42,
    nombre: 'Anelhi',
    apellido: 'Marcos',
    correo: 'anelhi@example.com',
    token: 'jwt-token-123',
    rol: 'CLIENTE',
  };
  const formData = {
    nombre: 'Anelhi',
    apellido: 'Marcos',
    email: 'anelhi@example.com',
    password: 'secret123',
    telefono: '+34600000000',
  };

  const sesion = construirSesionCliente(respuesta, formData);

  assert.equal(sesion.idCliente, 42);
  assert.equal(sesion.nombre, 'Anelhi');
  assert.equal(sesion.apellido, 'Marcos');
  assert.equal(sesion.correo, 'anelhi@example.com');
  assert.equal(sesion.email, 'anelhi@example.com');
  assert.equal(sesion.token, 'jwt-token-123');
  assert.equal(sesion.rol, 'CLIENTE');
});

test('Login sin nombre/apellido en la respuesta → usa los del formulario', () => {
  const respuesta = {
    idCliente: 7,
    correo: 'usuario@dominio.com',
    token: 'token-login',
    rol: 'CLIENTE',
  };
  const formData = {
    nombre: 'Juan',
    apellido: 'Pérez',
    email: 'usuario@dominio.com',
    password: 'password123',
  };

  const sesion = construirSesionCliente(respuesta, formData);

  assert.equal(sesion.nombre, 'Juan');
  assert.equal(sesion.apellido, 'Pérez');
  assert.equal(sesion.correo, 'usuario@dominio.com');
  assert.equal(sesion.email, 'usuario@dominio.com');
});

test('Respuesta sin correo → usa datos.email', () => {
  const respuesta = {
    idCliente: 99,
    nombre: 'Ana',
    apellido: 'García',
    token: 'token-sin-correo',
    rol: 'CLIENTE',
  };
  const formData = {
    email: 'ana@example.org',
    password: 'clave12345',
  };

  const sesion = construirSesionCliente(respuesta, formData);

  assert.equal(sesion.correo, 'ana@example.org');
  assert.equal(sesion.email, 'ana@example.org');
  assert.equal(sesion.nombre, 'Ana');
  assert.equal(sesion.apellido, 'García');
});

test('Sin nombre ni correo → cae al prefijo del correo (usuario@... → usuario)', () => {
  const respuesta = {
    idCliente: 1,
    token: 'token-fallback',
    rol: 'CLIENTE',
  };
  const formData = {
    email: 'usuario@ejemplo.com',
    password: 'pass1234',
  };

  const sesion = construirSesionCliente(respuesta, formData);

  assert.equal(sesion.nombre, 'usuario');
  assert.equal(sesion.apellido, '');
  assert.equal(sesion.correo, 'usuario@ejemplo.com');
  assert.equal(sesion.email, 'usuario@ejemplo.com');
});