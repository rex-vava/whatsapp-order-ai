import { useState, useEffect } from 'react';
import { collection, query, orderBy, onSnapshot, doc, updateDoc, Timestamp } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { motion, AnimatePresence } from 'motion/react';
import { Phone, Clock, ShoppingBag, CheckCircle2, XCircle, Loader2, ArrowRight, Lock } from 'lucide-react';
import { useAuth } from '../lib/AuthContext';

interface OrderItem {
  name: string;
  quantity: number;
  price: number;
}

interface Order {
  id: string;
  customerName: string;
  customerPhone: string;
  items: OrderItem[];
  totalAmount: number;
  status: 'pending' | 'processing' | 'completed' | 'cancelled';
  orderType: 'voice' | 'text';
  rawContent: string;
  aiSummary: string;
  createdAt: any;
}

export function Dashboard() {
  const { user, isAdmin, loading: authLoading, login } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  useEffect(() => {
    if (authLoading || !isAdmin) {
      setLoading(false);
      return;
    }

    const q = query(collection(db, 'orders'), orderBy('createdAt', 'desc'));
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const ordersData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Order[];
      setOrders(ordersData);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'orders');
    });

    return () => unsubscribe();
  }, []);

  const updateStatus = async (id: string, newStatus: string) => {
    try {
      await updateDoc(doc(db, 'orders', id), { 
        status: newStatus,
        updatedAt: Timestamp.now()
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `orders/${id}`);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'text-orange-500';
      case 'processing': return 'text-blue-500';
      case 'completed': return 'text-green-500';
      case 'cancelled': return 'text-red-500';
      default: return 'text-gray-500';
    }
  };

  if (authLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Loader2 className="animate-spin text-[#141414]" size={32} />
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="flex flex-col items-center justify-center h-screen p-8 text-center bg-white">
        <div className="w-16 h-16 bg-[#FDFDFB] rounded-3xl border border-[#141414]/10 flex items-center justify-center mb-6 shadow-xl">
          <Lock size={32} className="text-[#141414]" />
        </div>
        <h2 className="text-3xl font-bold mb-4 tracking-tight">Admin Terminal Locked</h2>
        <p className="text-[#A0A0A0] max-w-md mb-8 leading-relaxed font-medium">
          Access to the ordering database is restricted to authorized personnel. 
          Please sign in with an admin-approved account to view live orders.
        </p>
        <button 
          onClick={login}
          className="bg-[#141414] text-white px-8 py-4 rounded-2xl font-bold hover:scale-105 active:scale-95 transition-all shadow-xl flex items-center gap-2"
        >
          Authenticate Identity <ArrowRight size={18} />
        </button>
      </div>
    );
  }

  return (
    <div className="p-8 max-w-[1400px] mx-auto">
      <header className="mb-12 flex justify-between items-end">
        <div>
          <h1 className="text-4xl font-bold tracking-tight mb-2">Order Terminal</h1>
          <p className="text-[#A0A0A0] uppercase text-[10px] tracking-[0.2em] font-mono">Live system feed • europe-west1</p>
        </div>
        <div className="flex gap-4">
          <div className="bg-white border border-[#141414]/10 p-4 rounded-xl shadow-sm">
            <span className="block text-[10px] text-[#A0A0A0] uppercase mb-1">Active Now</span>
            <span className="text-2xl font-mono font-bold">{orders.filter(o => o.status === 'pending' || o.status === 'processing').length}</span>
          </div>
          <div className="bg-white border border-[#141414]/10 p-4 rounded-xl shadow-sm">
            <span className="block text-[10px] text-[#A0A0A0] uppercase mb-1">Total Volume</span>
            <span className="text-2xl font-mono font-bold">${orders.reduce((acc, o) => acc + o.totalAmount, 0).toFixed(2)}</span>
          </div>
        </div>
      </header>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <Loader2 className="animate-spin text-[#141414]" size={32} />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-4">
            <div className="grid grid-cols-6 px-4 py-2 text-[10px] uppercase tracking-widest text-[#A0A0A0] font-mono border-b border-[#141414]/10">
              <div className="col-span-2">Customer</div>
              <div>Type</div>
              <div>Total</div>
              <div>Status</div>
              <div className="text-right">Time</div>
            </div>
            
            <div className="space-y-1">
              {orders.map((order) => (
                <motion.div 
                  layout
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  key={order.id}
                  onClick={() => setSelectedOrder(order)}
                  className={`grid grid-cols-6 items-center px-4 py-4 cursor-pointer transition-all duration-200 border rounded-xl ${selectedOrder?.id === order.id ? 'border-[#141414] bg-white shadow-md' : 'border-transparent hover:bg-white hover:border-[#141414]/10'}`}
                >
                  <div className="col-span-2 flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-[10px] font-bold ${order.orderType === 'voice' ? 'bg-purple-100 text-purple-600' : 'bg-blue-100 text-blue-600'}`}>
                      {order.customerName ? order.customerName[0].toUpperCase() : '?'}
                    </div>
                    <div>
                      <div className="font-medium text-sm">{order.customerName || 'Anonymous'}</div>
                      <div className="text-[10px] text-[#A0A0A0] font-mono">{order.customerPhone}</div>
                    </div>
                  </div>
                  <div>
                    <span className={`text-[10px] uppercase font-bold tracking-tighter px-2 py-0.5 rounded ${order.orderType === 'voice' ? 'bg-purple-50 text-purple-600' : 'bg-blue-50 text-blue-600'}`}>
                      {order.orderType}
                    </span>
                  </div>
                  <div className="font-mono font-bold">${order.totalAmount.toFixed(2)}</div>
                  <div className={`text-[10px] uppercase font-bold flex items-center gap-1.5 ${getStatusColor(order.status)}`}>
                    <div className={`w-1.5 h-1.5 rounded-full ${getStatusColor(order.status).replace('text-', 'bg-')}`} />
                    {order.status}
                  </div>
                  <div className="text-right text-[10px] text-[#A0A0A0] font-mono">
                    {order.createdAt?.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </div>
                </motion.div>
              ))}
            </div>
          </div>

          <div className="lg:col-start-3">
            <AnimatePresence mode="wait">
              {selectedOrder ? (
                <motion.div 
                  key={selectedOrder.id}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  className="bg-white border border-[#141414] p-6 rounded-2xl shadow-xl sticky top-8"
                >
                  <div className="flex justify-between items-start mb-6">
                    <div>
                      <h2 className="text-lg font-bold">Order Details</h2>
                      <p className="text-[10px] text-[#A0A0A0] font-mono tracking-tighter uppercase">{selectedOrder.id}</p>
                    </div>
                    <button 
                      onClick={() => setSelectedOrder(null)}
                      className="text-[#A0A0A0] hover:text-[#141414]"
                    >
                      ×
                    </button>
                  </div>

                  <div className="space-y-6">
                    <section>
                      <h3 className="text-[10px] uppercase tracking-widest text-[#A0A0A0] mb-3">Line Items</h3>
                      <div className="space-y-2">
                        {selectedOrder.items.map((item, i) => (
                          <div key={i} className="flex justify-between text-sm py-2 border-b border-dashed border-[#141414]/5">
                            <span>{item.quantity}x {item.name}</span>
                            <span className="font-mono">${(item.price * item.quantity).toFixed(2)}</span>
                          </div>
                        ))}
                        <div className="flex justify-between pt-2 font-bold">
                          <span>Total</span>
                          <span className="font-mono">${selectedOrder.totalAmount.toFixed(2)}</span>
                        </div>
                      </div>
                    </section>

                    <section>
                      <h3 className="text-[10px] uppercase tracking-widest text-[#A0A0A0] mb-3">AI Context</h3>
                      <div className="bg-[#FDFDFB] p-4 rounded-xl border border-[#141414]/5 text-sm italic text-[#141414]/70">
                        "{selectedOrder.rawContent}"
                      </div>
                      <div className="mt-2 text-[11px] bg-green-50 text-green-700 p-2 rounded-lg leading-tight">
                        <span className="font-bold">Summary:</span> {selectedOrder.aiSummary}
                      </div>
                    </section>

                    <section className="pt-6 border-t border-[#141414]/10">
                      <h3 className="text-[10px] uppercase tracking-widest text-[#A0A0A0] mb-3">Actions</h3>
                      <div className="grid grid-cols-2 gap-2">
                        <button 
                          onClick={() => updateStatus(selectedOrder.id, 'processing')}
                          className="flex items-center justify-center gap-2 py-2 px-4 bg-[#141414] text-white rounded-xl text-xs font-bold hover:bg-black transition-colors"
                        >
                          Process
                        </button>
                        <button 
                          onClick={() => updateStatus(selectedOrder.id, 'completed')}
                          className="flex items-center justify-center gap-2 py-2 px-4 border border-[#141414] text-[#141414] rounded-xl text-xs font-bold hover:bg-[#141414]/5 transition-colors"
                        >
                          Complete
                        </button>
                      </div>
                    </section>
                  </div>
                </motion.div>
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-center p-12 border-2 border-dashed border-[#141414]/10 rounded-3xl text-[#A0A0A0]">
                  <ShoppingBag size={48} className="mb-4 opacity-20" />
                  <p className="text-sm font-medium">Select an order to view interaction history and AI analysis</p>
                </div>
              )}
            </AnimatePresence>
          </div>
        </div>
      )}
    </div>
  );
}
