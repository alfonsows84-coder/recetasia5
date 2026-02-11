
import React, { useState, useEffect, useMemo } from 'react';
import { Recipe, MasterShopItem, ScannedTicket } from '../types';

interface ListViewProps {
  recipes: Recipe[];
  onOpenScanner: () => void;
}

const MARKET_LOGOS = {
  'Mercadona': 'https://upload.wikimedia.org/wikipedia/commons/thumb/e/e4/Logo_Mercadona.svg/1024px-Logo_Mercadona.svg.png',
  'Carrefour': 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/5b/Carrefour_logo.svg/1024px-Carrefour_logo.svg.png',
  'Lidl': 'https://upload.wikimedia.org/wikipedia/commons/thumb/9/91/Lidl-Logo.svg/1024px-Lidl-Logo.svg.png'
};

const PRICE_DATABASE: { [key: string]: { Mercadona: number; Carrefour: number; Lidl: number } } = {
  'leche': { Mercadona: 0.95, Carrefour: 1.05, Lidl: 0.92 },
  'huevos': { Mercadona: 2.45, Carrefour: 2.60, Lidl: 2.35 },
  'pan': { Mercadona: 0.85, Carrefour: 0.90, Lidl: 0.75 },
  'pollo': { Mercadona: 6.50, Carrefour: 6.80, Lidl: 6.40 },
  'arroz': { Mercadona: 1.20, Carrefour: 1.35, Lidl: 1.15 },
  'pasta': { Mercadona: 0.95, Carrefour: 1.10, Lidl: 0.89 },
  'tomate': { Mercadona: 1.80, Carrefour: 1.95, Lidl: 1.75 },
  'aceite': { Mercadona: 9.20, Carrefour: 9.50, Lidl: 8.90 },
  'default': { Mercadona: 2.50, Carrefour: 2.75, Lidl: 2.40 }
};

