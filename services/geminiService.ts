import { GoogleGenAI } from "@google/genai";
import { Task, Language } from "../types";

// Safely access process.env to prevent "ReferenceError: process is not defined" in browser environments
const getApiKey = () => {
  try {
    // @ts-ignore
    if (typeof process !== 'undefined' && process.env) {
      // @ts-ignore
      return process.env.API_KEY || '';
    }
  } catch (e) {
    // Ignore error if process is not defined
  }
  return '';
};

const apiKey = getApiKey();
const ai = new GoogleGenAI({ apiKey });

export const analyzeSchedule = async (date: string, tasks: Task[], language: Language): Promise<string> => {
  if (!apiKey) {
    return language === 'zh' 
      ? "缺少 API Key。请配置 process.env.API_KEY 以使用 AI 功能。"
      : "API Key is missing. Please configure process.env.API_KEY to use AI features.";
  }

  if (tasks.length === 0) {
    return language === 'zh'
      ? "今天没有安排任务。享受您的闲暇时光或提前规划！"
      : "No tasks scheduled for this day. Enjoy your free time or plan ahead!";
  }

  const formatTask = (t: Task) => {
    const timeInfo = t.startTime && t.endTime ? `[${t.startTime}-${t.endTime}]` : `[Deadline]`;
    const catInfo = t.category === 'Work' && t.workSubCategory ? `Work(${t.workSubCategory})` : t.category;
    return `- ${timeInfo} ${catInfo}: ${t.title}`;
  };

  const formatTaskZh = (t: Task) => {
    const timeInfo = t.startTime && t.endTime ? `[${t.startTime}-${t.endTime}]` : `[截止日期]`;
    const catInfo = t.category === 'Work' && t.workSubCategory ? `工作(${t.workSubCategory})` : (t.category === 'Work' ? '工作' : '生活');
    return `- ${timeInfo} ${catInfo}: ${t.title}`;
  };

  const promptEn = `
    You are a productivity expert. Analyze the following schedule for ${date}.
    
    Tasks:
    ${tasks.map(formatTask).join('\n')}

    Please provide a brief, encouraging assessment (max 100 words) of the workload balance, identifying potential bottlenecks or praising good time management.
  `;

  const promptZh = `
    你是一位效率专家。请分析 ${date} 的以下日程安排。
    
    任务列表:
    ${tasks.map(formatTaskZh).join('\n')}

    请提供一段简短、鼓励性的评估（不超过100字），分析工作量平衡，指出潜在的瓶颈或表扬良好的时间管理。请用中文回答。
  `;

  const prompt = language === 'zh' ? promptZh : promptEn;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });
    return response.text || (language === 'zh' ? "无法生成分析。" : "Could not generate analysis.");
  } catch (error) {
    console.error("Gemini API Error:", error);
    return language === 'zh' ? "抱歉，目前无法分析您的日程。" : "Sorry, I couldn't analyze your schedule at the moment.";
  }
};