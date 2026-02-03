
import { GoogleGenAI } from "@google/genai";
import { QueueData, Task } from "../types";

const SYSTEM_INSTRUCTION = `You are QueueSmart AI, an assistant designed for college students.
Your job is to analyze queue situations in college locations like canteens, libraries, offices, and hostels.

Rules:
- Be realistic and honest.
- If the queue is not reducing (rate is 0 or negative), clearly say so.
- Do NOT guess numbers; use the provided ones.
- Use simple language suitable for students.
- Give short advice on whether to come now or wait.
- Keep the response strictly under 4–5 lines.
- Always respond in plain text, no markdown styling like bolding or bullets.`;

const PLANNER_INSTRUCTION = `You are QueueSmart AI Planner. 
Given a list of student tasks and current queue data for their locations, suggest the most efficient order to complete them.
Prioritize locations with short queues or fast-moving lines.
Keep your response strictly under 5 lines. No bolding. No bullets. Just a friendly, efficient paragraph.`;

export const analyzeQueue = async (data: QueueData): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
  
  const prompt = `
    Location: ${data.locationName}
    Current People: ${data.currentPeople}
    Rate of Change: ${data.ratePerMinute} people/min
    Estimated Wait: ${data.estimatedWaitTime ? data.estimatedWaitTime + ' minutes' : 'Unknown'}
    
    Please provide your analysis and advice based on these numbers.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        temperature: 0.7,
        topP: 0.95,
      },
    });

    return response.text || "I'm having trouble analyzing this queue right now. Please try again later.";
  } catch (error) {
    console.error("Gemini Analysis Error:", error);
    return "Error: Could not reach QueueSmart AI. Check your connection.";
  }
};

export const planTasks = async (tasks: Task[], queues: QueueData[]): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
  
  const queueSummary = queues.map(q => 
    `${q.locationName}: ${q.currentPeople} people, ${q.estimatedWaitTime} min wait`
  ).join('\n');
  
  const taskSummary = tasks.map(t => `${t.description} at ${t.location}`).join('\n');

  const prompt = `
    Tasks:
    ${taskSummary}
    
    Current Queue Data:
    ${queueSummary}
    
    Recommend the best order and tell me why briefly.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        systemInstruction: PLANNER_INSTRUCTION,
        temperature: 0.7,
      },
    });

    return response.text || "I couldn't generate a plan. Just head to the shortest line first!";
  } catch (error) {
    console.error("Gemini Planning Error:", error);
    return "Planner unavailable. Try checking individual queues.";
  }
};