const ListView: React.FC<ListViewProps> = ({ recipes, onOpenScanner }) => {
  const [items, setItems] = useState<MasterShopItem[]>(() => {
    const saved = localStorage.getItem('shopping_list');
    return saved ? JSON.parse(saved) : [];
  });
  const [tickets, setTickets] = useState<ScannedTicket[]>(() => {
    const saved = localStorage.getItem('scanned_tickets');
    return saved ? JSON.parse(saved) : [];
  });
  const [inputValue, setInputValue] = useState('');
  const [showRecipePicker, setShowRecipePicker] = useState(false);

  useEffect(() => {
    localStorage.setItem('shopping_list', JSON.stringify(items));
  }, [items]);

  useEffect(() => {
    localStorage.setItem('scanned_tickets', JSON.stringify(tickets));
  }, [tickets]);

  const getPrices = (name: string) => {
    const key = Object.keys(PRICE_DATABASE).find(k => name.toLowerCase().includes(k)) || 'default';
    return PRICE_DATABASE[key];
  };

  const addItem = (name: string, quantity: string = '1') => {
    if (!name.trim()) return;
    const newPrices = getPrices(name);
    const newItem: MasterShopItem = {
      id: Math.random().toString(36).substr(2, 9),
      name,
      quantity,
      completed: false,
      prices: newPrices
    };
    setItems(prev => [newItem, ...prev]);
    setInputValue('');
  };

  const addRecipeIngredients = (recipe: Recipe) => {
    const newItems = recipe.ingredients.map(ing => ({
      id: Math.random().toString(36).substr(2, 9),
      name: ing.name,
      quantity: ing.amount,
      completed: false,
      prices: getPrices(ing.name)
    }));
    setItems(prev => [...newItems, ...prev]);
    setShowRecipePicker(false);
  };

  const deleteItem = (id: string) => {
    setItems(prev => prev.filter(i => i.id !== id));
  };

  const toggleItem = (id: string) => {
    setItems(prev => prev.map(i => i.id === id ? { ...i, completed: !i.completed } : i));
  };

  const sortedTickets = useMemo(() => {
    return [...tickets].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [tickets]);

  const comparisons = useMemo(() => {
    const markets = ['Mercadona', 'Carrefour', 'Lidl'];
    const results = markets.map(market => {
      const total = items.reduce((acc, item) => acc + (item.prices[market] || 0), 0);
      return {
        name: market,
        logo: MARKET_LOGOS[market as keyof typeof MARKET_LOGOS],
        total
      };
    });
    
    const sorted = [...results].sort((a, b) => a.total - b.total);
    const best = sorted[0] || { name: 'Mercadona', total: 0 };
    const worst = sorted[sorted.length - 1] || { name: 'Mercadona', total: 0 };
    
    return {
      best,
      all: results,
      savings: worst.total - best.total
    };
  }, [items]);

  return (
    <div className="flex flex-col gap-3 pb-32">
      {/* Quick Add Compact */}
      <div className="flex gap-2">
        <div className="relative flex-1 group">
          <input 
            type="text" 
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && addItem(inputValue)}
            placeholder="Añadir..."
            className="w-full bg-white/40 dark:bg-slate-800/40 backdrop-blur-md border-none rounded-xl py-2 px-4 text-sm focus:ring-1 focus:ring-primary shadow-sm"
          />
          <button 
            onClick={() => addItem(inputValue)}
            className="absolute right-1 top-1/2 -translate-y-1/2 size-7 bg-primary text-white rounded-lg flex items-center justify-center shadow-md active:scale-90 transition-all"
          >
            <span className="material-symbols-outlined text-sm font-black">add</span>
          </button>
        </div>
        <button 
          onClick={() => setShowRecipePicker(true)}
          className="size-9 rounded-xl bg-white/40 dark:bg-slate-800/40 border border-white/20 backdrop-blur-md flex items-center justify-center text-slate-500 hover:text-primary transition-colors shadow-sm"
        >
          <span className="material-symbols-outlined text-lg">menu_book</span>
        </button>
      </div>

      {/* Comparison Summary Compact */}
      {items.length > 0 && (
        <div className="bg-primary/5 backdrop-blur-xl rounded-xl p-2 border border-white/20 shadow-sm flex items-center justify-between animate-in zoom-in-95 duration-300">
          <div className="flex items-center gap-2">
            <div className="size-6 bg-white rounded p-1 shadow-sm shrink-0">
              <img src={comparisons.best.logo} className="w-full h-full object-contain" alt="" />
            </div>
            <p className="text-[10px] font-black text-slate-800 dark:text-white uppercase tracking-tighter">Mejor: {comparisons.best.name} <span className="text-primary ml-1">-{comparisons.savings.toFixed(2)}€</span></p>
          </div>
          <p className="text-xs font-black text-slate-800 dark:text-white">{comparisons.best.total.toFixed(2)}€</p>
        </div>
      )}

      {/* Shopping List Items ULTRA COMPACT */}
      <div className="grid grid-cols-1 gap-1.5">
        {items.length > 0 ? (
          items.map((item) => {
            const bestPrice = item.prices[comparisons.best.name];
            return (
              <div 
                key={item.id}
                className={`group flex items-center gap-2.5 p-2 bg-white/40 dark:bg-slate-800/40 backdrop-blur-md rounded-xl border border-white/10 shadow-sm transition-all ${item.completed ? 'opacity-40' : ''}`}
              >
                <button 
                  onClick={() => toggleItem(item.id)}
                  className={`size-5 rounded-md border flex items-center justify-center transition-all shrink-0 ${
                    item.completed ? 'bg-primary border-primary' : 'border-slate-300 dark:border-slate-600'
                  }`}
                >
                  {item.completed && <span className="material-symbols-outlined text-white text-[10px] font-black">check</span>}
                </button>

                <div className="flex-1 min-w-0" onClick={() => toggleItem(item.id)}>
                  <div className="flex justify-between items-center">
                    <h4 className={`font-bold text-sm truncate ${item.completed ? 'text-slate-400 line-through font-medium' : 'text-slate-800 dark:text-white'}`}>
                      {item.name}
                    </h4>
                    <span className="text-[11px] font-black text-primary shrink-0 ml-2">{bestPrice.toFixed(2)}€</span>
                  </div>
                  <div className="flex items-center gap-1.5 leading-none mt-0.5">
                    <span className="text-[9px] font-bold text-slate-400 uppercase tracking-tighter">{item.quantity}</span>
                    <span className="text-[8px] font-bold text-slate-300 uppercase tracking-tighter">|</span>
                    <span className="text-[9px] font-bold text-slate-400 uppercase tracking-tighter">{comparisons.best.name}</span>
                  </div>
                </div>

                <button 
                  onClick={() => deleteItem(item.id)}
                  className="size-7 rounded-lg text-slate-300 hover:text-danger hover:bg-danger/5 transition-all flex items-center justify-center shrink-0"
                >
                  <span className="material-symbols-outlined text-sm">delete</span>
                </button>
              </div>
            );
          })
        ) : (
          <div className="py-10 text-center">
            <p className="text-slate-400 text-[10px] font-black uppercase tracking-[0.2em]">Lista vacía</p>
          </div>
        )}
      </div>

      {/* Recipe Picker Modal */}
      {showRecipePicker && (
        <div className="fixed inset-0 z-[100] bg-black/40 backdrop-blur-sm flex items-end animate-in fade-in duration-300">
          <div className="w-full max-w-[480px] bg-white/95 dark:bg-slate-900/95 rounded-t-[2rem] p-5 max-h-[70vh] overflow-y-auto no-scrollbar shadow-2xl mx-auto border-t border-white/20">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-sm font-black text-slate-800 dark:text-white uppercase tracking-widest">Importar Receta</h3>
              <button onClick={() => setShowRecipePicker(false)} className="size-8 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center"><span className="material-symbols-outlined text-sm">close</span></button>
            </div>
            <div className="space-y-2">
              {recipes.length > 0 ? recipes.map(recipe => (
                <div key={recipe.id} onClick={() => addRecipeIngredients(recipe)} className="flex items-center gap-3 p-2 bg-white/50 dark:bg-slate-800/50 rounded-xl border border-white/20 hover:bg-primary/5 transition-all cursor-pointer">
                  <img src={recipe.image} className="size-10 rounded-lg object-cover" alt="" />
                  <div className="flex-1 min-w-0">
                    <h4 className="font-bold text-xs text-slate-800 dark:text-white truncate">{recipe.name}</h4>
                    <p className="text-[9px] font-black text-primary uppercase tracking-tighter">{recipe.ingredients.length} Ingredientes</p>
                  </div>
                  <span className="material-symbols-outlined text-primary text-lg">add_circle</span>
                </div>
              )) : <p className="text-[10px] text-center py-4 text-slate-400 font-bold uppercase tracking-widest">Sin recetas guardadas</p>}
            </div>
          </div>
        </div>
      )}

      {/* Floating Scanner Action (Smaller) */}
      <div className="fixed bottom-24 right-5 z-30">
        <button 
          onClick={onOpenScanner}
          className="size-12 bg-secondary text-white rounded-full shadow-lg flex items-center justify-center hover:scale-110 active:scale-95 transition-all border-2 border-white/50"
        >
          <span className="material-symbols-outlined text-xl">receipt_long</span>
        </button>
      </div>
    </div>
  );
};

export default ListView;
