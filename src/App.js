import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Download, Send } from 'lucide-react';
import axios from 'axios';

// ===================================================================================
// FUNCIONES AUXILIARES (TRADUCTORAS)
// Las ponemos fuera del componente para que no se vuelvan a crear en cada renderizado.
// ===================================================================================

/**
 * Traduce los datos del estado de React al formato plano que la API de .NET espera.
 * Se usa al ENVIAR (POST) una proforma.
 */
const mapCotizacionToProforma = (cotizacionData, totalGeneral) => {
  return {
    ruc: cotizacionData.empresa.ruc,
    quoteNumber: parseInt(cotizacionData.numeroCotizacion) || 0,
    sector: cotizacionData.sector,
    project: cotizacionData.proyecto,
    customer: cotizacionData.cliente.nombre,
    issuedBy: cotizacionData.emitidoPor,
    email: cotizacionData.correo,
    amount: totalGeneral,
    description: "Proforma generada desde el frontend",
    costo: 0,
    subTotal: 0,
    total: totalGeneral,
    currency: cotizacionData.moneda,
    methodOfPayment: cotizacionData.formaPago,
    note: cotizacionData.nota,
    accountToDeposit: cotizacionData.cuentaBancaria.numero,
    logoUrl: cotizacionData.empresa.logo,
  };
};

/**
 * Traduce los datos planos que vienen de la API de .NET al formato anidado del estado de React.
 * Se usa al CARGAR (GET) una proforma.
 */
const mapProformaToCotizacionState = (proformaFromApi) => {
  return {
    empresa: {
      nombre: proformaFromApi.customer,
      ruc: proformaFromApi.ruc,
      logo: proformaFromApi.logoUrl
    },
    numeroCotizacion: proformaFromApi.quoteNumber.toString(),
    sector: proformaFromApi.sector,
    proyecto: proformaFromApi.project,
    cliente: {
      nombre: proformaFromApi.customer,
      contacto: '' // Este campo no existe en tu API, lo dejamos vacío
    },
    emitidoPor: proformaFromApi.issuedBy,
    correo: proformaFromApi.email,
    pago: '',
    telefono: '',
    credito: '',
    items: [], // Por ahora no manejamos items desde el backend, podrías añadir esta lógica después
    moneda: proformaFromApi.currency,
    formaPago: proformaFromApi.methodOfPayment,
    nota: proformaFromApi.note,
    cuentaBancaria: {
      banco: '',
      numero: proformaFromApi.accountToDeposit,
      cci: '',
      titular: ''
    }
  };
};


