
import React, { useState, useEffect, useRef } from 'react';
import { Plus, Trash2, Send } from 'lucide-react';
import axios from 'axios';
import { toast } from 'react-hot-toast';



// --- FUNCIONES TRADUCTORAS (MAPERS) ---
// Traduce el estado de React al formato que la API de .NET espera.
const mapCotizacionToProforma = (cotizacionData, totalGeneral) => {
    return {
        ruc: cotizacionData.empresa.ruc,
        quoteNumber: parseInt(cotizacionData.numeroCotizacion) || 0,
        sector: cotizacionData.sector,
        project: cotizacionData.proyecto,
        customer: cotizacionData.cliente.nombre,
        company: cotizacionData.empresa.nombre,
        issuedBy: cotizacionData.emitidoPor,
        email: cotizacionData.correo,
        amount: totalGeneral,
        total: totalGeneral,
        currency: cotizacionData.moneda,
        methodOfPayment: cotizacionData.formaPago,
        note: cotizacionData.nota,
        accountToDeposit: cotizacionData.cuentaBancaria.numero,
        logoUrl: cotizacionData.empresa.logo,
        pay: cotizacionData.pago,
        movil: cotizacionData.telefono,
        bank: cotizacionData.cuentaBancaria.banco,
        cci: cotizacionData.cuentaBancaria.cci,
        holder: cotizacionData.cuentaBancaria.titular,
        items: cotizacionData.items.map(item => ({
            cantidad: parseInt(item.cantidad) || 0,
            descripcion: item.descripcion || '',
            costo: parseFloat(item.costo) || 0,
            total: parseFloat(item.total) || 0
        })),
    };
};


// Traduce los datos que vienen de la API de .NET al formato del estado de React.
const mapProformaToCotizacionState = (proformaFromApi) => {
    console.log('[MAPPER] Datos recibidos de la API:', proformaFromApi);
    console.log('[MAPPER] La propiedad "items" es:', proformaFromApi.items);
    console.log('[MAPPER] La propiedad "company" es:', proformaFromApi.company);
    return {
        empresa: { nombre: proformaFromApi.company, ruc: proformaFromApi.ruc, logo: proformaFromApi.logoUrl },
        numeroCotizacion: proformaFromApi.quoteNumber.toString(),
        sector: proformaFromApi.sector,
        proyecto: proformaFromApi.project,
        cliente: { nombre: proformaFromApi.customer, contacto: '' },
        emitidoPor: proformaFromApi.issuedBy,
        correo: proformaFromApi.email,
        pago: proformaFromApi.pay || '',
        telefono: proformaFromApi.movil || '',
        items: proformaFromApi.items && proformaFromApi.items.length > 0
            ? proformaFromApi.items.map((item, index) => ({ ...item, id: item.id || (index + 1) * -1 }))
            : [{ id: 1, cantidad: '', descripcion: '', costo: '', total: '' }],
        moneda: proformaFromApi.currency,
        formaPago: proformaFromApi.methodOfPayment,
        nota: proformaFromApi.note,
        cuentaBancaria: {
            banco: proformaFromApi.bank || '',
            numero: proformaFromApi.accountToDeposit,
            cci: proformaFromApi.cci || '',
            titular: proformaFromApi.holder || ''
        }
    };
};

const initialState = {
    empresa: { nombre: 'SISTEMPRO SAC', ruc: '20613432869', logo: '' },
    numeroCotizacion: '',
    sector: '',
    proyecto: '',
    cliente: { nombre: '', contacto: '' },
    emitidoPor: '',
    correo: '',
    pago: '',
    telefono: '',
    items: [{ id: 1, cantidad: '', descripcion: '', costo: '', total: '' }],
    moneda: 'Soles',
    formaPago: 'Transferencia',
    nota: 'El precio cotizado no incluye IGV.',
    cuentaBancaria: { banco: 'BCP', numero: '315-7105964030', cci: '00231500710596403001', titular: 'SISTEMPRO SAC' }
};

