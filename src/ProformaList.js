import React from 'react';
import DataTable from 'react-data-table-component';
import { Edit, Trash2, Download } from 'lucide-react';
import { toast } from 'react-hot-toast';
import axios from 'axios';
import Swal from 'sweetalert2';
import withReactContent from 'sweetalert2-react-content';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

const MySwal = withReactContent(Swal);

// --- ESTILOS PERSONALIZADOS PARA LA TABLA ---
const customStyles = {
  header: {
    style: {
      minHeight: '56px',
    },
  },
  headRow: {
    style: {
      borderTopStyle: 'solid',
      borderTopWidth: '1px',
      borderTopColor: '#e2e8f0',
      backgroundColor: '#f8fafc',
    },
  },
  headCells: {
    style: {
      '&:not(:last-of-type)': {
        borderRightStyle: 'solid',
        borderRightWidth: '1px',
        borderRightColor: '#e2e8f0',
      },
      color: '#475569',
      fontSize: '14px',
      fontWeight: '600',
    },
  },
  cells: {
    style: {
      '&:not(:last-of-type)': {
        borderRightStyle: 'solid',
        borderRightWidth: '1px',
        borderRightColor: '#e2e8f0',
      },
      fontSize: '14px',
      color: '#334155',
      whiteSpace: 'normal',      // Permite saltos de línea
      wordWrap: 'break-word',    // Envuelve el texto automáticamente
      padding: '8px',            // Más espacio para que se vea mejor
    },
  },
};

// --- FUNCIÓN AUXILIAR PARA LA CARGA DE IMÁGENES ---
const toDataURL = (url) => {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.onload = function () {
      const reader = new FileReader();
      reader.onloadend = function () {
        resolve(reader.result);
      };
      reader.readAsDataURL(xhr.response);
    };
    xhr.onerror = reject;
    xhr.open('GET', url);
    xhr.responseType = 'blob';
    xhr.send();
  });
};

