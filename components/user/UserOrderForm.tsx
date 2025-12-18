import React, { useState, useEffect } from 'react';
import { User, WeeklyMenu, OrderSelection, WeeklyOrder } from '../../types';
import { getWeeklyMenu, saveOrder, getOrders } from '../../services/storageService';
import { CheckCircle, ChevronRight, ChevronLeft, LogOut, Coffee, Utensils, Carrot, Ban, CalendarX } from 'lucide-react';

interface UserOrderFormProps {
  user: User;
  onLogout: () => void;
}

const UserOrderForm: React.FC<UserOrderFormProps> = ({ user, onLogout }) => {
  const [menu, setMenu] = useState<WeeklyMenu | null>(null);
  const [currentDayIdx, setCurrentDayIdx] = useState(0);
  const [selections, setSelections] = useState<{ [day: string]: OrderSelection }>({});
  const [completed, setCompleted] = useState(false);

  useEffect(() => {
    const m = getWeeklyMenu();
    setMenu(m);
    
    // Check if user already ordered
    const orders = getOrders();
    const existing = orders.find(o => o.userId === user.email && o.weekId === m.weekId);
    if (existing) {
      setCompleted(true);
      setSelections(existing.selections);
    }
  }, [user.email]);

  const handleSelection = (field: keyof OrderSelection, value: string, type?: string) => {
    if (!menu) return;
    const dayName = menu.days[currentDayIdx].day;
    
    // If selecting something normal, ensure we clear the "NO_LUNCH" state if it was set manually
    // although the UI blocks this, it's good for safety.
    setSelections(prev => ({
      ...prev,
      [dayName]: {
        ...prev[dayName],
        [field]: value,
        ...(type ? { proteinType: type } : {}),
      } as OrderSelection
    }));
  };

  const handleSkipDay = (skip: boolean) => {
    if (!menu) return;
    const dayName = menu.days[currentDayIdx].day;

    if (skip) {
      // Set everything to NO_LUNCH
      setSelections(prev => ({
        ...prev,
        [dayName]: {
          protein: 'NO_LUNCH',
          proteinType: 'FONDO', // Default type
          side: 'NO_LUNCH',
          drink: 'NO_LUNCH',
          snack: 'NO_LUNCH'
        }
      }));
    } else {
      // Reset to empty
      setSelections(prev => {
        const newState = { ...prev };
        delete newState[dayName];
        return newState;
      });
    }
  };

  const currentSelection = menu ? selections[menu.days[currentDayIdx].day] || {} : {};
  const isDaySkipped = currentSelection.protein === 'NO_LUNCH';

  const canProceed = () => {
    // 1. If day is skipped entirely, allow proceed
    if (isDaySkipped) return true;

    // 2. Otherwise, check all fields (value can be 'OMIT', that's valid)
    const s = currentSelection;
    return s.protein && s.side && s.drink && s.snack;
  };

  const handleNext = () => {
    if (menu && currentDayIdx < menu.days.length - 1) {
      setCurrentDayIdx(prev => prev + 1);
    } else {
      finishOrder();
    }
  };

  const handlePrev = () => {
    if (currentDayIdx > 0) setCurrentDayIdx(prev => prev - 1);
  };

  const finishOrder = () => {
    if (!menu) return;
    const order: WeeklyOrder = {
      userId: user.email,
      userEmail: user.email,
      userName: user.name,
      weekId: menu.weekId,
      selections,
      completedAt: new Date().toISOString()
    };
    saveOrder(order);
    setCompleted(true);
  };

  if (!menu) return <div className="p-10 text-center">Cargando menú...</div>;

  if (completed) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="max-w-lg w-full bg-white rounded-xl shadow-lg p-8 text-center border-t-4 border-hifBlue">
          <div className="mb-6 flex justify-center">
            <CheckCircle size={64} className="text-green-500" />
          </div>
          <h2 className="text-2xl font-bold text-slate-800 mb-2">¡Selección Completada!</h2>
          <p className="text-slate-600 mb-8">
            Has registrado exitosamente tu menú para toda la semana.
          </p>
          <div className="flex gap-4 justify-center">
            <button
               onClick={() => setCompleted(false)}
               className="text-hifBlue hover:underline text-sm font-medium"
            >
              Editar mi selección
            </button>
            <button 
              onClick={onLogout} 
              className="bg-hifBlue text-white px-6 py-2 rounded-lg hover:bg-blue-900 transition"
            >
              Salir
            </button>
          </div>
        </div>
      </div>
    );
  }

  const day = menu.days[currentDayIdx];
  const allMains = day.fondos || [];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 px-6 py-4 flex justify-between items-center sticky top-0 z-10 shadow-sm">
        <div>
           <h1 className="text-lg font-bold text-hifBlue">Bienvenido, {user.name}</h1>
           <p className="text-xs text-slate-400">Selección de Almuerzo</p>
        </div>
        <button onClick={onLogout} className="text-slate-400 hover:text-red-500">
          <LogOut size={20} />
        </button>
      </header>

      {/* Progress Bar */}
      <div className="bg-white px-6 py-4 mb-4 overflow-x-auto">
        <div className="flex items-center gap-2 min-w-max">
          {menu.days.map((d, idx) => {
            const sel = selections[d.day];
            const isSkipped = sel?.protein === 'NO_LUNCH';
            const isDone = isSkipped || (sel?.protein && sel?.side);
            const isCurrent = idx === currentDayIdx;
            return (
              <div key={d.day} className="flex items-center">
                 <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all
                   ${isCurrent ? 'bg-hifBlue text-white scale-110 shadow-md' : isDone ? (isSkipped ? 'bg-slate-200 text-slate-500' : 'bg-green-100 text-green-700') : 'bg-slate-100 text-slate-400'}`}>
                   {d.day.substring(0,2)}
                 </div>
                 {idx < menu.days.length - 1 && <div className="w-8 h-1 bg-slate-100 mx-1"></div>}
              </div>
            );
          })}
        </div>
      </div>

      {/* Main Form */}
      <div className="flex-1 max-w-3xl w-full mx-auto px-4 pb-24">
        <h2 className="text-2xl font-bold text-slate-800 mb-6 flex items-center gap-2">
          <span className="text-hifBlue">{day.day}</span>
          <span className="text-base font-normal text-slate-400">Selecciona tu menú</span>
        </h2>

        {/* Content Wrapper - Opacity lowered if day skipped */}
        <div className={`space-y-8 transition-opacity duration-300 ${isDaySkipped ? 'opacity-40 pointer-events-none grayscale' : 'opacity-100'}`}>
          
          {/* 1. PROTEINA */}
          <section className="bg-white p-5 rounded-xl shadow-sm border border-slate-200">
            <h3 className="font-bold text-slate-700 mb-4 flex items-center gap-2">
              <Utensils size={18} className="text-hifBlue"/> 1. Elige tu Principal
            </h3>
            <div className="space-y-3">
              {allMains.length > 0 ? (
                allMains.map(d => {
                  const isHipo = d.type === 'HIPOCALORICO';
                  const isSandwich = d.type === 'SANDWICH';
                  const subtitle = isHipo 
                    ? (d.description || "Opción Hipocalórica") 
                    : isSandwich 
                      ? "Sándwich" 
                      : "Plato de Fondo";
                  const color = isHipo ? 'green' : isSandwich ? 'orange' : 'blue';

                  return (
                    <OptionCard 
                      key={d.id}
                      title={d.name}
                      subtitle={subtitle}
                      selected={currentSelection.protein === d.name}
                      onClick={() => handleSelection('protein', d.name, d.type)}
                      color={color}
                    />
                  );
                })
              ) : (
                <p className="text-slate-400 text-sm">No hay platos registrados.</p>
              )}
              
              {/* N/A Option for Main Dish */}
              <OptionCard 
                 key="omit-main"
                 title="Omitir Plato de Fondo"
                 subtitle="No deseo plato principal este día"
                 selected={currentSelection.protein === 'OMIT'}
                 onClick={() => handleSelection('protein', 'OMIT', 'FONDO')}
                 color="gray"
                 icon={<Ban size={16} />}
              />
            </div>
          </section>

          {/* 2. EXTRAS */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
             {/* Acompanamiento */}
             <section className="bg-white p-5 rounded-xl shadow-sm border border-slate-200">
                <h3 className="font-bold text-slate-700 mb-4 flex items-center gap-2">
                  <Carrot size={18} className="text-slate-500"/> Acompañamiento
                </h3>
                <div className="space-y-2">
                  {day.acompanamientos.map(d => (
                    <RadioOption 
                      key={d.id}
                      label={d.name}
                      selected={currentSelection.side === d.name}
                      onClick={() => handleSelection('side', d.name)}
                    />
                  ))}
                  {/* N/A Option for Side */}
                  <RadioOption 
                      key="omit-side"
                      label="Ninguno / Omitir"
                      selected={currentSelection.side === 'OMIT'}
                      onClick={() => handleSelection('side', 'OMIT')}
                      italics
                  />
                  {day.acompanamientos.length === 0 && <p className="text-sm text-slate-400">Sin opciones</p>}
                </div>
             </section>

             {/* Bebestible */}
             <section className="bg-white p-5 rounded-xl shadow-sm border border-slate-200">
                <h3 className="font-bold text-slate-700 mb-4 flex items-center gap-2">
                  <Coffee size={18} className="text-slate-500"/> Bebestible
                </h3>
                <div className="space-y-2">
                  {day.bebestibles.map(d => (
                    <RadioOption 
                      key={d.id}
                      label={d.name}
                      selected={currentSelection.drink === d.name}
                      onClick={() => handleSelection('drink', d.name)}
                    />
                  ))}
                  {/* Note: Drink does NOT have N/A per request, unless day is skipped */}
                   {day.bebestibles.length === 0 && <p className="text-sm text-slate-400">Sin opciones</p>}
                </div>
             </section>
          </div>

          {/* Colacion */}
           <section className="bg-white p-5 rounded-xl shadow-sm border border-slate-200">
                <h3 className="font-bold text-slate-700 mb-4">Colación</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {day.colaciones.map(d => (
                    <RadioOption 
                      key={d.id}
                      label={d.name}
                      selected={currentSelection.snack === d.name}
                      onClick={() => handleSelection('snack', d.name)}
                    />
                  ))}
                   {/* N/A Option for Snack */}
                  <RadioOption 
                      key="omit-snack"
                      label="Ninguna / Omitir"
                      selected={currentSelection.snack === 'OMIT'}
                      onClick={() => handleSelection('snack', 'OMIT')}
                      italics
                  />
                </div>
                 {day.colaciones.length === 0 && <p className="text-sm text-slate-400">Sin opciones</p>}
             </section>
        </div>

        {/* Skip Day Toggle */}
        <div 
          onClick={() => handleSkipDay(!isDaySkipped)}
          className={`mt-6 p-4 rounded-lg border-2 flex items-center justify-between cursor-pointer transition-colors
            ${isDaySkipped ? 'bg-slate-800 border-slate-800 text-white' : 'bg-slate-50 border-slate-200 text-slate-600 hover:border-slate-300'}`}
        >
           <div className="flex items-center gap-3">
             <CalendarX size={24} />
             <div>
               <p className="font-bold">No almorzaré este día</p>
               <p className={`text-xs ${isDaySkipped ? 'text-slate-300' : 'text-slate-400'}`}>
                 Saltar selección para el {day.day}
               </p>
             </div>
           </div>
           <div className={`w-6 h-6 rounded border flex items-center justify-center ${isDaySkipped ? 'bg-white border-white' : 'border-slate-400'}`}>
              {isDaySkipped && <div className="w-3 h-3 bg-slate-800 rounded-sm" />}
           </div>
        </div>

      </div>

      {/* Footer Nav */}
      <footer className="fixed bottom-0 left-0 w-full bg-white border-t border-slate-200 p-4 shadow-lg z-20">
        <div className="max-w-3xl mx-auto flex justify-between items-center">
          <button 
            onClick={handlePrev}
            disabled={currentDayIdx === 0}
            className="flex items-center gap-1 text-slate-500 disabled:opacity-30 hover:text-hifBlue font-medium"
          >
            <ChevronLeft size={20} /> Anterior
          </button>
          
          <button
            onClick={handleNext}
            disabled={!canProceed()}
            className={`flex items-center gap-2 px-6 py-3 rounded-lg font-bold text-white transition-all
              ${!canProceed() ? 'bg-slate-300 cursor-not-allowed' : 'bg-hifBlue hover:bg-blue-900 shadow-lg'}`}
          >
            {currentDayIdx === menu.days.length - 1 ? 'Finalizar Todo' : 'Siguiente Día'} 
            {currentDayIdx < menu.days.length - 1 && <ChevronRight size={20} />}
          </button>
        </div>
      </footer>
    </div>
  );
};

const OptionCard = ({ title, subtitle, selected, onClick, color, icon }: any) => {
  let borderClass = selected ? 'border-hifBlue ring-1 ring-hifBlue bg-blue-50' : 'border-slate-200 hover:border-blue-200';
  if (selected && color === 'green') borderClass = 'border-hifGreen ring-1 ring-hifGreen bg-green-50';
  if (selected && color === 'orange') borderClass = 'border-hifOrange ring-1 ring-hifOrange bg-orange-50';
  if (selected && color === 'gray') borderClass = 'border-slate-500 ring-1 ring-slate-500 bg-slate-100';

  const isGray = color === 'gray';

  return (
    <div 
      onClick={onClick}
      className={`p-4 rounded-lg border cursor-pointer transition-all flex justify-between items-center ${borderClass}`}
    >
      <div className="flex items-center gap-3">
        {icon && <span className={`${selected ? 'text-slate-800' : 'text-slate-400'}`}>{icon}</span>}
        <div>
          <p className={`font-bold ${isGray && !selected ? 'text-slate-500' : 'text-slate-800'}`}>{title}</p>
          <p className="text-xs text-slate-500 uppercase tracking-wide mt-1">{subtitle}</p>
        </div>
      </div>
      <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0
        ${selected ? (color === 'green' ? 'border-hifGreen' : color === 'orange' ? 'border-hifOrange' : isGray ? 'border-slate-500' : 'border-hifBlue') : 'border-slate-300'}`}>
        {selected && <div className={`w-2.5 h-2.5 rounded-full ${color === 'green' ? 'bg-hifGreen' : color === 'orange' ? 'bg-hifOrange' : isGray ? 'bg-slate-500' : 'bg-hifBlue'}`} />}
      </div>
    </div>
  );
};

const RadioOption = ({ label, selected, onClick, italics }: any) => (
   <div 
      onClick={onClick}
      className={`p-3 rounded border cursor-pointer transition-all flex items-center gap-3
        ${selected ? 'border-slate-500 bg-slate-100 font-medium' : 'border-slate-100 hover:bg-slate-50'}`}
    >
      <div className={`w-4 h-4 rounded-full border flex items-center justify-center flex-shrink-0
         ${selected ? 'border-slate-800' : 'border-slate-300'}`}>
          {selected && <div className="w-2 h-2 rounded-full bg-slate-800" />}
      </div>
      <span className={`text-sm text-slate-700 ${italics ? 'italic text-slate-500' : ''}`}>{label}</span>
    </div>
);

export default UserOrderForm;