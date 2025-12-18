import { GoogleGenAI } from "@google/genai";
import { AspectRatio, ImageSize, WeeklyMenu, DailyMenu } from '../types';
import { DAYS_OF_WEEK } from '../constants';

// NOTE: Using a hypothetical process.env.API_KEY. 
// In a real browser build, this must be bundled or served securely.
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// Generate Image using gemini-3-pro-image-preview
export const generateDishImage = async (
  prompt: string,
  aspectRatio: AspectRatio = '1:1',
  size: ImageSize = '1K'
): Promise<string | null> => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-image-preview',
      contents: {
        parts: [{ text: prompt }],
      },
      config: {
        imageConfig: {
          aspectRatio: aspectRatio,
          imageSize: size,
        },
      },
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
    return null;
  } catch (error) {
    console.error("Gemini Image Gen Error:", error);
    throw error;
  }
};

// General text assistant for menu descriptions
export const generateMenuSuggestion = async (dishName: string): Promise<string> => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Escribe una descripción apetitosa y breve (máximo 20 palabras) para un menú de almuerzo corporativo del plato: "${dishName}".`,
    });
    return response.text?.trim() || '';
  } catch (error) {
    console.error("Gemini Text Gen Error:", error);
    return "Deliciosa opción preparada por nuestro chef.";
  }
};

/**
 * Parses a menu image (screenshot/PDF) into a structured WeeklyMenu object.
 * Uses Gemini 3 Pro for advanced layout analysis and complex table extraction.
 */
export const parseMenuFromImage = async (base64Image: string): Promise<Partial<WeeklyMenu> | null> => {
  try {
    // Dynamic Mime Type Detection
    const mimeMatch = base64Image.match(/^data:(.*);base64,/);
    const mimeType = mimeMatch ? mimeMatch[1] : 'image/png'; // Default if raw base64
    const base64Data = base64Image.split(',')[1] || base64Image;

    const prompt = `
      Analiza este documento de menú semanal corporativo (puede ser imagen o PDF).
      Tu tarea es extraer los platos para cada día (Lunes a Domingo) y estructurarlos en JSON.
      
      REGLAS DE CLASIFICACIÓN (CRÍTICO):
      1. 'Plato de Fondo' (Menú Principal) -> Agrégalo a la lista 'fondos'. Type: 'FONDO'.
      
      2. 'Hipocalórico' -> Agrégalo a la lista 'fondos'. Type: 'HIPOCALORICO'.
         - IMPORTANTE: Si el nombre tiene el prefijo "H - " o "H ", ELIMÍNALO. Ejemplo: "H - Pollo" queda "Pollo".
      
      3. 'Sándwich' -> Agrégalo a la lista 'fondos'. Type: 'SANDWICH'.
         - REGLA INTELIGENTE: Si encuentras un ítem bajo la categoría "Colación" u otra que claramente sea un Sándwich (ej: "Sandwich Ave Morron", "Churrasco", "Hamburguesa"), MUÉVELO a la lista 'fondos' con type 'SANDWICH'. No lo dejes en colaciones.
      
      4. 'Acompañamiento' -> lista 'acompanamientos'.
      5. 'Bebestible' -> lista 'bebestibles'.
      6. 'Colación' (Postres, yogurts, frutas) -> lista 'colaciones' (SALVO que sea un sándwich, ver regla 3).
      
      Las listas 'hipocaloricos' y 'sandwiches' del JSON raíz deben ir VACÍAS, ya que todo ítem principal se consolida en 'fondos' con su respectivo 'type'.
      
      Devuelve SOLO un JSON válido con esta estructura:
      {
        "Lunes": { "fondos": [{name, type}], "acompanamientos": [], "bebestibles": [], "colaciones": [] },
        ...
      }
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview', // Using Pro model for complex table/PDF reasoning
      contents: {
        parts: [
          { inlineData: { mimeType: mimeType, data: base64Data } },
          { text: prompt }
        ]
      },
      config: {
        responseMimeType: 'application/json',
      }
    });

    const text = response.text;
    if (!text) return null;

    const parsedData = JSON.parse(text);
    
    // Helper to standardize to Dish[]
    const standardize = (items: any[], defaultType: string): any[] => {
      if (!Array.isArray(items)) return [];
      return items.map((item, idx) => {
        const name = typeof item === 'string' ? item : item.name || '';
        // Use the type provided by AI or the default
        const type = (typeof item === 'object' && item.type) ? item.type : defaultType;
        
        return {
          id: `${type}-${Date.now()}-${idx}-${Math.random()}`,
          name: name,
          type: type, 
          description: typeof item === 'object' ? item.description : ''
        };
      });
    };

    const days = DAYS_OF_WEEK.map(dayName => {
      // Find the day in the AI response (AI might key it as "Lunes", "Monday", "Lunes 15", etc.)
      const aiDayKey = Object.keys(parsedData).find(k => k.toLowerCase().includes(dayName.toLowerCase())) 
                       || Object.keys(parsedData).find(k => k.toLowerCase().includes(dayName.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")));
      
      const aiDay = aiDayKey ? parsedData[aiDayKey] : {};

      return {
        day: dayName,
        fondos: standardize(aiDay.fondos || aiDay.platosDeFondo || [], 'FONDO'),
        hipocaloricos: [], 
        sandwiches: [],
        acompanamientos: standardize(aiDay.acompanamientos || [], 'ACOMPANAMIENTO'),
        bebestibles: standardize(aiDay.bebestibles || [], 'BEBESTIBLE'),
        colaciones: standardize(aiDay.colaciones || [], 'COLACION'),
      } as DailyMenu;
    });

    return { days } as Partial<WeeklyMenu>;

  } catch (error) {
    console.error("Gemini Menu Parse Error:", error);
    throw error;
  }
};