export default function ProformaList({ proformas, onEdit, onDeleteSuccess }) {

  const handleDelete = (id) => {
    MySwal.fire({
      title: '¿Estás seguro?',
      text: `¡No podrás revertir la eliminación de la proforma #${id}!`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#3085d6',
      cancelButtonColor: '#d33',
      confirmButtonText: 'Sí, ¡eliminar!',
      cancelButtonText: 'Cancelar'
    }).then((result) => {
      if (result.isConfirmed) {
        const deletePromise = axios.delete(`${process.env.REACT_APP_API_URL}/api/Cotizacion/${id}`);
        toast.promise(deletePromise, {
          loading: 'Eliminando proforma...',
          success: () => {
            onDeleteSuccess();
            return `Proforma #${id} eliminada con éxito.`;
          },
          error: 'No se pudo eliminar la proforma.'
        });
      }
    });
  };

  const handleDownloadPdf = async (proforma) => {
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    const margin = 15;

    let logoOffset = 0;
    if (proforma.logoUrl) {
      try {
        const logoBase64 = await toDataURL(proforma.logoUrl);
        doc.addImage(logoBase64, 'PNG', margin, 12, 25, 25);
        logoOffset = 30;
      } catch (error) {
        console.error("No se pudo cargar la imagen del logo para el PDF:", error);
      }
    }

    doc.setFillColor(30, 58, 138);
    doc.rect(0, 0, pageWidth, 45, 'F');

    doc.setFontSize(24);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(255, 255, 255);
    doc.text('COTIZACIÓN', pageWidth - margin, 20, { align: 'right' });
    doc.setFontSize(14);
    doc.text(`N° ${proforma.quoteNumber}`, pageWidth - margin, 30, { align: 'right' });

    doc.setFontSize(18);
    doc.text(proforma.company || 'Nombre Empresa', margin + logoOffset, 20);
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.text('Servicios Eléctricos y Telecomunicaciones', margin + logoOffset, 26);

    autoTable(doc, {
      body: [
        // EMPRESA y PAGO en la misma fila (Fila 1)
        [{ content: 'EMPRESA', styles: { fontStyle: 'bold' } }, proforma.company || '', { content: 'PAGO', styles: { fontStyle: 'bold' } }, proforma.pay || ''],
        // RUC y TELÉFONO en la misma fila (Fila 2)
        [{ content: 'RUC', styles: { fontStyle: 'bold' } }, proforma.ruc || '', { content: 'TELÉFONO', styles: { fontStyle: 'bold' } }, proforma.movil || ''],
        // NÚMERO DE COTIZACIÓN (Fila 3, valor ocupa 3 columnas)
        [{ content: 'NÚMERO DE COTIZACIÓN', styles: { fontStyle: 'bold' } }, { content: proforma.quoteNumber || '', colSpan: 3 }],
        // SECTOR (valor ocupa 3 columnas)
        [{ content: 'SECTOR', styles: { fontStyle: 'bold' } }, { content: proforma.sector || '', colSpan: 3 }],
        // PROYECTO (valor ocupa 3 columnas)
        [{ content: 'PROYECTO', styles: { fontStyle: 'bold' } }, { content: proforma.project || '', colSpan: 3 }],
        // CLIENTE (valor ocupa 3 columnas)
        [{ content: 'CLIENTE', styles: { fontStyle: 'bold' } }, { content: proforma.customer || '', colSpan: 3 }],
        // EMITIDO POR (valor ocupa 3 columnas)
        [{ content: 'EMITIDO POR', styles: { fontStyle: 'bold' } }, { content: proforma.issuedBy || '', colSpan: 3 }],
        // CORREO (valor ocupa 3 columnas)
        [{ content: 'CORREO', styles: { fontStyle: 'bold' } }, { content: proforma.email || '', styles: { textColor: [43, 108, 176] }, colSpan: 3 }],
      ],
      startY: 60,
      theme: 'plain', // Sin bordes
      styles: { fontSize: 9, cellPadding: 2 }, // No incluye lineColor ni lineWidth para asegurar la ausencia total de bordes
      columnStyles: {
        0: { cellWidth: 40, fontStyle: 'bold' }, // Etiqueta izquierda
        1: { cellWidth: 'auto' },               // Valor izquierda
        2: { cellWidth: 30, fontStyle: 'bold' }, // Etiqueta derecha
        3: { cellWidth: 'auto' }                // Valor derecha
      },
      didDrawPage: (data) => { data.table.head = []; }
    });


    let finalY = doc.lastAutoTable.finalY;
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text('Items de la Cotización', 14, finalY + 10);

    const itemTableHead = [
      { content: 'Cant', styles: { halign: 'center' } },
      'Descripción',
      { content: 'Costo Unitario', styles: { halign: 'right' } },
      { content: 'Total', styles: { halign: 'right' } },
    ];

    const itemTableBody = proforma.items.map(item => [
      { content: item.cantidad, styles: { halign: 'center' } },
      item.descripcion,
      { content: `S/ ${item.costo.toFixed(2)}`, styles: { halign: 'right' } },
      { content: `S/ ${item.total.toFixed(2)}`, styles: { halign: 'right', fontStyle: 'bold' } },
    ]);

    autoTable(doc, {
      head: [itemTableHead],
      body: itemTableBody,
      startY: finalY + 15,
      theme: 'striped',
      headStyles: {
        fillColor: [30, 58, 138],
        textColor: 255,
        fontStyle: 'bold'
      },
      columnStyles: {
        0: { halign: 'center', cellWidth: 15 },
        1: { },
        2: { halign: 'right', cellWidth: 35 },
        3: { halign: 'right', cellWidth: 35 }
      }
    });

    finalY = doc.lastAutoTable.finalY;

    doc.setFillColor(253, 224, 71);
    doc.rect(pageWidth / 2, finalY + 8, pageWidth / 2 - margin, 12, 'F');

    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(0, 0, 0);
    doc.text('Total General:', pageWidth / 2 + 5, finalY + 15);
    doc.setFontSize(14);
    doc.text(`S/ ${proforma.total.toFixed(2)}`, pageWidth - margin, finalY + 15, { align: 'right' });

    finalY = finalY + 30;
    doc.setDrawColor(226, 232, 240);
    doc.line(margin, finalY, pageWidth - margin, finalY);

    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.text('Términos y Condiciones', margin, finalY + 8);

    autoTable(doc, {
      body: [
        ['Moneda:', proforma.currency || ''],
        ['Forma de Pago:', proforma.methodOfPayment || ''],
        ['Nota:', proforma.note || ''],
      ],
      startY: finalY + 12,
      theme: 'plain',
      styles: { fontSize: 9, cellPadding: 1 },
      columnStyles: { 0: { fontStyle: 'bold', cellWidth: 35 }, 1: { fontStyle: 'normal' } },
      didDrawPage: (data) => { data.table.head = []; }
    });

    finalY = doc.lastAutoTable.finalY;
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.text('Cuenta a Depositar', margin, finalY + 10);

    autoTable(doc, {
      body: [
        ['Banco:', proforma.bank || ''],
        ['N° de Cuenta:', proforma.accountToDeposit || ''],
        ['CCI:', proforma.cci || ''],
        ['TITULAR:', proforma.holder || ''],
      ],
      startY: finalY + 14,
      theme: 'plain',
      styles: { fontSize: 9, cellPadding: 1 },
      columnStyles: { 0: { fontStyle: 'bold', cellWidth: 35 }, 1: { fontStyle: 'normal' } },
      didDrawPage: (data) => { data.table.head = []; }
    });

    doc.save(`cotizacion_${proforma.quoteNumber}_${proforma.customer}.pdf`);
  };

  const columns = [
    { name: 'ID', selector: row => row.id, sortable: true, width: '80px' },
    { name: 'Cliente', selector: row => row.customer, sortable: true },
    { name: 'Proyecto', selector: row => row.project, sortable: true },
    { name: 'n°Cotizacion', selector: row => row.quoteNumber, sortable: true, width: '150px' },
    { name: 'Monto Total', selector: row => row.total, sortable: true, right: true, format: row => `S/ ${row.total.toFixed(2)}` },
    {
      name: 'Acciones',
      cell: row => (
        <div className="flex items-center gap-2">
          <button onClick={() => onEdit(row)} className="p-1 text-blue-600 hover:bg-blue-100 rounded-full transition-colors" title="Editar"><Edit size={18} /></button>
          <button onClick={() => handleDelete(row.id)} className="p-1 text-red-600 hover:bg-red-100 rounded-full transition-colors" title="Eliminar"><Trash2 size={18} /></button>
          <button onClick={() => handleDownloadPdf(row)} className="p-1 text-green-600 hover:bg-green-100 rounded-full transition-colors" title="Descargar PDF"><Download size={18} /></button>
        </div>
      ),
      width: '120px',
      center: true,
    },
  ];

  return (
    <div className="border border-slate-200 rounded-lg overflow-hidden">
      <DataTable
        columns={columns}
        data={proformas}
        pagination
        highlightOnHover
        striped
        responsive
        customStyles={customStyles}
        noDataComponent={<div className="p-8 text-center text-slate-500">No hay proformas para mostrar.</div>}
      />
    </div>
  );
}