// --- COMPONENTE DEL FORMULARIO ---
export default function ProformaForm({ proformaToEdit, onSave, onClose }) {
    const [logoUrl, setLogoUrl] = useState('');
    const [logoFile, setLogoFile] = useState(null);
    const [cotizacion, setCotizacion] = useState(initialState);
    const textareaRefs = useRef({});

    useEffect(() => {
        if (proformaToEdit) {
            const estadoParaFormulario = mapProformaToCotizacionState(proformaToEdit);
            setCotizacion(estadoParaFormulario);
            if (proformaToEdit.logoUrl) {
                setLogoUrl(proformaToEdit.logoUrl);
            }
        } else {
            setCotizacion(initialState);
            setLogoUrl('');
            setLogoFile(null);
        }
    }, [proformaToEdit]);

    useEffect(() => {
        cotizacion.items.forEach(item => {
            const textarea = textareaRefs.current[item.id];
            if (textarea && item.descripcion) {
                setTimeout(() => {
                    textarea.style.height = 'auto';
                    textarea.style.height = Math.min(textarea.scrollHeight, 150) + 'px';
                }, 0);
            }
        });
    }, [cotizacion.items]);

    const handleTextareaChange = (id, valor) => {
        actualizarItem(id, 'descripcion', valor);

        // Auto-expandir el textarea
        const textarea = textareaRefs.current[id];
        if (textarea) {
            textarea.style.height = 'auto';
            textarea.style.height = Math.min(textarea.scrollHeight, 150) + 'px';
        }
    };

    const handleLogoUpload = (e) => {
        const file = e.target.files[0];
        if (file) {
            setLogoFile(file);
            const reader = new FileReader();
            reader.onloadend = () => { setLogoUrl(reader.result); };
            reader.readAsDataURL(file);
        }
    };

    const agregarItem = () => {
        const nuevoItem = { id: Math.random(), cantidad: '', descripcion: '', costo: '', total: '' };
        setCotizacion({ ...cotizacion, items: [...cotizacion.items, nuevoItem] });
    };
    const eliminarItem = (id) => {
        if (cotizacion.items.length === 1) {
            setCotizacion({ ...cotizacion, items: [{ id: 1, cantidad: '', descripcion: '', costo: '', total: '' }] });
            return;
        }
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

    const handleSave = async () => {
        let finalLogoUrl = proformaToEdit?.logoUrl || cotizacion.empresa.logo;
        if (logoFile) {
            const formData = new FormData();
            formData.append('file', logoFile);
            try {
                // const uploadResponse = await axios.post('${process.env.REACT_APP_API_URL}/api/files/upload', formData);
                const uploadResponse = await axios.post(`${process.env.REACT_APP_API_URL}/api/files/upload`, formData);
                finalLogoUrl = uploadResponse.data.url;
            } catch (error) {
                toast.error("Hubo un problema al subir el logo.");
                return;
            }
        }

        const cotizacionConLogoFinal = { ...cotizacion, empresa: { ...cotizacion.empresa, logo: finalLogoUrl } };
        const proformaParaApi = mapCotizacionToProforma(cotizacionConLogoFinal, totalGeneral);

        const savePromise = proformaToEdit
            ? axios.put(`${process.env.REACT_APP_API_URL}/api/Cotizacion/${proformaToEdit.id}`, proformaParaApi)
            : axios.post(`${process.env.REACT_APP_API_URL}/api/Cotizacion`, proformaParaApi);

        await toast.promise(savePromise, {
            loading: 'Guardando...',
            success: () => {
                onSave();
                return proformaToEdit ? '¡Proforma actualizada!' : '¡Proforma creada con éxito!';
            },
            error: 'No se pudo guardar la proforma.'
        });
    };

    return (
        <div className="p-4 max-h-[90vh] overflow-y-auto bg-gray-100">
            <div className="max-w-6xl mx-auto bg-white rounded-lg shadow-xl">
                <div className="bg-gradient-to-r from-blue-900 to-blue-700 text-white p-4 flex justify-between items-center rounded-t-lg sticky top-0 z-10">
                    <h2 className="text-2xl font-bold">{proformaToEdit ? `Editando Cotización #${proformaToEdit.quoteNumber}` : 'Crear Nueva Cotización'}</h2>
                    <button onClick={onClose} className="text-white font-bold text-2xl hover:text-gray-300">&times;</button>
                </div>

                <div className="p-4">
                    <div className="bg-gradient-to-r from-blue-900 to-blue-700 text-white p-8 flex justify-between items-center rounded-t-lg">
                        <div className="flex items-center gap-6">
                            {logoUrl ? <img src={logoUrl} alt="Logo" className="h-20 w-20 object-contain bg-white p-2 rounded" /> : (
                                <div className="h-20 w-20 bg-white bg-opacity-20 rounded flex items-center justify-center">
                                    <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" id="logoInput" />
                                    <label htmlFor="logoInput" className="cursor-pointer text-xs text-center">Subir Logo</label>
                                </div>
                            )}
                            <div>
                                <input type="text" placeholder="Nombre de la empresa" value={cotizacion.empresa.nombre} onChange={(e) => actualizarEmpresa('nombre', e.target.value)} className="bg-transparent text-white text-2xl font-bold placeholder-blue-100 border-b-2 border-blue-300 focus:outline-none w-full" />
                                <p className="text-sm text-blue-100 mt-2">Servicios Eléctricos y Telecomunicaciones</p>
                            </div>
                        </div>
                        <div className="text-right"><h1 className="text-4xl font-bold">COTIZACIÓN</h1></div>
                    </div>
                    <div className="border border-gray-300">
                        <table className="w-full text-sm"><tbody>
                            <tr className="border-b"><td className="font-bold bg-gray-100 p-3 w-1/4">EMPRESA</td><td className="p-3" colSpan="3"><input type="text" value={cotizacion.empresa.nombre} onChange={(e) => actualizarEmpresa('nombre', e.target.value)} className="border-b border-gray-300 focus:outline-none w-full" /></td></tr>
                            <tr className="border-b"><td className="font-bold bg-gray-100 p-3">RUC</td><td className="p-3"><input type="text" value={cotizacion.empresa.ruc} onChange={(e) => actualizarEmpresa('ruc', e.target.value)} className="border-b border-gray-300 focus:outline-none w-full" /></td><td className="font-bold bg-gray-100 p-3">PAGO</td><td className="p-3"><input type="text" value={cotizacion.pago} onChange={(e) => actualizarCotizacion('pago', e.target.value)} className="border-b border-gray-300 focus:outline-none w-full" /></td></tr>
                            <tr className="border-b"><td className="font-bold bg-gray-100 p-3">NÚMERO DE COTIZACIÓN</td><td className="p-3"><input type="text" value={cotizacion.numeroCotizacion} onChange={(e) => actualizarCotizacion('numeroCotizacion', e.target.value)} className="border-b border-gray-300 focus:outline-none w-full" /></td><td className="font-bold bg-gray-100 p-3">TELÉFONO</td><td className="p-3"><input type="text" value={cotizacion.telefono} onChange={(e) => actualizarCotizacion('telefono', e.target.value)} className="border-b border-gray-300 focus:outline-none w-full" /></td></tr>
                            <tr className="border-b"><td className="font-bold bg-gray-100 p-3">SECTOR</td><td className="p-3" colSpan="3"><input type="text" value={cotizacion.sector} onChange={(e) => actualizarCotizacion('sector', e.target.value)} className="border-b border-gray-300 focus:outline-none w-full" /></td></tr>
                            <tr className="border-b"><td className="font-bold bg-gray-100 p-3">PROYECTO</td><td className="p-3 border-r" colSpan="3"><input type="text" value={cotizacion.proyecto} onChange={(e) => actualizarCotizacion('proyecto', e.target.value)} className="border-b border-gray-300 focus:outline-none w-full" /></td></tr>
                            <tr className="border-b"><td className="font-bold bg-gray-100 p-3">CLIENTE</td><td className="p-3 border-r" colSpan="3"><input type="text" value={cotizacion.cliente.nombre} onChange={(e) => actualizarCliente('nombre', e.target.value)} className="border-b border-gray-300 focus:outline-none w-full" /></td></tr>
                            <tr className="border-b"><td className="font-bold bg-gray-100 p-3">EMITIDO POR</td><td className="p-3 border-r" colSpan="3"><input type="text" value={cotizacion.emitidoPor} onChange={(e) => actualizarCotizacion('emitidoPor', e.target.value)} className="border-b border-gray-300 focus:outline-none w-full" /></td></tr>
                            <tr><td className="font-bold bg-gray-100 p-3">CORREO</td><td className="p-3 border-r" colSpan="3"><input type="email" value={cotizacion.correo} onChange={(e) => actualizarCotizacion('correo', e.target.value)} className="border-b border-gray-300 focus:outline-none w-full text-blue-600" /></td></tr>
                        </tbody></table>
                    </div>
                    <div className="overflow-x-auto my-6">
                        <h3 className="text-lg font-bold mb-2">Items de la Cotización</h3>
                        <table className="w-full border-collapse border border-gray-400">
                            <thead><tr className="bg-blue-700 text-white"><th className="border border-gray-400 p-2 text-left">Cant</th><th className="border border-gray-400 p-2 text-left">Descripción</th><th className="border border-gray-400 p-2 text-right">Costo</th><th className="border border-gray-400 p-2 text-right">Total</th><th className="border border-gray-400 p-2 text-center">Acción</th></tr></thead>
                            <tbody>
                                {cotizacion.items.map((item) => (
                                    <tr key={item.id} className="hover:bg-gray-50">
                                        <td className="border border-gray-400 p-2"><input type="number" value={item.cantidad} onChange={(e) => actualizarItem(item.id, 'cantidad', e.target.value)} className="w-20 border border-gray-300 p-1 text-center" /></td>
                                        <td className="border border-gray-400 p-2">
                                            <textarea
                                                ref={(el) => textareaRefs.current[item.id] = el}
                                                placeholder="Descripción del servicio o producto"
                                                value={item.descripcion}
                                                onChange={(e) => handleTextareaChange(item.id, e.target.value)}
                                                className="w-full border border-gray-300 p-1 resize-none overflow-hidden font-sans"
                                                style={{
                                                    minHeight: '40px',
                                                    maxHeight: '150px'
                                                }}
                                                rows="1"
                                            />
                                        </td>
                                        {/* <td className="border border-gray-400 p-2"><input type="text" placeholder="Descripción del servicio o producto" value={item.descripcion} onChange={(e) => actualizarItem(item.id, 'descripcion', e.target.value)} className="w-full border border-gray-300 p-1" /></td> */}
                                        <td className="border border-gray-400 p-2"><input type="number" value={item.costo} onChange={(e) => actualizarItem(item.id, 'costo', e.target.value)} className="w-32 border border-gray-300 p-1 text-right" /></td>
                                        <td className="border border-gray-400 p-2 text-right font-semibold">{`S/ ${(item.total || 0).toFixed(2)}`}</td>
                                        <td className="border border-gray-400 p-2 text-center"><button onClick={() => eliminarItem(item.id)} className="text-red-600 hover:text-red-800"><Trash2 size={18} /></button></td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    <div className="mb-6"><button onClick={agregarItem} className="flex items-center gap-2 bg-blue-700 text-white px-4 py-2 rounded hover:bg-blue-800 transition"><Plus size={18} /> Agregar Item</button></div>
                    <div className="flex justify-end mb-6"><div className="bg-yellow-300 border-2 border-yellow-400 p-4 w-64"><div className="flex justify-between text-lg font-bold"><span>Total General</span><span>{`S/ ${totalGeneral.toFixed(2)}`}</span></div></div></div>
                    <div className="mx-6 mb-6 border border-gray-300 p-4">
                        <table className="w-full text-sm"><tbody>
                            <tr className="border-b"><td className="font-bold p-2 w-1/3">MONEDA</td><td className="p-2">{cotizacion.moneda}</td></tr>
                            <tr className="border-b"><td className="font-bold p-2">FORMA DE PAGO</td><td className="p-2"><input type="text" value={cotizacion.formaPago} onChange={(e) => actualizarCotizacion('formaPago', e.target.value)} className="border-b border-gray-300 focus:outline-none" /></td></tr>
                            <tr><td className="font-bold p-2">NOTA</td><td className="p-2"><input type="text" value={cotizacion.nota} onChange={(e) => actualizarCotizacion('nota', e.target.value)} className="border-b border-gray-300 focus:outline-none w-full" /></td></tr>
                        </tbody></table>
                    </div>
                    <div className="mx-6 mb-6 border border-gray-300 p-4">
                        <h3 className="font-bold text-lg mb-4">CUENTA A DEPOSITAR</h3>
                        <table className="w-full text-sm"><tbody>
                            <tr className="border-b"><td className="font-bold p-2 w-1/4">BANCO</td><td className="p-2"><input type="text" value={cotizacion.cuentaBancaria.banco} onChange={(e) => actualizarCuenta('banco', e.target.value)} className="border-b border-gray-300 focus:outline-none" /></td></tr>
                            <tr className="border-b"><td className="font-bold p-2">NÚMERO DE CUENTA</td><td className="p-2"><input type="text" value={cotizacion.cuentaBancaria.numero} onChange={(e) => actualizarCuenta('numero', e.target.value)} className="border-b border-gray-300 focus:outline-none" /></td></tr>
                            <tr className="border-b"><td className="font-bold p-2">CCI</td><td className="p-2"><input type="text" value={cotizacion.cuentaBancaria.cci} onChange={(e) => actualizarCuenta('cci', e.target.value)} className="border-b border-gray-300 focus:outline-none" /></td></tr>
                            <tr><td className="font-bold p-2">TITULAR</td><td className="p-2"><input type="text" value={cotizacion.cuentaBancaria.titular} onChange={(e) => actualizarCuenta('titular', e.target.value)} className="border-b border-gray-300 focus:outline-none" /></td></tr>
                        </tbody></table>
                    </div>
                </div>

                <div className="flex gap-4 justify-center p-4 border-t sticky bottom-0 bg-white z-10">
                    <button onClick={handleSave} className="flex items-center gap-2 bg-blue-700 text-white px-6 py-3 rounded hover:bg-blue-800 transition font-semibold">
                        <Send size={20} /> {proformaToEdit ? 'Guardar Cambios' : 'Crear Cotización'}
                    </button>
                    <button type="button" onClick={onClose} className="flex items-center gap-2 bg-gray-600 text-white px-6 py-3 rounded hover:bg-gray-700 transition font-semibold">
                        Cancelar
                    </button>
                </div>
            </div>
        </div>
    );
}