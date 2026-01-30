export interface SlideOutline {
  chapter: number;
  title: string;
  description: string;
  points: string[];
  type: 'summary' | 'analysis' | 'problem' | 'solution' | 'conclusion';
  status: 'draft' | 'refining' | 'completed';
  keywords?: string[];
  thought?: string;
  selfCheck?: string;
  slideImage?: string;
  sources?: { title: string; uri: string }[]; // 联网溯源链接
  imageConfig?: {
    style: string;
    aspectRatio: "1:1" | "16:9" | "4:3" | "9:16" | "3:4";
  };
}

export enum AppScreen {
  HOME = 'home',
  OUTLINE = 'outline',
  PREVIEW = 'preview',
  PROJECTS = 'projects',
  SETTINGS = 'settings',
  LAB = 'lab'
}

export type AIProvider = 'gemini' | 'ollama' | 'builtin';
export type AppBackgroundTheme = 'mesh' | 'dark' | 'gray';

export interface UserPreferences {
  defaultTheme: string;
  autoSave: boolean;
  highPrecisionMode: boolean;
  webSearchEnabled: boolean; // 联网搜索开关
  language: 'zh-CN' | 'en-US';
  aiProvider: AIProvider;
  ollamaEndpoint: string;
  ollamaModel: string;
  appTheme: AppBackgroundTheme;
}

export interface GenerationConfig {
  prompt: string;
  outlines: SlideOutline[];
  selectedTheme: string;
  slideCount: number;
  customTemplate?: {
    name: string;
    data: string; // Base64 data of the background or reference
  };
}

export interface SavedProject {
  id: string;
  timestamp: number;
  config: GenerationConfig;
}

export type ImageSize = '1K' | '2K' | '4K';
export type VideoAspectRatio = '16:9' | '9:16';