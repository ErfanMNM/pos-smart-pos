
import { GoogleGenAI } from "@google/genai";
import { MENU_ITEMS } from "../constants";

// Corrected initialization: Moved inside the function to ensure it uses the most up-to-date API key
export const askChefAI = async (query: string): Promise<string> => {
  // Fixed: Use process.env.API_KEY directly in named parameter object as per guidelines.
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const menuContext = MENU_ITEMS.map(item => `${item.name} (${item.category}): ${item.description} - ${item.price} VND`).join('\n');

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `
        Bạn là một trợ lý ảo am hiểu về ẩm thực và là nhân viên pha chế tại một quán cà phê hiện đại.
        Đây là thực đơn của quán:
        ${menuContext}

        Câu hỏi của khách hàng: "${query}"

        Hãy trả lời ngắn gọn, lịch sự, thân thiện bằng Tiếng Việt.
        Hãy gợi ý các món trong thực đơn nếu phù hợp.
        Nếu câu hỏi về dị ứng không có trong mô tả, hãy khuyên khách hỏi trực tiếp nhân viên.
      `,
      config: {
        // Fixed: Removed maxOutputTokens to prevent potential blocking and simplify the request.
      }
    });
    // Fixed: Accessed .text property directly (not a method) as per SDK specifications.
    return response.text || "Xin lỗi, tôi không thể tạo câu trả lời lúc này.";
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "Tôi đang gặp sự cố kết nối với Bếp trưởng AI.";
  }
};