// ===================================================================================
// COMPONENTE PRINCIPAL
// ===================================================================================
export default function ModeloCotizacion() {
  const [logoUrl, setLogoUrl] = useState('');
  const [cotizacion, setCotizacion] = useState({
    empresa: { nombre: '', ruc: '', logo: '' },
    numeroCotizacion: '',
    sector: '',
    proyecto: '',
    cliente: { nombre: '', contacto: '' },
    emitidoPor: '',
    correo: '',
    pago: '',
    telefono: '',
    credito: '',
    items: [{ id: 1, cantidad: '', descripcion: '', costo: '', total: '' }],
    moneda: 'Soles',
    formaPago: '',
    nota: '',
    cuentaBancaria: { banco: '', numero: '', cci: '', titular: '' }
  });

  // --- EFECTO PARA CARGAR DATOS INICIALES ---
  // Este código se ejecuta UNA SOLA VEZ cuando el componente aparece en pantalla.
  useEffect(() => {
    const cargarDatosIniciales = async () => {
      try {
        console.log("Cargando proformas existentes desde la API...");
        const response = await axios.get('http://localhost:5009/api/Cotizacion');

        if (response.data && response.data.length > 0) {
          console.log("Se encontraron proformas. Cargando la primera en el formulario:", response.data[0]);
          const primeraProforma = response.data[0];
          const estadoParaFormulario = mapProformaToCotizacionState(primeraProforma);
          setCotizacion(estadoParaFormulario);

          if (primeraProforma.logoUrl) {
            setLogoUrl(primeraProforma.logoUrl);
          }
        } else {
          console.log("No se encontraron proformas existentes en la base de datos.");
        }
      } catch (error) {
        console.error("Error al cargar las proformas. Asegúrate de que la API de .NET esté funcionando.", error);
      }
    };

    cargarDatosIniciales();
  }, []); // El array vacío [] asegura que esto se ejecute SOLO UNA VEZ.


  // --- MANEJADORES DE EVENTOS DEL FORMULARIO ---
  const handleLogoUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const logoBase64 = reader.result;
        setLogoUrl(logoBase64);
        setCotizacion({ ...cotizacion, empresa: { ...cotizacion.empresa, logo: logoBase64 } });
      };
      reader.readAsDataURL(file);
    }
  };

  const agregarItem = () => {
    const nuevoItem = {
      id: Math.max(...cotizacion.items.map(i => i.id), 0) + 1,
      cantidad: '', descripcion: '', costo: '', total: ''
    };
    setCotizacion({ ...cotizacion, items: [...cotizacion.items, nuevoItem] });
  };

  const eliminarItem = (id) => {
    setCotizacion({ ...cotizacion, items: cotizacion.items.filter(item => item.id !== id) });
  };

  const actualizarItem = (id, campo, valor) => {
    setCotizacion({
      ...cotizacion,
      items: cotizacion.items.map(item => {
        if (item.id === id) {
          const updatedItem = { ...item, [campo]: valor };
          if (campo === 'cantidad' || campo === 'costo') {
            updatedItem.total = (parseFloat(updatedItem.cantidad) || 0) * (parseFloat(updatedItem.costo) || 0);
          }
          return updatedItem;
        }
        return item;
      })
    });
  };

  const actualizarCotizacion = (campo, valor) => setCotizacion({ ...cotizacion, [campo]: valor });
  const actualizarEmpresa = (campo, valor) => setCotizacion({ ...cotizacion, empresa: { ...cotizacion.empresa, [campo]: valor } });
  const actualizarCliente = (campo, valor) => setCotizacion({ ...cotizacion, cliente: { ...cotizacion.cliente, [campo]: valor } });
  const actualizarCuenta = (campo, valor) => setCotizacion({ ...cotizacion, cuentaBancaria: { ...cotizacion.cuentaBancaria, [campo]: valor } });

  const totalGeneral = cotizacion.items.reduce((sum, item) => sum + (parseFloat(item.total) || 0), 0);

  // --- FUNCIÓN PARA ENVIAR DATOS A LA API ---
  const enviarCotizacion = async () => {
    const proformaParaApi = mapCotizacionToProforma(cotizacion, totalGeneral);
    console.log('Datos que se enviarán a la API:', proformaParaApi);

    try {
      const response = await axios.post('http://localhost:5009/api/Cotizacion', proformaParaApi);
      console.log('Respuesta de la API:', response.data);
      alert(`¡Proforma creada con éxito! El nuevo ID es: ${response.data.id}`);
    } catch (error) {
      console.error('¡Hubo un error al enviar la cotización!', error);
      if (error.response) {
        alert(`Error del servidor: ${error.response.status}. Revisa la consola F12 para más detalles.`);
        console.error("Detalles del error:", error.response.data);
      } else if (error.request) {
        alert('No se pudo conectar con el servidor. ¿La API de .NET está funcionando?');
      } else {
        alert('Ocurrió un error inesperado al preparar la solicitud. Revisa la consola F12.');
      }
    }
  };

  // --- RENDERIZADO DEL COMPONENTE (JSX) ---
  return (
    <div className="min-h-screen bg-gray-100 p-6">
      <div className="max-w-6xl mx-auto bg-white rounded-lg shadow-xl">
        {/* Encabezado con Logo y Título */}
        <div className="bg-gradient-to-r from-blue-900 to-blue-700 text-white p-8 flex justify-between items-center rounded-t-lg">
          <div className="flex items-center gap-6">
            {logoUrl ? (
              <img src={logoUrl} alt="Logo" className="h-20 w-20 object-contain bg-white p-2 rounded" />
            ) : (
              <div className="h-20 w-20 bg-white bg-opacity-20 rounded flex items-center justify-center">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleLogoUpload}
                  className="hidden"
                  id="logoInput"
                />
                <label htmlFor="logoInput" className="cursor-pointer text-xs text-center">
                  Subir Logo
                </label>
              </div>
            )}
            <div>
              <input
                type="text"
                placeholder="Nombre de la empresa"
                value={cotizacion.empresa.nombre}
                onChange={(e) => actualizarEmpresa('nombre', e.target.value)}
                className="bg-transparent text-white text-2xl font-bold placeholder-blue-100 border-b-2 border-blue-300 focus:outline-none w-full"
              />
              <p className="text-sm text-blue-100 mt-2">Servicios Eléctricos y Telecomunicaciones</p>
            </div>
          </div>
          <div className="text-right">
            <h1 className="text-4xl font-bold">COTIZACIÓN</h1>
          </div>
        </div>

        {/* Información de la Empresa y Cotización */}
        <div className="border border-gray-300">
          <table className="w-full text-sm">
            <tbody>
              <tr className="border-b">
                <td className="font-bold bg-gray-100 p-3 w-1/4">EMPRESA</td>
                <td className="p-3" colSpan="3">
                  <input
                    type="text"
                    value={cotizacion.empresa.nombre}
                    onChange={(e) => actualizarEmpresa('nombre', e.target.value)}
                    className="border-b border-gray-300 focus:outline-none w-full"
                  />
                </td>
              </tr>
              <tr className="border-b">
                <td className="font-bold bg-gray-100 p-3">RUC</td>
                <td className="p-3">
                  <input
                    type="text"
                    value={cotizacion.empresa.ruc}
                    onChange={(e) => actualizarEmpresa('ruc', e.target.value)}
                    className="border-b border-gray-300 focus:outline-none w-full"
                  />
                </td>
                <td className="font-bold bg-gray-100 p-3">PAGO</td>
                <td className="p-3">
                  <input
                    type="text"
                    value={cotizacion.pago}
                    onChange={(e) => actualizarCotizacion('pago', e.target.value)}
                    className="border-b border-gray-300 focus:outline-none w-full"
                  />
                </td>
              </tr>
              <tr className="border-b">
                <td className="font-bold bg-gray-100 p-3">NÚMERO DE COTIZACIÓN</td>
                <td className="p-3">
                  <input
                    type="text"
                    value={cotizacion.numeroCotizacion}
                    onChange={(e) => actualizarCotizacion('numeroCotizacion', e.target.value)}
                    className="border-b border-gray-300 focus:outline-none w-full"
                  />
                </td>
                <td className="font-bold bg-gray-100 p-3">TELÉFONO</td>
                <td className="p-3">
                  <input
                    type="text"
                    value={cotizacion.telefono}
                    onChange={(e) => actualizarCotizacion('telefono', e.target.value)}
                    className="border-b border-gray-300 focus:outline-none w-full"
                  />
                </td>
              </tr>
              <tr className="border-b">
                <td className="font-bold bg-gray-100 p-3">SECTOR</td>
                <td className="p-3">
                  <input
                    type="text"
                    value={cotizacion.sector}
                    onChange={(e) => actualizarCotizacion('sector', e.target.value)}
                    className="border-b border-gray-300 focus:outline-none w-full"
                  />
                </td>
                <td className="font-bold bg-gray-100 p-3">CRÉDITO</td>
                <td className="p-3">
                  <input
                    type="text"
                    value={cotizacion.credito}
                    onChange={(e) => actualizarCotizacion('credito', e.target.value)}
                    className="border-b border-gray-300 focus:outline-none w-full"
                  />
                </td>
              </tr>
              <tr className="border-b">
                <td className="font-bold bg-gray-100 p-3">PROYECTO</td>
                <td className="p-3 border-r" colSpan="3">
                  <input
                    type="text"
                    value={cotizacion.proyecto}
                    onChange={(e) => actualizarCotizacion('proyecto', e.target.value)}
                    className="border-b border-gray-300 focus:outline-none w-full"
                  />
                </td>
              </tr>
              <tr className="border-b">
                <td className="font-bold bg-gray-100 p-3">CLIENTE</td>
                <td className="p-3 border-r" colSpan="3">
                  <input
                    type="text"
                    value={cotizacion.cliente.nombre}
                    onChange={(e) => actualizarCliente('nombre', e.target.value)}
                    className="border-b border-gray-300 focus:outline-none w-full"
                  />
                </td>
              </tr>
              <tr className="border-b">
                <td className="font-bold bg-gray-100 p-3">EMITIDO POR</td>
                <td className="p-3 border-r" colSpan="3">
                  <input
                    type="text"
                    value={cotizacion.emitidoPor}
                    onChange={(e) => actualizarCotizacion('emitidoPor', e.target.value)}
                    className="border-b border-gray-300 focus:outline-none w-full"
                  />
                </td>
              </tr>
              <tr>
                <td className="font-bold bg-gray-100 p-3">CORREO</td>
                <td className="p-3 border-r" colSpan="3">
                  <input
                    type="email"
                    value={cotizacion.correo}
                    onChange={(e) => actualizarCotizacion('correo', e.target.value)}
                    className="border-b border-gray-300 focus:outline-none w-full text-blue-600"
                  />
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Tabla de Items */}
        <div className="overflow-x-auto my-6 mx-6">
          <table className="w-full border-collapse border border-gray-400">
            <thead>
              <tr className="bg-blue-700 text-white">
                <th className="border border-gray-400 p-2 text-left">Cant</th>
                <th className="border border-gray-400 p-2 text-left">Descripción</th>
                <th className="border border-gray-400 p-2 text-right">Costo</th>
                <th className="border border-gray-400 p-2 text-right">Total</th>
                <th className="border border-gray-400 p-2 text-center">Acción</th>
              </tr>
            </thead>
            <tbody>
              {cotizacion.items.map((item) => (
                <tr key={item.id} className="hover:bg-gray-50">
                  <td className="border border-gray-400 p-2">
                    <input
                      type="number"
                      value={item.cantidad}
                      onChange={(e) => actualizarItem(item.id, 'cantidad', e.target.value)}
                      className="w-full border border-gray-300 p-1 text-center"
                    />
                  </td>
                  <td className="border border-gray-400 p-2">
                    <input
                      type="text"
                      placeholder="Descripción"
                      value={item.descripcion}
                      onChange={(e) => actualizarItem(item.id, 'descripcion', e.target.value)}
                      className="w-full border border-gray-300 p-1"
                    />
                  </td>
                  <td className="border border-gray-400 p-2">
                    <input
                      type="number"
                      value={item.costo}
                      onChange={(e) => actualizarItem(item.id, 'costo', e.target.value)}
                      className="w-full border border-gray-300 p-1 text-right"
                    />
                  </td>
                  <td className="border border-gray-400 p-2 text-right font-semibold">
                    {parseFloat(item.total || 0).toFixed(2)}
                  </td>
                  <td className="border border-gray-400 p-2 text-center">
                    <button
                      onClick={() => eliminarItem(item.id)}
                      className="text-red-600 hover:text-red-800"
                    >
                      <Trash2 size={18} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Botón Agregar Item */}
        <div className="mx-6 mb-6">
          <button
            onClick={agregarItem}
            className="flex items-center gap-2 bg-blue-700 text-white px-4 py-2 rounded hover:bg-blue-800 transition"
          >
            <Plus size={18} /> Agregar Item
          </button>
        </div>

        {/* Total */}
        <div className="mx-6 mb-6 flex justify-end">
          <div className="bg-yellow-300 border-2 border-yellow-400 p-4 w-64">
            <div className="flex justify-between text-lg font-bold">
              <span>Total</span>
              <span>{totalGeneral.toFixed(2)}</span>
            </div>
          </div>
        </div>

        {/* Información Adicional */}
        <div className="mx-6 mb-6 border border-gray-300 p-4">
          <table className="w-full text-sm">
            <tbody>
              <tr className="border-b">
                <td className="font-bold p-2 w-1/3">MONEDA</td>
                <td className="p-2">{cotizacion.moneda}</td>
              </tr>
              <tr className="border-b">
                <td className="font-bold p-2">FORMA DE PAGO</td>
                <td className="p-2">
                  <input
                    type="text"
                    value={cotizacion.formaPago}
                    onChange={(e) => actualizarCotizacion('formaPago', e.target.value)}
                    className="border-b border-gray-300 focus:outline-none"
                  />
                </td>
              </tr>
              <tr>
                <td className="font-bold p-2">NOTA</td>
                <td className="p-2">
                  <input
                    type="text"
                    value={cotizacion.nota}
                    onChange={(e) => actualizarCotizacion('nota', e.target.value)}
                    className="border-b border-gray-300 focus:outline-none w-full"
                  />
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Cuenta Bancaria */}
        <div className="mx-6 mb-6 border border-gray-300 p-4">
          <h3 className="font-bold text-lg mb-4">CUENTA A DEPOSITAR</h3>
          <table className="w-full text-sm">
            <tbody>
              <tr className="border-b">
                <td className="font-bold p-2 w-1/4">BANCO</td>
                <td className="p-2">
                  <input
                    type="text"
                    value={cotizacion.cuentaBancaria.banco}
                    onChange={(e) => actualizarCuenta('banco', e.target.value)}
                    className="border-b border-gray-300 focus:outline-none"
                  />
                </td>
              </tr>
              <tr className="border-b">
                <td className="font-bold p-2">NÚMERO DE CUENTA</td>
                <td className="p-2">
                  <input
                    type="text"
                    value={cotizacion.cuentaBancaria.numero}
                    onChange={(e) => actualizarCuenta('numero', e.target.value)}
                    className="border-b border-gray-300 focus:outline-none"
                  />
                </td>
              </tr>
              <tr className="border-b">
                <td className="font-bold p-2">CCI</td>
                <td className="p-2">
                  <input
                    type="text"
                    value={cotizacion.cuentaBancaria.cci}
                    onChange={(e) => actualizarCuenta('cci', e.target.value)}
                    className="border-b border-gray-300 focus:outline-none"
                  />
                </td>
              </tr>
              <tr>
                <td className="font-bold p-2">TITULAR</td>
                <td className="p-2">
                  <input
                    type="text"
                    value={cotizacion.cuentaBancaria.titular}
                    onChange={(e) => actualizarCuenta('titular', e.target.value)}
                    className="border-b border-gray-300 focus:outline-none"
                  />
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Botones de Acción */}
        <div className="flex gap-4 justify-center pb-8">
          <button
            onClick={enviarCotizacion}
            className="flex items-center gap-2 bg-blue-700 text-white px-6 py-3 rounded hover:bg-blue-800 transition font-semibold"
          >
            <Send size={20} /> Enviar Cotización
          </button>
          <button
            className="flex items-center gap-2 bg-gray-600 text-white px-6 py-3 rounded hover:bg-gray-700 transition font-semibold"
          >
            <Download size={20} /> Descargar PDF
          </button>
        </div>
      </div>
    </div>
  );
}