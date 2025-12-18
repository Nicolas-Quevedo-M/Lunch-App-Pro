import React, { useState, useEffect } from 'react';
import { getMenu, saveMenu, rotateMenus, MenuScope } from '../../services/storageService';
import { generateMenuSuggestion, parseMenuFromImage } from '../../services/geminiService';
import { WeeklyMenu, DailyMenu, Dish } from '../../types';
import { Save, Sparkles, Upload, FileUp, Loader2, ArrowRightLeft, CalendarDays, Trash2 } from 'lucide-react';

const MenuEditor: React.FC = () => {
  // Scope state
  const [scope, setScope] = useState<MenuScope>('CURRENT'); // Default to current
  
  // Data state
  const [menu, setMenu] = useState<WeeklyMenu | null>(null);
  
  // UI State
  const [selectedDayIndex, setSelectedDayIndex] = useState(0);
  const [isSaving, setIsSaving] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [parsing, setParsing] = useState(false);

  useEffect(() => {
    // Load menu whenever scope changes
    setMenu(getMenu(scope));
  }, [scope]);

  // Check for auto-update suggestion (Friday Logic)
  useEffect(() => {
    const today = new Date().getDay(); // 0 = Sun, 5 = Fri, 6 = Sat
    if (today >= 5 || today === 0) {
      // Suggest looking at next week logic
    }
  }, []);

  const handleSave = () => {
    if (menu) {
      setIsSaving(true);
      saveMenu(menu, scope);
      setTimeout(() => setIsSaving(false), 800);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setParsing(true);
    try {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onloadend = async () => {
        const base64data = reader.result as string;
        try {
          // Call AI to parse
          const parsedStructure = await parseMenuFromImage(base64data);
          
          if (parsedStructure && parsedStructure.days) {
            // Merge parsed days into current menu structure AND SAVE IMMEDIATELY
            setMenu(prev => {
              if (!prev) return null;
              
              const updatedDays = prev.days.map(existingDay => {
                  const parsedDay = parsedStructure.days?.find(d => d.day === existingDay.day);
                  // Return parsed day merged with existing structure to ensure no fields are missing
                  if (parsedDay) {
                      return {
                          ...existingDay,
                          ...parsedDay,
                          // Ensure arrays exist
                          fondos: parsedDay.fondos || [],
                          acompanamientos: parsedDay.acompanamientos || [],
                          bebestibles: parsedDay.bebestibles || [],
                          colaciones: parsedDay.colaciones || []
                      };
                  }
                  return existingDay;
              });

              const newMenu = {
                ...prev,
                days: updatedDays
              };

              // CRITICAL: Save to storage immediately to persist across tab changes
              saveMenu(newMenu, scope);
              
              return newMenu;
            });
            alert('¡Menú importado y GUARDADO exitosamente! La información ya está persistente.');
          }
        } catch (err) {
          console.error(err);
          alert('Error al procesar la imagen con IA. Intenta con una imagen más clara.');
        } finally {
          setParsing(false);
          // Reset input so same file can be selected again if needed
          e.target.value = '';
        }
      };
    } catch (error) {
      setParsing(false);
      alert('Error leyendo el archivo.');
      e.target.value = '';
    }
  };

  const handleRotate = () => {
    if (confirm("¿Estás seguro? Esto moverá la 'Semana Siguiente' a 'Semana Actual' y borrará la siguiente. Haz esto solo el Viernes o Lunes temprano.")) {
      rotateMenus();
      setScope('CURRENT');
      setMenu(getMenu('CURRENT'));
    }
  };

  const handleDishChange = (
    dayIndex: number,
    category: keyof DailyMenu,
    value: string,
    dishIndex: number = 0,
    field: 'name' | 'description' | 'type' = 'name'
  ) => {
    if (!menu) return;
    const newMenu = { ...menu };
    const day = newMenu.days[dayIndex];
    
    const list = day[category] as Dish[];
    // Ensure slot exists
    if (!list[dishIndex]) {
       list[dishIndex] = { id: `${String(category)}-${Date.now()}-${Math.random()}`, name: '', type: 'FONDO' };
    }

    if (field === 'description') {
      list[dishIndex].description = value;
    } else if (field === 'type') {
      list[dishIndex].type = value as any;
    } else {
      list[dishIndex].name = value;
    }

    setMenu(newMenu);
  };

  const deleteDish = (dayIndex: number, category: keyof DailyMenu, dishIndex: number) => {
    if (!menu) return;
    const newMenu = { ...menu };
    const list = newMenu.days[dayIndex][category] as Dish[];
    list.splice(dishIndex, 1);
    setMenu(newMenu);
  };

  const suggestDescription = async (dayIndex: number, dishIndex: number) => {
    if (!menu) return;
    const day = menu.days[dayIndex];
    const dish = day.fondos[dishIndex]; // Now looking at fondos since merged
    
    if (!dish || !dish.name) return;

    setAiLoading(true);
    const suggestion = await generateMenuSuggestion(dish.name);
    
    const newMenu = { ...menu };
    newMenu.days[dayIndex].fondos[dishIndex].description = suggestion;
    setMenu(newMenu);
    setAiLoading(false);
  };

  // Helper to add a new empty line to a category
  const addLine = (dayIndex: number, category: keyof DailyMenu) => {
     if (!menu) return;
     const newMenu = { ...menu };
     const list = newMenu.days[dayIndex][category] as Dish[];
     list.push({ id: `${String(category)}-${Date.now()}`, name: '', type: 'FONDO' });
     setMenu(newMenu);
  };

  if (!menu) return <div>Cargando menú...</div>;

  const currentDay = menu.days[selectedDayIndex];

  return (
    <div className="bg-white rounded-lg shadow border border-slate-200 flex flex-col h-[calc(100vh-140px)]">
      
      {/* Top Controls */}
      <div className="bg-slate-50 border-b border-slate-200 p-4 space-y-4">
        <div className="flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex bg-white rounded-lg p-1 border border-slate-300 shadow-sm">
            <button
              onClick={() => setScope('CURRENT')}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${
                scope === 'CURRENT' ? 'bg-hifBlue text-white shadow' : 'text-slate-500 hover:bg-slate-50'
              }`}
            >
              Semana en Curso
            </button>
            <button
              onClick={() => setScope('NEXT')}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${
                scope === 'NEXT' ? 'bg-hifBlue text-white shadow' : 'text-slate-500 hover:bg-slate-50'
              }`}
            >
              Próxima Semana
            </button>
          </div>

          <div className="flex gap-2">
            <div className="relative">
              <input 
                type="file" 
                id="menu-upload" 
                accept="image/*,.pdf" 
                className="hidden" 
                onChange={handleFileUpload}
                disabled={parsing}
              />
              <label 
                htmlFor="menu-upload"
                className={`flex items-center gap-2 px-4 py-2 rounded border border-blue-200 bg-blue-50 text-hifBlue text-sm font-medium cursor-pointer hover:bg-blue-100 transition ${parsing ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                {parsing ? <Loader2 size={16} className="animate-spin" /> : <FileUp size={16} />}
                {parsing ? 'Analizando con IA...' : 'Importar Menú (Imagen)'}
              </label>
            </div>

            <button
              onClick={handleSave}
              className="flex items-center gap-2 bg-hifBlue text-white px-4 py-2 rounded text-sm font-medium hover:bg-blue-900 transition"
            >
              <Save size={16} />
              {isSaving ? 'Guardando...' : 'Guardar'}
            </button>
          </div>
        </div>

        <div className="flex justify-between items-center bg-blue-50 px-3 py-2 rounded text-xs text-blue-800 border border-blue-100">
           <div className="flex items-center gap-2">
             <CalendarDays size={14} />
             <span>
               Estás editando: <strong>{scope === 'CURRENT' ? 'Lo que ven los usuarios HOY' : 'Lo que verán la PRÓXIMA SEMANA'}</strong>.
             </span>
           </div>
           {scope === 'NEXT' && (
             <button onClick={handleRotate} className="flex items-center gap-1 text-red-600 hover:text-red-800 hover:underline">
               <ArrowRightLeft size={12} /> Promover a Actual ahora
             </button>
           )}
        </div>
      </div>

      {/* Day Tabs */}
      <div className="flex border-b border-slate-200 overflow-x-auto bg-white">
        {menu.days.map((d, idx) => (
          <button
            key={d.day}
            onClick={() => setSelectedDayIndex(idx)}
            className={`px-6 py-3 font-medium text-sm whitespace-nowrap transition-colors ${
              selectedDayIndex === idx
                ? 'text-hifBlue border-b-2 border-hifBlue bg-blue-50'
                : 'text-slate-500 hover:text-slate-700 hover:bg-slate-50'
            }`}
          >
            {d.day}
          </button>
        ))}
      </div>

      {/* Editor Content */}
      <div className="p-6 overflow-y-auto flex-1 space-y-8 bg-white">
        
        {/* Platos de Fondo (Consolidated List) */}
        <section>
          <div className="flex justify-between items-center mb-3">
             <h3 className="text-sm uppercase tracking-wide text-slate-500 font-bold border-l-4 border-hifBlue pl-2">
               Platos de Fondo (Menú Principal)
             </h3>
             <button onClick={() => addLine(selectedDayIndex, 'fondos')} className="text-xs text-hifBlue font-medium hover:underline">+ Agregar Opción</button>
          </div>
          <div className="space-y-3">
            {(currentDay.fondos.length ? currentDay.fondos : [{id: 'empty', name: '', type: 'FONDO'}]).map((dish, idx) => (
               <div key={idx} className="flex gap-2 items-start group">
                 <div className="flex-1 space-y-1">
                   <div className="flex gap-2">
                      <input
                        type="text"
                        className="flex-1 p-2 border border-slate-300 rounded focus:border-hifBlue outline-none text-sm bg-white text-slate-900 placeholder:text-slate-400"
                        placeholder={`Nombre del plato...`}
                        value={dish.name || ''}
                        onChange={(e) => handleDishChange(selectedDayIndex, 'fondos', e.target.value, idx, 'name')}
                      />
                      <select
                        className={`p-2 border rounded text-xs font-medium outline-none bg-white ${
                          dish.type === 'HIPOCALORICO' ? 'text-green-700 border-green-200 bg-green-50' : 
                          dish.type === 'SANDWICH' ? 'text-orange-700 border-orange-200 bg-orange-50' : 
                          'text-slate-700 border-slate-300'
                        }`}
                        value={dish.type}
                        onChange={(e) => handleDishChange(selectedDayIndex, 'fondos', e.target.value, idx, 'type')}
                      >
                        <option value="FONDO">Clásico</option>
                        <option value="HIPOCALORICO">Hipocalórico</option>
                        <option value="SANDWICH">Sándwich</option>
                      </select>
                   </div>
                   {/* Description line (optional but good for hipocalorico) */}
                   <div className="relative">
                      <input
                        type="text"
                        className="w-full p-1.5 border-b border-slate-200 text-xs text-slate-600 focus:border-blue-300 outline-none bg-transparent placeholder:text-slate-400"
                        placeholder="Descripción (opcional)..."
                        value={dish.description || ''}
                        onChange={(e) => handleDishChange(selectedDayIndex, 'fondos', e.target.value, idx, 'description')}
                      />
                      <button 
                        onClick={() => suggestDescription(selectedDayIndex, idx)}
                        disabled={!dish.name || aiLoading}
                        className="absolute right-0 top-1 text-purple-400 hover:text-purple-600 disabled:opacity-30 opacity-0 group-hover:opacity-100 transition-opacity"
                        title="Generar descripción con IA"
                      >
                        <Sparkles size={14} />
                      </button>
                   </div>
                 </div>
                 <button 
                   onClick={() => deleteDish(selectedDayIndex, 'fondos', idx)}
                   className="p-2 text-slate-300 hover:text-red-500 transition-colors"
                   title="Eliminar plato"
                 >
                   <Trash2 size={16} />
                 </button>
               </div>
            ))}
          </div>
        </section>

        {/* Extras Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4 border-t border-slate-100">
          <SectionList 
             title="Acompañamientos" 
             items={currentDay.acompanamientos} 
             onAdd={() => addLine(selectedDayIndex, 'acompanamientos')}
             onDelete={(idx: number) => deleteDish(selectedDayIndex, 'acompanamientos', idx)}
             onChange={(val: string, idx: number) => handleDishChange(selectedDayIndex, 'acompanamientos', val, idx)}
          />
           <SectionList 
             title="Bebestibles" 
             items={currentDay.bebestibles} 
             onAdd={() => addLine(selectedDayIndex, 'bebestibles')}
             onDelete={(idx: number) => deleteDish(selectedDayIndex, 'bebestibles', idx)}
             onChange={(val: string, idx: number) => handleDishChange(selectedDayIndex, 'bebestibles', val, idx)}
          />
           <SectionList 
             title="Colaciones" 
             items={currentDay.colaciones} 
             onAdd={() => addLine(selectedDayIndex, 'colaciones')}
             onDelete={(idx: number) => deleteDish(selectedDayIndex, 'colaciones', idx)}
             onChange={(val: string, idx: number) => handleDishChange(selectedDayIndex, 'colaciones', val, idx)}
          />
        </div>

      </div>
    </div>
  );
};

// Helper sub-component for repeated lists
const SectionList = ({ title, items, onAdd, onDelete, onChange, color = 'slate' }: any) => {
  const borderColor = color === 'orange' ? 'border-hifOrange' : 'border-slate-300';
  const textColor = color === 'orange' ? 'text-hifOrange' : 'text-slate-600';
  
  return (
    <section>
       <div className="flex justify-between items-center mb-2">
            <h3 className={`text-sm font-bold ${textColor}`}>{title}</h3>
            <button onClick={onAdd} className="text-xs text-blue-500 hover:underline">+ Agregar</button>
        </div>
        <div className="space-y-2">
          {(items.length ? items : [{id: 'empty', name: ''}]).map((item: any, idx: number) => (
             <div key={idx} className="flex gap-1 items-center group">
               <input
                type="text"
                className={`w-full p-2 border ${borderColor} rounded focus:ring-1 outline-none text-sm bg-white text-slate-900 placeholder:text-slate-400`}
                placeholder="..."
                value={item.name || ''}
                onChange={(e) => onChange(e.target.value, idx)}
              />
              <button 
                 onClick={() => onDelete(idx)}
                 className="text-slate-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
               >
                 <Trash2 size={14} />
               </button>
             </div>
          ))}
        </div>
    </section>
  )
}

export default MenuEditor;