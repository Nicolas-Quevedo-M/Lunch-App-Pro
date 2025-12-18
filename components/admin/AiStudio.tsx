import React, { useState } from 'react';
import { generateDishImage } from '../../services/geminiService';
import { AspectRatio, ImageSize } from '../../types';
import { Image as ImageIcon, Loader2, Download, Wand2 } from 'lucide-react';

const AiStudio: React.FC = () => {
  const [prompt, setPrompt] = useState('');
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>('1:1');
  const [size, setSize] = useState<ImageSize>('1K');
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleGenerate = async () => {
    if (!prompt) return;
    setLoading(true);
    setError('');
    setImageUrl(null);
    try {
      const result = await generateDishImage(prompt, aspectRatio, size);
      if (result) {
        setImageUrl(result);
      } else {
        setError('No se pudo generar la imagen. Intente nuevamente.');
      }
    } catch (err) {
      setError('Error conectando con Gemini AI.');
    } finally {
      setLoading(false);
    }
  };

  const ratios: AspectRatio[] = ['1:1', '2:3', '3:2', '3:4', '4:3', '9:16', '16:9', '21:9'];
  const sizes: ImageSize[] = ['1K', '2K', '4K'];

  return (
    <div className="bg-white p-6 rounded-lg shadow border border-slate-200">
      <div className="flex items-center gap-3 mb-6">
        <div className="bg-gradient-to-r from-blue-500 to-purple-600 p-2 rounded-lg text-white">
          <Wand2 size={24} />
        </div>
        <div>
          <h2 className="text-xl font-bold text-slate-800">Estudio Creativo AI</h2>
          <p className="text-sm text-slate-500">Visualiza platos para el menú usando Gemini 3 Pro</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Controls */}
        <div className="lg:col-span-1 space-y-6">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Descripción del Plato</label>
            <textarea
              className="w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:outline-none"
              rows={4}
              placeholder="Ej: Un plato de Lomo Saltado peruano con papas fritas doradas, arroz blanco y cebolla morada salteada, iluminación de estudio, alta resolución."
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Relación de Aspecto</label>
              <select
                value={aspectRatio}
                onChange={(e) => setAspectRatio(e.target.value as AspectRatio)}
                className="w-full p-2 border border-slate-300 rounded focus:ring-purple-500"
              >
                {ratios.map(r => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Resolución</label>
              <select
                value={size}
                onChange={(e) => setSize(e.target.value as ImageSize)}
                className="w-full p-2 border border-slate-300 rounded focus:ring-purple-500"
              >
                {sizes.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          </div>

          <button
            onClick={handleGenerate}
            disabled={loading || !prompt}
            className={`w-full py-3 rounded-lg font-bold flex items-center justify-center gap-2 text-white transition-all
              ${loading || !prompt ? 'bg-slate-300 cursor-not-allowed' : 'bg-gradient-to-r from-blue-600 to-purple-600 hover:shadow-lg'}`}
          >
            {loading ? (
              <>
                <Loader2 className="animate-spin" size={20} /> Generando...
              </>
            ) : (
              <>
                <Wand2 size={20} /> Generar Imagen
              </>
            )}
          </button>
          
          {error && <p className="text-red-500 text-sm text-center">{error}</p>}
        </div>

        {/* Preview */}
        <div className="lg:col-span-2 bg-slate-100 rounded-xl flex items-center justify-center border-2 border-dashed border-slate-300 min-h-[400px] overflow-hidden relative">
          {imageUrl ? (
            <div className="relative group w-full h-full flex items-center justify-center">
               <img src={imageUrl} alt="Generated Dish" className="max-w-full max-h-[500px] object-contain shadow-lg" />
               <a 
                 href={imageUrl} 
                 download={`menu-dish-${Date.now()}.png`}
                 className="absolute bottom-4 right-4 bg-white text-slate-800 p-2 rounded-full shadow-lg opacity-0 group-hover:opacity-100 transition-opacity hover:bg-slate-50"
                 title="Descargar"
               >
                 <Download size={20} />
               </a>
            </div>
          ) : (
            <div className="text-center text-slate-400">
              <ImageIcon size={48} className="mx-auto mb-2 opacity-50" />
              <p>La vista previa aparecerá aquí</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AiStudio;
