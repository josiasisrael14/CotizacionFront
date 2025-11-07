
import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Modal from 'react-modal';
import { Toaster, toast } from 'react-hot-toast';
import ProformaList from './ProformaList';
import ProformaForm from './ProformaForm';
import { FileText, Plus } from 'lucide-react';

const customModalStyles = {
  content: {
    top: '50%', left: '50%', right: 'auto', bottom: 'auto',
    marginRight: '-50%', transform: 'translate(-50%, -50%)',
    width: '90%', maxWidth: '1100px', padding: '0', border: 'none',
    borderRadius: '8px' // Añadimos bordes redondeados al modal
  },
  overlay: {
    backgroundColor: 'rgba(0, 0, 0, 0.75)'
  }
};
Modal.setAppElement('#root');

export default function App() {
  const [proformas, setProformas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [proformaToEdit, setProformaToEdit] = useState(null);

  // --- FUNCIÓN COMPLETA PARA CARGAR DATOS ---
  // Esta es la función que faltaba completar en la respuesta anterior.
  const fetchProformas = async () => {
    setLoading(true);
    try {
      // Hacemos la única llamada necesaria para traer todas las proformas.
      // const response = await axios.get('http://localhost:5009/api/Cotizacion');
      const response = await axios.get(`${process.env.REACT_APP_API_URL}/api/Cotizacion`);
      // Guardamos los datos recibidos en el estado.
      setProformas(response.data);
      console.log("Datos para la tabla cargados:", response.data);

    } catch (error) {
      toast.error("No se pudieron cargar las proformas. Revisa la consola F12.");
      console.error("Error al llamar a la API:", error);
    }
    setLoading(false);
  };

  // --- EFECTO PARA CARGAR DATOS INICIALES ---
  useEffect(() => {
    fetchProformas();
  }, []);

  // --- MANEJADORES DE MODAL Y EVENTOS ---
  const handleOpenModalForNew = () => {
    setProformaToEdit(null);
    setIsModalOpen(true);
  };

  const handleOpenModalForEdit = (proforma) => {
    setProformaToEdit(proforma);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setProformaToEdit(null);
  };

  const handleSaveSuccess = () => {
    fetchProformas(); // Refresca la tabla después de guardar.
    handleCloseModal();
  };
  // <div className="min-h-screen bg-slate-100 text-slate-800 p-4 sm:p-6 lg:p-8">

  return (
    <div className="min-h-screen bg-gray-50 text-slate-800 p-4 sm:p-6 lg:p-8 bg-gradient-to-br from-indigo-50 via-white to-cyan-50">
      <Toaster position="top-right" toastOptions={{
        success: { style: { background: '#28a745', color: 'white' } },
        error: { style: { background: '#dc3545', color: 'white' } },
      }} />

      <div className="max-w-7xl mx-auto">
        <header className="mb-8">
          <div className="flex items-center gap-3">
            <FileText className="text-blue-600" size={32} />
            <h1 className="text-3xl font-bold text-slate-900">Panel de Cotizaciones</h1>
          </div>
          <p className="text-slate-500 mt-1">Administra, crea y edita tus proformas registradas.</p>
        </header>

        <main className="bg-white rounded-xl shadow-lg">
          <div className="p-6 flex justify-between items-center border-b border-slate-200">
            <h2 className="text-xl font-semibold text-slate-700">Proformas Registradas</h2>
            <button
              onClick={handleOpenModalForNew}
              className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
            >
              <Plus size={18} />
              <span>Nueva Proforma</span>
            </button>
          </div>

          <div className="p-4">
            {loading ? (
              <div className="text-center text-slate-500 py-8">
                <p>Cargando datos...</p>
                {/* Opcional: puedes añadir un spinner de carga aquí */}
              </div>
            ) : (
              <ProformaList
                proformas={proformas}
                onEdit={handleOpenModalForEdit}
                onDeleteSuccess={fetchProformas}
              />
            )}
          </div>
        </main>
      </div>

      <Modal
        isOpen={isModalOpen}
        onRequestClose={handleCloseModal}
        style={customModalStyles}
        contentLabel="Formulario de Proforma"
      >
        <ProformaForm
          proformaToEdit={proformaToEdit}
          onSave={handleSaveSuccess}
          onClose={handleCloseModal}
        />
      </Modal>
    </div>
  );
}