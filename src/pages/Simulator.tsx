import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Send, Mic, Phone, ArrowLeft, MoreVertical, Paperclip, Smile, Play, Pause, Square, Loader2 } from 'lucide-react';
import { processOrderContent, generateAutoResponse } from '../services/geminiService';
import { collection, addDoc, Timestamp } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';

interface Message {
  id: string;
  role: 'customer' | 'bot';
  content: string;
  type: 'text' | 'voice';
  timestamp: Date;
  status?: 'sending' | 'sent' | 'processing';
}

export function Simulator() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = async (text: string, type: 'text' | 'voice') => {
    if (!text.trim()) return;

    const customerMsg: Message = {
      id: Date.now().toString(),
      role: 'customer',
      content: text,
      type,
      timestamp: new Date(),
      status: 'sending'
    };

    setMessages(prev => [...prev, customerMsg]);
    setInputValue('');
    setIsProcessing(true);

    try {
      // 1. Process with Gemini
      const extracted = await processOrderContent(text, type === 'voice');
      
      // 2. Save to Firestore
      const orderData = {
        customerName: extracted.customerName || 'WhatsApp Customer',
        customerPhone: '+1' + Math.floor(Math.random() * 9000000000 + 1000000000),
        items: extracted.items,
        totalAmount: extracted.totalAmount,
        status: 'pending',
        orderType: type,
        rawContent: text,
        aiSummary: `Processed ${extracted.items.length} items. Total: $${extracted.totalAmount}`,
        createdAt: Timestamp.now()
      };

      await addDoc(collection(db, 'orders'), orderData);

      // 3. Update message status
      setMessages(prev => prev.map(m => m.id === customerMsg.id ? { ...m, status: 'sent' } : m));

      // 4. Generate Auto Response
      const responseText = await generateAutoResponse(extracted);
      const botMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: 'bot',
        content: responseText,
        type: 'text',
        timestamp: new Date()
      };

      setMessages(prev => [...prev, botMsg]);
    } catch (error) {
      console.error(error);
      const errorMsg: Message = {
        id: 'err-' + Date.now(),
        role: 'bot',
        content: "Sorry, I couldn't process your order right now. Please try again.",
        type: 'text',
        timestamp: new Date()
      };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setIsProcessing(false);
    }
  };

  const startVoiceSim = () => {
    setIsRecording(true);
    // Simulate recording for 3 seconds
    setTimeout(() => {
      setIsRecording(false);
      const simulatedTranscripts = [
        "I'd like to order two pepperoni pizzas and a large coke please",
        "Can I get three cheeseburgers and some fries? My name is Romeo.",
        "Hello, I want one order of sushi rolls and a green tea."
      ];
      const randomTranscript = simulatedTranscripts[Math.floor(Math.random() * simulatedTranscripts.length)];
      handleSend(randomTranscript, 'voice');
    }, 2000);
  };

  return (
    <div className="flex flex-col h-screen bg-[#E5DDD5]">
      {/* WhatsApp Header */}
      <header className="bg-[#075E54] text-white p-4 flex items-center justify-between shadow-md">
        <div className="flex items-center gap-4">
          <ArrowLeft size={20} className="lg:hidden" />
          <div className="w-10 h-10 rounded-full bg-gray-300 flex items-center justify-center text-[#075E54] font-bold">
            V
          </div>
          <div>
            <h1 className="font-bold text-sm">VoiceOrder AI (Romeo's Store)</h1>
            <p className="text-[10px] text-white/70">Online</p>
          </div>
        </div>
        <div className="flex gap-4">
          <Phone size={18} />
          <MoreVertical size={18} />
        </div>
      </header>

      {/* Messages */}
      <div 
        ref={scrollRef}
        className="flex-1 overflow-y-auto p-4 space-y-3 flex flex-col pt-6"
      >
        <div className="self-center bg-[#D1E9FF] text-[#075E54] text-[10px] px-3 py-1 rounded-lg uppercase tracking-widest font-bold mb-4 shadow-sm">
          System Interception Active
        </div>

        {messages.length === 0 && (
          <div className="self-center mt-12 bg-white/80 p-8 rounded-3xl text-center max-w-sm shadow-xl backdrop-blur-md">
            <MessageSquare className="mx-auto mb-4 text-[#075E54]" size={32} />
            <h2 className="font-bold text-gray-800 mb-2">Start a Simulation</h2>
            <p className="text-sm text-gray-500">Record a voice note or type a message to see the AI agent process your order in real-time.</p>
          </div>
        )}

        {messages.map((msg) => (
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            key={msg.id}
            className={`max-w-[80%] rounded-2xl p-3 text-sm shadow-sm relative ${msg.role === 'customer' ? 'bg-[#DCF8C6] self-end rounded-tr-none' : 'bg-white self-start rounded-tl-none'}`}
          >
            {msg.type === 'voice' && (
              <div className="flex items-center gap-3 mb-2 pb-2 border-b border-black/5 opacity-70">
                <div className="w-8 h-8 rounded-full bg-[#075E54]/20 flex items-center justify-center text-[#075E54]">
                  <Play size={14} fill="currentColor" />
                </div>
                <div className="flex-1 h-1 bg-[#075E54]/10 rounded-full overflow-hidden">
                  <div className="w-[60%] h-full bg-[#075E54]" />
                </div>
                <span className="text-[10px] font-mono">0:12</span>
              </div>
            )}
            <p className={msg.type === 'voice' ? 'italic' : ''}>{msg.content}</p>
            <div className="flex justify-end items-center gap-1 mt-1">
              <span className="text-[10px] text-gray-500">
                {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
              {msg.role === 'customer' && (
                <span className="text-blue-500">
                  {msg.status === 'sending' ? '••' : '✓✓'}
                </span>
              )}
            </div>
          </motion.div>
        ))}

        {isProcessing && (
          <div className="bg-white self-start p-3 rounded-2xl rounded-tl-none text-sm shadow-sm flex items-center gap-2">
            <Loader2 className="animate-spin text-[#075E54]" size={16} />
            <span className="italic text-gray-500">AI is understanding your order...</span>
          </div>
        )}
      </div>

      {/* Input */}
      <footer className="p-3 bg-[#F0F2F5] flex items-center gap-2 border-t border-gray-200">
        <Smile size={24} className="text-gray-500" />
        <Paperclip size={24} className="text-gray-500 -rotate-45" />
        <div className="flex-1 bg-white rounded-full px-4 py-2 flex items-center border border-gray-100 shadow-inner">
          <input 
            type="text" 
            placeholder="Type a message" 
            className="flex-1 outline-none text-sm"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend(inputValue, 'text')}
          />
        </div>
        <div className="flex items-center gap-2">
          {inputValue ? (
            <button 
              onClick={() => handleSend(inputValue, 'text')}
              className="w-12 h-12 rounded-full bg-[#00A884] text-white flex items-center justify-center shadow-lg hover:scale-105 active:scale-95 transition-transform"
            >
              <Send size={20} />
            </button>
          ) : (
            <button 
              onClick={startVoiceSim}
              className={`w-12 h-12 rounded-full flex items-center justify-center shadow-lg transition-all ${isRecording ? 'bg-red-500 animate-pulse' : 'bg-[#00A884] text-white hover:scale-105 active:scale-95'}`}
            >
              {isRecording ? <Square size={20} fill="white" /> : <Mic size={20} />}
            </button>
          )}
        </div>
      </footer>
    </div>
  );
}

import { MessageSquare } from 'lucide-react';
