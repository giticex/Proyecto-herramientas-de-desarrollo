import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowUpRight,
  Banknote,
  Boxes,
  Crown,
  FileText,
  PackagePlus,
  Receipt,
  RefreshCw,
  ShoppingBag,
  TrendingUp,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { obtenerResumenDashboard } from '../api/dashboardApi';
import { listProductos } from '../api/productosApi';
import { useSesion } from '../auth/sesionStore';
import './DashboardAdmin.css';

const dinero = new Intl.NumberFormat('es-PE', {
  style: 'currency',
  currency: 'PEN',
  maximumFractionDigits: 2,
});
const entero = new Intl.NumberFormat('es-PE');
const fechaLarga = new Intl.DateTimeFormat('es-PE', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});
const horaCorta = new Intl.DateTimeFormat('es-PE', {
  hour: '2-digit',
  minute: '2-digit',
});

const STOCK_BAJO = 5;

function recortar(texto, maximo = 20) {
  return texto.length > maximo ? `${texto.slice(0, maximo - 1)}…` : texto;
}

function saludoDelDia(hora = new Date().getHours()) {
  if (hora < 12) return 'Buenos días';
  if (hora < 19) return 'Buenas tardes';
  return 'Buenas noches';
}

function capitalizar(texto) {
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

function TarjetaKpi({ tono, icono, etiqueta, contexto, valor, detalle, estado, enlace }) {
  const contenido = (
    <>
      <div className="dash-kpi-cabecera">
        <span className={`dash-kpi-icono ${tono}`} aria-hidden="true">{icono}</span>
        <span className="dash-kpi-etiqueta">{etiqueta}</span>
        {contexto && <span className="dash-kpi-badge">{contexto}</span>}
      </div>
      <p className="dash-kpi-valor">{valor}</p>
      <p className="dash-kpi-detalle">{detalle}</p>
      {estado && (
        <span className={`dash-kpi-estado ${estado.tono || 'neutro'}`}>
          <i aria-hidden="true" />
          {estado.texto}
        </span>
      )}
    </>
  );

  return enlace
    ? <Link className="dash-kpi" to={enlace}>{contenido}</Link>
    : <article className="dash-kpi">{contenido}</article>;
}

function EtiquetaBarra({ x, y, width, height, value, porcentaje }) {
  return (
    <g>
      <text x={x + width + 10} y={y + height / 2 - 2} className="dash-barra-unidades">
        {entero.format(value)} uds.
      </text>
      <text x={x + width + 10} y={y + height / 2 + 11} className="dash-barra-pct">
        {porcentaje}% del total
      </text>
    </g>
  );
}

function mensajeError(problema) {
  return problema?.message || 'No se pudo cargar el resumen.';
}

export default function DashboardAdmin() {
  const usuario = useSesion((estado) => estado.usuario);
  const tienda = useSesion((estado) => estado.tienda);

  const [datos, setDatos] = useState(null);
  const [productos, setProductos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [actualizadoEn, setActualizadoEn] = useState(null);
  const [error, setError] = useState('');

  const cargar = useCallback(async () => {
    setCargando(true);
    setError('');
    try {
      const [resumen, catalogo] = await Promise.all([
        obtenerResumenDashboard(),
        listProductos().catch(() => []),
      ]);
      setDatos(resumen);
      setProductos(Array.isArray(catalogo) ? catalogo : []);
      setActualizadoEn(new Date());
    } catch (problema) {
      setError(mensajeError(problema));
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const topProductos = useMemo(() => datos?.topProductos ?? [], [datos]);
  const masVendido = topProductos[0];

  const totalUnidades = useMemo(
    () => topProductos.reduce((total, producto) => total + Number(producto.cantidad || 0), 0),
    [topProductos],
  );

  const grafico = useMemo(
    () => topProductos.map((producto) => {
      const cantidad = Number(producto.cantidad || 0);
      return {
        ...producto,
        porcentaje: totalUnidades > 0 ? Math.round((cantidad / totalUnidades) * 100) : 0,
      };
    }),
    [topProductos, totalUnidades],
  );

  const stockBajo = useMemo(
    () => productos
      .filter((producto) => Number(producto.stock ?? 0) <= STOCK_BAJO)
      .sort((a, b) => Number(a.stock ?? 0) - Number(b.stock ?? 0))
      .slice(0, 4),
    [productos],
  );

  const nombre = tienda?.nombre || usuario || 'equipo';
  const hoy = fechaLarga.format(new Date());

  return (
    <main className="page dash-page">
      <header className="dash-head">
        <div>
          <p className="dash-fecha">{capitalizar(hoy)}</p>
          <h1 className="dash-saludo">{saludoDelDia()}, {nombre}.</h1>
          <p className="dash-subtitulo">
            Este es el pulso de tu tienda hoy. Revisa tus ventas, tu producto estrella y el
            inventario que necesita atención.
          </p>
        </div>
        <div className="dash-acciones">
          <button
            className="btn ghost dash-refresh"
            type="button"
            onClick={cargar}
            disabled={cargando}
            aria-live="polite"
          >
            <RefreshCw size={16} aria-hidden="true" className={cargando ? 'dash-spin' : undefined} />
            {cargando ? 'Actualizando…' : 'Actualizar'}
          </button>
          <span className="dash-actualizado">
            {actualizadoEn ? `Actualizado ${horaCorta.format(actualizadoEn)}` : 'Sin actualizar'}
          </span>
        </div>
      </header>

      {error && (
        <div className="dash-error section" role="alert">
          <p>{error}</p>
          <button className="btn small" type="button" onClick={cargar}>Reintentar</button>
        </div>
      )}

      {cargando && !datos && <p className="dash-cargando section">Cargando resumen…</p>}

      {datos && (
        <>
          <section className="dash-kpis" aria-label="Resumen de ventas">
            <TarjetaKpi
              tono="azul"
              icono={<TrendingUp size={20} />}
              etiqueta="Ventas de hoy"
              contexto="Hoy"
              valor={dinero.format(datos.ventasHoy)}
              detalle="Total facturado en el día"
              estado={{ texto: 'Operación en curso', tono: 'vivo' }}
            />
            <TarjetaKpi
              tono="esmeralda"
              icono={<Banknote size={20} />}
              etiqueta="Ingresos del mes"
              contexto="Mes actual"
              valor={dinero.format(datos.ingresosMes)}
              detalle="Acumulado del mes en curso"
              estado={{ texto: 'Facturación acumulada', tono: 'ok' }}
            />
            <TarjetaKpi
              tono="ambar"
              icono={<Crown size={20} />}
              etiqueta="Producto estrella"
              contexto="Top ventas"
              valor={masVendido ? recortar(masVendido.nombre) : 'Sin ventas'}
              detalle={
                masVendido
                  ? `${entero.format(masVendido.cantidad)} unidades vendidas`
                  : 'Aún no hay productos vendidos'
              }
              estado={{
                texto: masVendido ? 'El más pedido' : 'Sin historial',
                tono: masVendido ? 'ok' : 'neutro',
              }}
            />
            <TarjetaKpi
              tono="violeta"
              icono={<Boxes size={20} />}
              etiqueta="Alertas de stock"
              contexto="Inventario"
              valor={entero.format(stockBajo.length)}
              detalle={stockBajo.length === 1 ? 'producto por reponer' : 'productos por reponer'}
              enlace="/admin/productos"
              estado={stockBajo.length > 0
                ? { texto: 'Requiere atención', tono: 'alerta' }
                : { texto: 'Inventario en orden', tono: 'ok' }}
            />
          </section>

          <section className="dash-bento">
            <article className="dash-panel" aria-label="Productos más vendidos">
              <header className="dash-panel-cabecera">
                <div>
                  <h2>Top 5 productos</h2>
                  <p className="small muted">Unidades vendidas en toda la historia de la tienda.</p>
                </div>
                <span className="dash-panel-icono" aria-hidden="true">
                  <ShoppingBag size={18} />
                </span>
              </header>

              {grafico.length === 0 && (
                <div className="dash-vacio">
                  <span className="dash-vacio-icono" aria-hidden="true">
                    <ShoppingBag size={26} />
                  </span>
                  <p className="dash-vacio-titulo">Todavía no hay ventas registradas</p>
                  <p className="small muted">
                    Cuando registres tu primera venta, aquí verás el ranking de tus productos
                    más pedidos.
                  </p>
                  <Link className="btn small" to="/admin/productos">
                    <PackagePlus size={15} aria-hidden="true" />
                    Preparar catálogo
                  </Link>
                </div>
              )}

              {grafico.length > 0 && (
                <div className="dash-grafico">
                  <ResponsiveContainer width="100%" height={340}>
                    <BarChart
                      data={grafico}
                      layout="vertical"
                      margin={{ top: 8, right: 112, bottom: 24, left: 8 }}
                      barCategoryGap="24%"
                    >
                      <defs>
                        <linearGradient id="dashBarraIndigo" x1="0" y1="0" x2="1" y2="0">
                          <stop offset="0%" stopColor="#4f46e5" />
                          <stop offset="100%" stopColor="#818cf8" />
                        </linearGradient>
                        <linearGradient id="dashBarraIndigoSuave" x1="0" y1="0" x2="1" y2="0">
                          <stop offset="0%" stopColor="#6366f1" />
                          <stop offset="100%" stopColor="#c7d2fe" />
                        </linearGradient>
                      </defs>
                      <CartesianGrid
                        strokeDasharray="4 6"
                        horizontal={false}
                        vertical
                        stroke="#eef2f7"
                      />
                      <XAxis
                        type="number"
                        allowDecimals={false}
                        tick={{ fontSize: 12, fill: '#94a3b8' }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        type="category"
                        dataKey="nombre"
                        width={150}
                        tick={{ fontSize: 12, fill: '#334155' }}
                        axisLine={false}
                        tickLine={false}
                        tickFormatter={(valor) => recortar(String(valor))}
                      />
                      <Tooltip
                        cursor={{ fill: 'rgba(99, 102, 241, 0.06)' }}
                        formatter={(valor, nombre) => [
                          nombre === 'cantidad' ? `${entero.format(valor)} uds.` : dinero.format(valor),
                          nombre === 'cantidad' ? 'Unidades' : 'Importe',
                        ]}
                        labelStyle={{ color: '#0f172a', fontWeight: 600 }}
                        contentStyle={{
                          borderRadius: 12,
                          border: '1px solid #e2e8f0',
                          fontSize: 13,
                          boxShadow: '0 10px 30px rgba(15, 23, 42, 0.10)',
                        }}
                      />
                      <Bar dataKey="cantidad" name="cantidad" radius={[0, 8, 8, 0]} maxBarSize={26}>
                        {grafico.map((producto, indice) => (
                          <Cell
                            key={producto.idProducto}
                            fill={indice === 0 ? 'url(#dashBarraIndigo)' : 'url(#dashBarraIndigoSuave)'}
                          />
                        ))}
                        <LabelList
                          dataKey="cantidad"
                          content={(props) => (
                            <EtiquetaBarra
                              {...props}
                              porcentaje={grafico[props.index]?.porcentaje ?? 0}
                            />
                          )}
                        />
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                  <p className="dash-grafico-pie">
                    La barra más oscura destaca tu producto estrella. Porcentaje calculado sobre
                    {' '}{entero.format(totalUnidades)} unidades vendidas.
                  </p>
                </div>
              )}
            </article>

            <div className="dash-lateral">
              <article className="dash-panel dash-compacto" aria-label="Alertas de inventario">
                <header className="dash-panel-cabecera">
                  <div>
                    <h2>Alertas de inventario</h2>
                    <p className="small muted">Productos con {STOCK_BAJO} unidades o menos.</p>
                  </div>
                  <span className="dash-panel-icono alerta" aria-hidden="true">
                    <AlertTriangle size={18} />
                  </span>
                </header>

                {stockBajo.length === 0 && (
                  <p className="dash-mini-vacio">
                    Todo tu catálogo tiene stock suficiente. Sin reposiciones urgentes.
                  </p>
                )}

                {stockBajo.length > 0 && (
                  <ul className="dash-stock">
                    {stockBajo.map((producto) => {
                      const stock = Number(producto.stock ?? 0);
                      return (
                        <li key={producto.idProducto} className="dash-stock-item">
                          <span className="dash-stock-nombre" title={producto.nombre}>
                            {recortar(producto.nombre, 24)}
                          </span>
                          <span className={`dash-stock-badge${stock === 0 ? ' critico' : ''}`}>
                            {stock === 0 ? 'Agotado' : `${stock} uds.`}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                )}

                <Link className="dash-enlace" to="/admin/productos">
                  Gestionar inventario
                  <ArrowUpRight size={15} aria-hidden="true" />
                </Link>
              </article>

              <article className="dash-panel dash-compacto" aria-label="Accesos rápidos de gestión">
                <header className="dash-panel-cabecera">
                  <div>
                    <h2>Accesos rápidos</h2>
                    <p className="small muted">Las tareas que más usas, a un clic.</p>
                  </div>
                </header>

                <div className="dash-accesos">
                  <Link className="dash-acceso" to="/admin/productos">
                    <span className="dash-acceso-icono azul" aria-hidden="true"><PackagePlus size={17} /></span>
                    Nuevo producto
                  </Link>
                  <Link className="dash-acceso" to="/admin/facturacion">
                    <span className="dash-acceso-icono violeta" aria-hidden="true"><FileText size={17} /></span>
                    Facturación
                  </Link>
                  <Link className="dash-acceso" to="/admin/ventas">
                    <span className="dash-acceso-icono esmeralda" aria-hidden="true"><Receipt size={17} /></span>
                    Historial de ventas
                  </Link>
                </div>
              </article>
            </div>
          </section>
        </>
      )}
    </main>
  );
}
