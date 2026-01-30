
import { GoogleGenAI, Type } from "@google/genai";
import { SlideOutline, AIProvider, UserPreferences, ImageSize, VideoAspectRatio } from "../types";

const getPrefs = (): UserPreferences => {
  const stored = localStorage.getItem('synthetix_ai_prefs');
  if (stored) return JSON.parse(stored);
  return {
    defaultTheme: 'Creative',
    autoSave: true,
    highPrecisionMode: false,
    webSearchEnabled: true,
    language: 'zh-CN',
    aiProvider: 'builtin',
    ollamaEndpoint: 'http://localhost:11434',
    ollamaModel: 'deepseek-r1:1.5b',
    appTheme: 'mesh'
  };
};

export const checkAndOpenKeySelector = async () => {
  // @ts-ignore
  const hasKey = await window.aistudio.hasSelectedApiKey();
  if (!hasKey) {
    // @ts-ignore
    await window.aistudio.openSelectKey();
    return true; // Assume success after trigger
  }
  return true;
};

// Fix: Add error handling for API Key selection and "not found" errors in image generation
export const generateProImage = async (prompt: string, size: ImageSize): Promise<string> => {
  await checkAndOpenKeySelector();
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-image-preview',
      contents: { parts: [{ text: prompt }] },
      config: {
        imageConfig: {
          aspectRatio: "1:1",
          imageSize: size
        }
      }
    });

    for (const part of response.candidates[0].content.parts) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
  } catch (e: any) {
    if (e.message?.includes("Requested entity was not found")) {
      // @ts-ignore
      await window.aistudio.openSelectKey();
      throw new Error("API Key 失效或未找到，请重新选择。");
    }
    throw e;
  }
  throw new Error("No image generated");
};

// Fix: Ensure robust video generation operation polling and key handling
export const generateVeoVideo = async (
  imagePrompt: string, 
  base64Image: string, 
  aspectRatio: VideoAspectRatio,
  onProgress: (msg: string) => void
): Promise<string> => {
  await checkAndOpenKeySelector();
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  onProgress("正在初始化 Veo 3.1 引擎...");
  
  let operation;
  try {
    operation = await ai.models.generateVideos({
      model: 'veo-3.1-fast-generate-preview',
      prompt: imagePrompt || 'Animate this image with cinematic movement',
      image: {
        imageBytes: base64Image.split(',')[1],
        mimeType: 'image/png',
      },
      config: {
        numberOfVideos: 1,
        resolution: '720p',
        aspectRatio: aspectRatio
      }
    });
  } catch (e: any) {
    if (e.message?.includes("Requested entity was not found")) {
      // @ts-ignore
      await window.aistudio.openSelectKey();
      throw new Error("API Key 失效，请重新选择并重试。");
    }
    throw e;
  }

  onProgress("视频生成中，这可能需要几分钟时间...");

  while (!operation.done) {
    await new Promise(resolve => setTimeout(resolve, 10000));
    try {
      // Re-create instance to ensure latest key is used if it was updated during long polling
      const aiLoop = new GoogleGenAI({ apiKey: process.env.API_KEY });
      operation = await aiLoop.operations.getVideosOperation({ operation: operation });
    } catch (e: any) {
      if (e.message?.includes("Requested entity was not found")) {
        // @ts-ignore
        await window.aistudio.openSelectKey();
        throw new Error("API Key 失效，请重新选择并重试。");
      }
      throw e;
    }
  }

  const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
  if (!downloadLink) throw new Error("Video generation failed");

  return `${downloadLink}&key=${process.env.API_KEY}`;
};

// Fix: Use responseSchema for structured JSON output as per guidelines
export const generateSlideOutline = async (
  prompt: string, 
  slideCount: number = 7,
  onProgress?: (status: string, progress: number) => void
): Promise<SlideOutline[]> => {
  const prefs = getPrefs();
  const isOnline = navigator.onLine;

  if (!isOnline && prefs.aiProvider !== 'ollama') {
    return Array.from({ length: slideCount }).map((_, i) => ({
      chapter: i + 1,
      title: `${prompt} - 逻辑维度 ${i + 1}`,
      description: `离线生成的内容。`,
      points: ["核心逻辑分析", "现状评估", "未来规划"],
      status: 'completed',
      type: 'summary',
      keywords: ["Technology", "Business", "Logic"]
    }));
  }

  if (onProgress) onProgress(`初始化 ${prefs.aiProvider.toUpperCase()} 引擎...`, 10);

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const modelName = prefs.aiProvider === 'builtin' ? 'gemini-3-flash-preview' : 'gemini-3-pro-preview';
  
  const response = await ai.models.generateContent({
    model: modelName,
    contents: `你是一个顶级的 PPT 架构师。请为主题 "${prompt}" 生成一个包含 ${slideCount} 页的大纲。对于每一页，请务必提供 3 个用于生成高质量背景图或插图的英文关键词。`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            chapter: { type: Type.INTEGER, description: '章节编号' },
            thought: { type: Type.STRING, description: '思维链推理过程' },
            title: { type: Type.STRING, description: '幻灯片标题' },
            description: { type: Type.STRING, description: '幻灯片简述' },
            points: { type: Type.ARRAY, items: { type: Type.STRING }, description: '核心要点列表' },
            keywords: { type: Type.ARRAY, items: { type: Type.STRING }, description: '3个用于AI绘图的视觉关键词 (英文)' },
            type: { type: Type.STRING, description: '幻灯片类型: summary, analysis, problem, solution, conclusion' },
            selfCheck: { type: Type.STRING, description: '逻辑自检' }
          },
          required: ["chapter", "thought", "title", "description", "points", "keywords", "type", "selfCheck"]
        }
      }
    }
  });

  const data = JSON.parse(response.text || '[]');
  return data.map((item: any) => ({
    ...item,
    status: 'completed',
    imageConfig: { style: '3D Render', aspectRatio: '16:9' }
  }));
};

// Fix: Create instance right before API call to ensure context freshness
export const auditSlideLogic = async (slide: any): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const res = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: `请对以下 PPT 内容进行逻辑审计: ${JSON.stringify(slide)}`
  });
  return res.text || "审计完成。";
};

export const testOllamaConnection = async (endpoint: string): Promise<boolean> => {
  try {
    const res = await fetch(`${endpoint}/api/tags`);
    return res.ok;
  } catch { return false; }
};
