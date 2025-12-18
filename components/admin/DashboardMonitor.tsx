import React, { useState, useEffect } from 'react';
import { getOrders, getUsers } from '../../services/storageService';
import { WeeklyOrder, OrderSelection } from '../../types';
import { DAYS_OF_WEEK } from '../../constants';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { FileDown, RefreshCw, Calendar, FileText } from 'lucide-react';

const DashboardMonitor: React.FC = () => {
  const [orders, setOrders] = useState<WeeklyOrder[]>([]);
  const [totalUsers, setTotalUsers] = useState(0);
  const [reportDay, setReportDay] = useState(DAYS_OF_WEEK[0]); // Default to Lunes

  const loadData = () => {
    setOrders(getOrders());
    setTotalUsers(getUsers().length); 
  };

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 5000);
    return () => clearInterval(interval);
  }, []);

  const generateReport = (type: 'WEEKLY' | 'DAILY') => {
    const doc = new jsPDF();
    const dateStr = new Date().toLocaleDateString('es-CL', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    
    // --- Header Professional Style ---
    doc.setFillColor(0, 51, 102); // hifBlue background
    doc.rect(0, 0, 210, 28, 'F');
    
    // Title
    doc.setFont("helvetica", "bold");
    doc.setFontSize(18);
    doc.setTextColor(255, 255, 255);
    const mainTitle = "LUNCH-APP PRO";
    doc.text(mainTitle, 14, 14);
    
    // Subtitle
    doc.setFont("helvetica", "normal");
    doc.setFontSize(11);
    doc.setTextColor(200, 220, 255);
    const subTitle = type === 'WEEKLY' 
      ? `Reporte Consolidado Semanal - Generado el ${new Date().toLocaleDateString()}`
      : `Reporte Diario de Alimentación - ${reportDay} (${new Date().toLocaleDateString()})`;
    doc.text(subTitle, 14, 22);

    // --- Data Processing & Table ---
    let finalY = 0;

    // Sort orders alphabetically by user name for better readability
    const sortedOrders = [...orders].sort((a, b) => a.userName.localeCompare(b.userName));

    if (type === 'WEEKLY') {
      // WEEKLY: Matrix of Name vs Days (Main Dish Only)
      const tableHead = [['Nombre', ...DAYS_OF_WEEK.map(d => d.substring(0, 3))]];
      const tableData = sortedOrders.map(order => {
        const row = [order.userName];
        DAYS_OF_WEEK.forEach(day => {
          const sel = order.selections[day];
          let val = '-';
          if (sel?.protein) {
             val = sel.protein;
             if (sel.proteinType === 'HIPOCALORICO') val += ' (H)';
             if (sel.proteinType === 'SANDWICH') val += ' (S)';
          }
          row.push(val);
        });
        return row;
      });

      autoTable(doc, {
        startY: 35,
        head: tableHead,
        body: tableData,
        theme: 'grid',
        headStyles: { fillColor: [0, 51, 102], textColor: 255, fontStyle: 'bold' },
        styles: { fontSize: 8, cellPadding: 2, overflow: 'linebreak' },
        alternateRowStyles: { fillColor: [240, 245, 255] },
        columnStyles: { 0: { cellWidth: 50, fontStyle: 'bold' } }
      });

      // Weekly Kitchen Summary
      finalY = (doc as any).lastAutoTable.finalY + 12;
      doc.setFontSize(12);
      doc.setTextColor(0, 51, 102);
      doc.setFont("helvetica", "bold");
      doc.text('Resumen Total Cocina (Semanal)', 14, finalY);

      const counts: Record<string, number> = {};
      orders.forEach(o => {
        Object.values(o.selections).forEach((sel) => {
          const s = sel as OrderSelection;
          if(s.protein) {
             const key = `${s.protein} ${s.proteinType === 'HIPOCALORICO' ? '(Hipo)' : ''}`;
             counts[key] = (counts[key] || 0) + 1;
          }
        });
      });
      const summaryData = Object.entries(counts).sort().map(([k, v]) => [k, v]);
      
      autoTable(doc, {
        startY: finalY + 5,
        head: [['Plato', 'Cantidad']],
        body: summaryData,
        theme: 'striped',
        headStyles: { fillColor: [60, 60, 60] },
        styles: { fontSize: 9 },
        columnStyles: { 0: { cellWidth: 140 } }
      });

    } else {
      // DAILY: Detailed list as requested: Nombre, Plato de Fondo, Acompañamiento, Bebestible, Colación
      const tableHead = [['Nombre', 'Plato de Fondo', 'Acompañamiento', 'Bebestible', 'Colación']];
      
      const tableData = sortedOrders.map(order => {
        const sel = order.selections[reportDay];
        if (!sel || !sel.protein) return null; // Skip if no order for this day
        
        // Format Main Dish to include type if relevant
        let mainDish = sel.protein;
        if (sel.proteinType === 'HIPOCALORICO') mainDish += ' (Hipocalórico)';
        if (sel.proteinType === 'SANDWICH') mainDish += ' (Sándwich)';

        return [
          order.userName,
          mainDish,
          sel.side || 'Sin Acompañamiento',
          sel.drink || 'No Aplica',
          sel.snack || 'No Aplica'
        ];
      }).filter(Boolean); // Remove nulls

      if (tableData.length === 0) {
        doc.setFontSize(10);
        doc.setTextColor(100);
        doc.text(`No hay pedidos registrados para el día ${reportDay}.`, 14, 40);
      } else {
        autoTable(doc, {
          startY: 35,
          head: tableHead,
          body: tableData as any[][],
          theme: 'grid',
          headStyles: { 
            fillColor: [0, 51, 102], 
            textColor: 255, 
            fontStyle: 'bold', 
            halign: 'center',
            valign: 'middle'
          },
          styles: { 
            fontSize: 9, 
            cellPadding: 3, 
            valign: 'middle',
            lineColor: [200, 200, 200],
            lineWidth: 0.1
          },
          columnStyles: {
            0: { cellWidth: 45, fontStyle: 'bold' }, // Nombre
            1: { cellWidth: 55 }, // Plato
            2: { cellWidth: 35 }, // Acompañamiento
            3: { cellWidth: 25 }, // Bebestible
            4: { cellWidth: 30 }  // Colación
          },
          alternateRowStyles: { fillColor: [245, 248, 250] }
        });

        // Daily Kitchen Summary
        finalY = (doc as any).lastAutoTable.finalY + 12;
        doc.setFontSize(12);
        doc.setTextColor(0, 51, 102);
        doc.setFont("helvetica", "bold");
        doc.text(`Resumen de Producción - ${reportDay}`, 14, finalY);

        const counts: Record<string, number> = {};
        orders.forEach(o => {
          const s = o.selections[reportDay];
          if (s && s.protein) {
            // Count Main
            const pKey = `[FONDO] ${s.protein}${s.proteinType === 'SANDWICH' ? ' (Sándwich)' : ''}`;
            counts[pKey] = (counts[pKey] || 0) + 1;
            // Count Side
            if(s.side) counts[`[ACOMP] ${s.side}`] = (counts[`[ACOMP] ${s.side}`] || 0) + 1;
             // Count Drink
            if(s.drink) counts[`[BEBIDA] ${s.drink}`] = (counts[`[BEBIDA] ${s.drink}`] || 0) + 1;
             // Count Snack
            if(s.snack) counts[`[COLACIÓN] ${s.snack}`] = (counts[`[COLACIÓN] ${s.snack}`] || 0) + 1;
          }
        });

        // Sort keys to group by Category (starts with [...])
        const summaryData = Object.entries(counts).sort().map(([k, v]) => [k, v]);

        autoTable(doc, {
            startY: finalY + 5,
            head: [['Ítem / Categoría', 'Cantidad Total']],
            body: summaryData,
            theme: 'striped',
            headStyles: { fillColor: [60, 60, 60] },
            styles: { fontSize: 10 },
            columnStyles: { 0: { cellWidth: 140 } }
        });
      }
    }

    const fileName = type === 'WEEKLY' 
      ? `reporte_semanal_${new Date().toISOString().split('T')[0]}.pdf`
      : `reporte_diario_${reportDay}_${new Date().toISOString().split('T')[0]}.pdf`;

    doc.save(fileName);
  };

  return (
    <div className="space-y-8">
      
      {/* KPI Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white p-6 rounded-lg shadow-sm border-l-4 border-hifBlue">
          <p className="text-slate-500 text-sm font-medium">Pedidos Confirmados (Semana)</p>
          <p className="text-3xl font-bold text-slate-800">{orders.length}</p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow-sm border-l-4 border-slate-300">
          <p className="text-slate-500 text-sm font-medium">Total Colaboradores</p>
          <p className="text-3xl font-bold text-slate-800">{totalUsers}</p>
        </div>
      </div>

      {/* Reports Center */}
      <div className="bg-white rounded-lg shadow border border-slate-200 p-6">
        <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
           <FileText className="text-hifBlue" size={20} /> Centro de Reportes
        </h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          
          {/* Weekly Report */}
          <div className="bg-slate-50 p-5 rounded-lg border border-slate-200">
             <h4 className="font-semibold text-slate-700 mb-2">Reporte Semanal</h4>
             <p className="text-xs text-slate-500 mb-4">
               Descarga un resumen consolidado de todas las elecciones de la semana. Ideal para planificación de compras.
             </p>
             <button 
                onClick={() => generateReport('WEEKLY')}
                className="w-full flex items-center justify-center gap-2 bg-hifBlue text-white py-2 rounded hover:bg-blue-900 transition"
              >
                <FileDown size={18} /> Descargar Semanal
              </button>
          </div>

          {/* Daily Report */}
          <div className="bg-slate-50 p-5 rounded-lg border border-slate-200">
             <h4 className="font-semibold text-slate-700 mb-2">Reporte Diario</h4>
             <p className="text-xs text-slate-500 mb-4">
               Descarga el detalle completo con las columnas: Nombre, Plato, Acompañamiento, Bebestible y Colación.
             </p>
             <div className="flex gap-2">
                <select 
                  value={reportDay}
                  onChange={(e) => setReportDay(e.target.value)}
                  className="flex-1 p-2 text-sm border border-slate-300 rounded focus:border-hifBlue outline-none"
                >
                  {DAYS_OF_WEEK.map(day => (
                    <option key={day} value={day}>{day}</option>
                  ))}
                </select>
                <button 
                  onClick={() => generateReport('DAILY')}
                  className="flex items-center gap-2 bg-white border border-hifBlue text-hifBlue px-4 py-2 rounded hover:bg-blue-50 transition font-medium text-sm"
                >
                  <FileDown size={18} /> Descargar
                </button>
             </div>
          </div>

        </div>
      </div>

      {/* Live Monitor Table */}
      <div className="bg-white rounded-lg shadow border border-slate-200 overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex justify-between items-center bg-slate-50">
          <h3 className="font-bold text-slate-700 flex items-center gap-2">
            <RefreshCw size={18} className="text-slate-400" /> Monitoreo en Pantalla
          </h3>
          <span className="text-xs text-slate-400 bg-white px-2 py-1 rounded border">Actualización: 5s</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-100 text-slate-600 uppercase text-xs">
              <tr>
                <th className="px-4 py-3">Colaborador</th>
                {DAYS_OF_WEEK.map(day => (
                  <th key={day} className="px-4 py-3 text-center">{day.substring(0,3)}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {orders.length === 0 ? (
                <tr>
                  <td colSpan={DAYS_OF_WEEK.length + 1} className="px-4 py-8 text-center text-slate-400">
                    No hay pedidos registrados para esta semana aún.
                  </td>
                </tr>
              ) : (
                orders.sort((a,b) => a.userName.localeCompare(b.userName)).map((order, idx) => (
                  <tr key={idx} className="hover:bg-slate-50 transition">
                    <td className="px-4 py-3 font-medium text-slate-800 border-r border-slate-100">{order.userName}</td>
                    {DAYS_OF_WEEK.map(day => (
                      <td key={day} className="px-2 py-3 text-center">
                         <Badge type={order.selections[day]?.proteinType} />
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

const Badge = ({ type }: { type?: string }) => {
  if (!type) return <span className="text-slate-300">-</span>;
  let colorClass = 'bg-slate-100 text-slate-600';
  let short = 'Fondo';
  
  if (type === 'FONDO') { colorClass = 'bg-blue-100 text-blue-700'; short = 'F'; }
  if (type === 'HIPOCALORICO') { colorClass = 'bg-green-100 text-green-700'; short = 'H'; }
  if (type === 'SANDWICH') { colorClass = 'bg-orange-100 text-orange-700'; short = 'S'; }
  
  return (
    <div className="flex justify-center" title={type}>
        <span className={`w-6 h-6 flex items-center justify-center rounded-full text-xs font-bold ${colorClass}`}>
            {short}
        </span>
    </div>
  );
};

export default DashboardMonitor;