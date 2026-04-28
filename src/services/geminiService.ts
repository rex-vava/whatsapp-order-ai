import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export interface ExtractedOrder {
  items: { name: string; quantity: number; price: number }[];
  customerName?: string;
  totalAmount: number;
}

export async function processOrderContent(content: string, isVoice: boolean): Promise<ExtractedOrder> {
  const model = "gemini-3-flash-preview";
  
  const systemInstruction = `
    You are an AI order processor for a local store.
    Your task is to extract items, quantities, and prices from the customer message.
    If prices are not mentioned, use 0.
    Calculate the total amount.
    Return a structured JSON.
  `;

  const prompt = isVoice 
    ? `Process this voice transcription into an order: "${content}"`
    : `Process this text message into an order: "${content}"`;

  const response = await ai.models.generateContent({
    model,
    contents: prompt,
    config: {
      systemInstruction,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          items: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                quantity: { type: Type.NUMBER },
                price: { type: Type.NUMBER }
              },
              required: ["name", "quantity", "price"]
            }
          },
          customerName: { type: Type.STRING },
          totalAmount: { type: Type.NUMBER }
        },
        required: ["items", "totalAmount"]
      }
    }
  });

  return JSON.parse(response.text || "{}") as ExtractedOrder;
}

export async function generateAutoResponse(order: ExtractedOrder): Promise<string> {
  const model = "gemini-3-flash-preview";
  
  const prompt = `
    Generate a friendly WhatsApp response for the following order:
    Customer: ${order.customerName || "Customer"}
    Items: ${order.items.map(i => `${i.quantity}x ${i.name}`).join(", ")}
    Total: $${order.totalAmount}
    
    The response should confirm receipt and say we are processing it.
  `;

  const response = await ai.models.generateContent({
    model,
    contents: prompt,
  });

  return response.text || "Order received! We are processing it.";
}
