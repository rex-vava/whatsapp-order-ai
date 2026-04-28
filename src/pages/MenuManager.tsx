import { useState, useEffect } from 'react';
import { collection, query, onSnapshot, doc, addDoc, deleteDoc, updateDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { Plus, Trash2, Edit2, Check, X, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface MenuItem {
  id: string;
  name: string;
  description: string;
  price: number;
  category: string;
}

export function MenuManager() {
  const [items, setItems] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAdding, setIsAdding] = useState(false);
  const [newItem, setNewItem] = useState({ name: '', description: '', price: 0, category: 'Food' });

  useEffect(() => {
    const q = query(collection(db, 'menu'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const menuData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as MenuItem[];
      setItems(menuData);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'menu');
    });

    return () => unsubscribe();
  }, []);

  const handleAdd = async () => {
    if (!newItem.name || newItem.price <= 0) return;
    try {
      await addDoc(collection(db, 'menu'), newItem);
      setIsAdding(false);
      setNewItem({ name: '', description: '', price: 0, category: 'Food' });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'menu');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'menu', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `menu/${id}`);
    }
  };

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <header className="mb-12 flex justify-between items-center">
        <div>
          <h1 className="text-4xl font-bold tracking-tight mb-2">Menu Inventory</h1>
          <p className="text-[#A0A0A0] uppercase text-[10px] tracking-[0.2em] font-mono">Manage store catalog</p>
        </div>
        <button 
          onClick={() => setIsAdding(true)}
          className="flex items-center gap-2 bg-[#141414] text-white px-6 py-3 rounded-xl text-sm font-bold hover:scale-105 active:scale-95 transition-all shadow-lg"
        >
          <Plus size={18} /> Add Item
        </button>
      </header>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <Loader2 className="animate-spin text-[#141414]" size={32} />
        </div>
      ) : (
        <div className="grid gap-4">
          <AnimatePresence mode="popLayout">
            {isAdding && (
              <motion.div 
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="bg-white border-2 border-[#141414] p-6 rounded-2xl shadow-xl flex gap-4 items-end"
              >
                <div className="flex-1 space-y-2">
                  <label className="text-[10px] uppercase font-bold text-[#A0A0A0]">Item Name</label>
                  <input 
                    className="w-full border-b border-[#141414]/10 py-2 outline-none focus:border-[#141414]"
                    placeholder="e.g. Pepperoni Pizza"
                    value={newItem.name}
                    onChange={(e) => setNewItem({...newItem, name: e.target.value})}
                  />
                </div>
                <div className="w-24 space-y-2">
                  <label className="text-[10px] uppercase font-bold text-[#A0A0A0]">Price ($)</label>
                  <input 
                    type="number"
                    className="w-full border-b border-[#141414]/10 py-2 outline-none focus:border-[#141414] font-mono font-bold"
                    value={newItem.price}
                    onChange={(e) => setNewItem({...newItem, price: parseFloat(e.target.value)})}
                  />
                </div>
                <button 
                  onClick={handleAdd}
                  className="bg-[#141414] text-white p-3 rounded-lg"
                >
                  <Check size={20} />
                </button>
                <button 
                  onClick={() => setIsAdding(false)}
                  className="border border-[#141414]/10 p-3 rounded-lg text-red-500"
                >
                  <X size={20} />
                </button>
              </motion.div>
            )}

            {items.map((item) => (
              <motion.div 
                layout
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, x: -20 }}
                key={item.id}
                className="bg-white border border-[#141414]/5 p-5 rounded-2xl flex items-center justify-between group hover:border-[#141414]/20 transition-all hover:shadow-md"
              >
                <div>
                  <h3 className="font-bold text-lg">{item.name}</h3>
                  <p className="text-sm text-[#A0A0A0]">{item.description || 'No description provided'}</p>
                  <span className="text-[10px] uppercase tracking-widest bg-gray-100 px-2 py-0.5 rounded mt-2 inline-block">
                    {item.category}
                  </span>
                </div>
                <div className="flex items-center gap-8">
                  <div className="text-xl font-mono font-black text-[#141414]">
                    ${item.price.toFixed(2)}
                  </div>
                  <button 
                    onClick={() => handleDelete(item.id)}
                    className="p-2 text-red-500 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-50 rounded-lg"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
