
import React, { useState, useRef, useEffect } from 'react';
import { AppScreen, GenerationConfig, SlideOutline, SavedProject, UserPreferences, AIProvider, AppBackgroundTheme, ImageSize, VideoAspectRatio } from './types';
import { generateSlideOutline, auditSlideLogic, testOllamaConnection, generateProImage, generateVeoVideo } from './services/gemini';
import { Navbar } from './components/Navbar';
import { GlassCard } from './components/GlassCard';
import pptxgen from 'pptxgenjs';

const THEMES = [
  { name: 'Professional', label_zh: '商务专业', label_en: 'Professional', primary: 'FF7E33', bg: '0A0908', text: 'FFFFFF' },
  { name: 'Minimalist', label_zh: '极简主义', label_en: 'Minimalist', primary: 'FFFFFF', bg: '0A0908', text: 'FFFFFF' },
];

const I18N = {
  'zh-CN': {
    home: '首页', outline: '大纲', preview: '预览', projects: '项目', settings: '设置', lab: '创意工坊',
    heroTitle1: '逻辑驱动，', heroTitle2: '构筑专业深度。',
    heroSubtitle: '内置 R1 模拟推理，在断网环境下亦能提供核心逻辑支撑。',
    inputPlaceholder: '输入您的 PPT 主题，例如：生成式 AI 的范式转移...',
    btnGenerate: '启动推理重构', outlineTitle: '大纲重构', btnVisualPreview: '视觉预览',
    previewTitle: '幻灯片预览', btnExportPPTX: '导出 WPS PPTX',
    projectLibrary: '项目库', sysSettings: '系统设置',
    engineSelect: 'AI 推理引擎', slideCountLabel: '生成页数',
    pageUnit: '页', logicThought: '思维链推理',
    toastRendering: '排版渲染中...', toastExportSuccess: '导出成功',
    labTitle: 'AI 创意中心', labSubtitle: '使用 Veo 动画与 Nano Banana Pro 增强您的视觉表达',
    genProImage: '生成高清素材 (1K-4K)', genVeoVideo: 'Veo 智能补帧动画',
    promptLabel: '创意提示词', sizeLabel: '图像规格', ratioLabel: '视频比例',
    uploadPhoto: '上传原始照片', startGen: '立即生成', genLoading: '魔法酝酿中...',
    noPhoto: '请先上传参考图', videoSuccess: '视频生成成功！',
    contentDetail: '核心内容要点', btnAudit: '逻辑审计', logicThoughtLabel: '逻辑推演',
    noProjects: '暂无项目', recentProjects: '最近项目库',
    backBtn: '返回',
    ollamaConfig: 'Ollama 本地配置', ollamaEndpoint: 'API 地址', ollamaModel: '模型名称',
    featureToggles: '高级功能开关', webSearch: '联网搜索增强', autoSave: '自动保存项目',
    highPrecision: '高精度推理模式', themeSelect: '视觉风格', meshTheme: '流光网格',
    darkTheme: '深邃纯黑', grayTheme: '极客冷灰',
    visualKeywords: '视觉生成关键词'
  },
  'en-US': {
    home: 'Home', outline: 'Outline', preview: 'Visual', projects: 'Projects', settings: 'Settings', lab: 'Creative Lab',
    heroTitle1: 'Logic Driven,', heroTitle2: 'Professional Depth.',
    heroSubtitle: 'Built-in R1 reasoning ensures stability anywhere.',
    inputPlaceholder: 'Enter your PPT topic here...',
    btnGenerate: 'Start AI Reasoning', outlineTitle: 'Outline Logic', btnVisualPreview: 'Visual Preview',
    previewTitle: 'Slide Preview', btnExportPPTX: 'Export PPTX',
    projectLibrary: 'Library', sysSettings: 'Settings',
    engineSelect: 'AI Engine', slideCountLabel: 'Slides',
    pageUnit: 'Slides', logicThought: 'Thought Chain',
    toastRendering: 'Rendering...', toastExportSuccess: 'Exported',
    labTitle: 'AI Creative Hub', labSubtitle: 'Enhance visuals with Veo & Nano Banana Pro',
    genProImage: 'High-Res Gen (1K-4K)', genVeoVideo: 'Veo Image Animation',
    promptLabel: 'Creative Prompt', sizeLabel: 'Image Size', ratioLabel: 'Aspect Ratio',
    uploadPhoto: 'Upload Photo', startGen: 'Generate', genLoading: 'Brewing magic...',
    noPhoto: 'Please upload a photo first', videoSuccess: 'Video generated!',
    contentDetail: 'Key Details', btnAudit: 'Logic Audit', logicThoughtLabel: 'Logic Flow',
    noProjects: 'No Projects', recentProjects: 'Recent Library',
    backBtn: 'Back',
    ollamaConfig: 'Ollama Local Config', ollamaEndpoint: 'Endpoint URL', ollamaModel: 'Model ID',
    featureToggles: 'Feature Toggles', webSearch: 'Web Search Grounding', autoSave: 'Auto-Save Projects',
    highPrecision: 'High-Precision Mode', themeSelect: 'App Theme', meshTheme: 'Mesh Glow',
    darkTheme: 'Deep Black', grayTheme: 'Geek Gray',
    visualKeywords: 'Visual Gen Keywords'
  }
};

const App: React.FC = () => {
  const [screen, setScreen] = useState<AppScreen>(AppScreen.HOME);
  const [config, setConfig] = useState<GenerationConfig>({ prompt: '', outlines: [], selectedTheme: 'Professional', slideCount: 7 });
  const [loading, setLoading] = useState(false);
  const [statusText, setStatusText] = useState('');
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'info' | 'error' } | null>(null);
  const [previewIdx, setPreviewIdx] = useState(0);
  const [isExporting, setIsExporting] = useState(false);

  // Lab State
  const [labTab, setLabTab] = useState<'image' | 'video'>('image');
  const [labPrompt, setLabPrompt] = useState('');
  const [labSize, setLabSize] = useState<ImageSize>('1K');
  const [labRatio, setLabRatio] = useState<VideoAspectRatio>('16:9');
  const [labFile, setLabFile] = useState<string | null>(null);
  const [labResult, setLabResult] = useState<string | null>(null);

  const [prefs, setPrefs] = useState<UserPreferences>({
    defaultTheme: 'Professional', autoSave: true, highPrecisionMode: false,
    webSearchEnabled: true, language: 'zh-CN', aiProvider: 'builtin',
    ollamaEndpoint: 'http://localhost:11434', ollamaModel: 'deepseek-r1:1.5b', appTheme: 'mesh'
  });

  const t = I18N[prefs.language];
  const [savedProjects, setSavedProjects] = useState<SavedProject[]>([]);

  // Load persistence
  useEffect(() => {
    const p = localStorage.getItem('synthetix_ai_projects'); if (p) setSavedProjects(JSON.parse(p));
    const pr = localStorage.getItem('synthetix_ai_prefs'); if (pr) setPrefs(JSON.parse(pr));
  }, []);

  // Save persistence on change
  useEffect(() => {
    localStorage.setItem('synthetix_ai_prefs', JSON.stringify(prefs));
  }, [prefs]);

  const showToast = (message: string, type: 'success' | 'info' | 'error' = 'info') => {
    setToast({ message, type }); setTimeout(() => setToast(null), 4000);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setLabFile(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const handleGenerate = async () => {
    if (!config.prompt.trim()) return;
    setLoading(true);
    setStatusText(t.toastRendering);
    try {
      const outlines = await generateSlideOutline(config.prompt, config.slideCount, (msg) => {
        setStatusText(msg);
      });
      setConfig(prev => ({ ...prev, outlines }));
      setPreviewIdx(0);
      setScreen(AppScreen.OUTLINE);
      
      if (prefs.autoSave) {
        const newProject: SavedProject = {
          id: Date.now().toString(),
          timestamp: Date.now(),
          config: { ...config, outlines }
        };
        const updated = [newProject, ...savedProjects].slice(0, 20);
        setSavedProjects(updated);
        localStorage.setItem('synthetix_ai_projects', JSON.stringify(updated));
      }
    } catch (e: any) {
      showToast(e.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleExportPPTX = async () => {
    if (config.outlines.length === 0) return;
    setIsExporting(true); showToast(t.toastRendering, "info");
    try {
      const theme = THEMES.find(th => th.name === config.selectedTheme) || THEMES[0];
      const pres = new pptxgen();
      pres.layout = 'LAYOUT_16x9';

      const cover = pres.addSlide();
      cover.background = { color: theme.bg };
      cover.addText(config.prompt, { 
        x: '10%', y: '40%', w: '80%', h: 2, 
        fontSize: 48, color: theme.primary, bold: true, align: 'center'
      });

      config.outlines.forEach((o) => {
        const slide = pres.addSlide();
        slide.background = { color: theme.bg };
        slide.addText(o.title, { x: 0.5, y: 0.4, w: '90%', fontSize: 36, color: theme.primary, bold: true });
        const bulletPoints = o.points.map(p => ({ 
          text: p, options: { bullet: { type: 'number' as const }, color: theme.text, fontSize: 18, margin: [10, 0, 10, 0] as [number, number, number, number] } 
        }));
        slide.addText(bulletPoints, { x: 0.5, y: 1.4, w: o.slideImage ? '60%' : '90%', h: 4, valign: 'top' });
        if (o.slideImage) slide.addImage({ data: o.slideImage, x: 6.5, y: 1.4, w: 3.2, h: 2.2 });
      });

      await pres.writeFile({ fileName: `Synthetix_${config.prompt.slice(0, 10)}.pptx` });
      showToast(t.toastExportSuccess, "success");
    } catch { showToast("Export Failed", "error"); }
    finally { setIsExporting(false); }
  };

  const handleLabGenerate = async () => {
    setLoading(true);
    setStatusText(t.genLoading);
    try {
      if (labTab === 'image') {
        const url = await generateProImage(labPrompt, labSize);
        setLabResult(url);
        showToast("图像生成完成", "success");
      } else {
        if (!labFile) { showToast(t.noPhoto, "error"); return; }
        const url = await generateVeoVideo(labPrompt, labFile, labRatio, setStatusText);
        setLabResult(url);
        showToast(t.videoSuccess, "success");
      }
    } catch (e: any) {
      showToast(e.message, 'error');
    } finally { setLoading(false); }
  };

  const deleteProject = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = savedProjects.filter(p => p.id !== id);
    setSavedProjects(updated);
    localStorage.setItem('synthetix_ai_projects', JSON.stringify(updated));
    showToast("项目已删除", "success");
  };

  const renderHome = () => (
    <div className="p-6 space-y-10 animate-in fade-in slide-in-from-bottom-6 duration-700">
      <header className="flex justify-between items-center pt-4">
        <button onClick={() => setScreen(AppScreen.PROJECTS)} className="size-11 rounded-2xl glass flex items-center justify-center border-white/5 shadow-xl transition-transform active:scale-95 group">
          <span className="material-symbols-outlined text-primary group-hover:scale-110 transition-transform">history</span>
        </button>
        <div className="flex flex-col items-center">
          <h2 className="text-xl font-black text-white tracking-[0.2em] slide-title-gradient">SYNTHETIX</h2>
          <span className="text-[9px] font-black uppercase text-primary tracking-widest">{prefs.aiProvider} ENGINE ACTIVE</span>
        </div>
        <button onClick={() => setScreen(AppScreen.SETTINGS)} className="size-11 rounded-2xl glass flex items-center justify-center text-white border-white/5 transition-transform active:scale-95 group">
          <span className="material-symbols-outlined group-hover:rotate-45 transition-transform">settings</span>
        </button>
      </header>

      <section className="space-y-8">
        <div className="text-center space-y-2">
          <h1 className="text-4xl font-black text-white leading-tight">{t.heroTitle1}<br/><span className="text-primary">{t.heroTitle2}</span></h1>
          <p className="text-gray-500 text-xs font-medium">{t.heroSubtitle}</p>
        </div>
        <GlassCard glow className="space-y-6 !p-8">
          <textarea
            value={config.prompt} onChange={(e) => setConfig(prev => ({ ...prev, prompt: e.target.value }))}
            className="w-full bg-white/[0.02] border-2 border-white/5 rounded-[1.5rem] p-5 text-white h-44 resize-none focus:border-primary/40 outline-none text-base placeholder:text-gray-700 transition-all"
            placeholder={t.inputPlaceholder}
          />
          <div className="space-y-4">
             <div className="flex justify-between items-center px-1">
               <label className="text-[10px] font-black text-primary/70 uppercase tracking-widest">{t.slideCountLabel}</label>
               <span className="text-xs font-black text-white bg-white/5 px-2 py-1 rounded-md">{config.slideCount} {t.pageUnit}</span>
             </div>
             <input type="range" min="3" max="15" value={config.slideCount} onChange={(e) => setConfig(p => ({ ...p, slideCount: parseInt(e.target.value) }))} className="w-full h-1.5 bg-white/5 rounded-full appearance-none accent-primary" />
          </div>
          <button onClick={handleGenerate} disabled={loading || !config.prompt.trim()} className="w-full bg-primary h-16 rounded-2xl text-white font-black text-lg flex items-center justify-center gap-3 transition-all hover:brightness-110 active:scale-95 shadow-xl shadow-primary/20">
            {loading ? <span className="animate-spin material-symbols-outlined">sync</span> : t.btnGenerate}
          </button>
        </GlassCard>
      </section>

      {savedProjects.length > 0 && (
        <section className="space-y-4">
          <h3 className="font-black text-xs text-gray-500 uppercase tracking-widest px-1">{t.recentProjects}</h3>
          <div className="flex gap-4 overflow-x-auto no-scrollbar py-2">
            {savedProjects.slice(0, 5).map((p) => (
              <GlassCard key={p.id} onClick={() => { setConfig(p.config); setScreen(AppScreen.OUTLINE); setPreviewIdx(0); }} className="flex-none w-40 h-48 border-white/5 bg-white/[0.02] p-3 cursor-pointer hover:border-primary/30 transition-all group relative overflow-hidden">
                <div className="w-full aspect-video rounded-lg bg-[#121110] overflow-hidden flex items-center justify-center border border-white/5">
                   {p.config.outlines[0]?.slideImage ? <img src={p.config.outlines[0].slideImage} className="w-full h-full object-cover" /> : <span className="material-symbols-outlined text-gray-800">article</span>}
                </div>
                <p className="text-white font-bold text-xs line-clamp-2 mt-2 leading-snug tracking-tight group-hover:text-primary transition-colors">{p.config.prompt}</p>
              </GlassCard>
            ))}
          </div>
        </section>
      )}
    </div>
  );

  const renderOutline = () => (
    <div className="p-0 min-h-screen animate-in slide-in-from-right-8 duration-500 pb-40">
      <header className="px-6 py-12 sticky top-0 bg-background-dark/80 backdrop-blur-3xl z-[60] flex items-center justify-between border-b border-white/5">
        <button onClick={() => setScreen(AppScreen.HOME)} className="size-11 rounded-xl glass flex items-center justify-center text-white transition-transform active:scale-90"><span className="material-symbols-outlined">arrow_back</span></button>
        <h1 className="font-black text-2xl text-white tracking-tight">{t.outlineTitle}</h1>
        <button onClick={() => setScreen(AppScreen.PREVIEW)} className="bg-primary px-5 py-2 rounded-xl text-xs font-black text-white shadow-lg shadow-primary/20 transition-all active:scale-95">{t.btnVisualPreview}</button>
      </header>
      <div className="px-6 py-10 space-y-12">
        {config.outlines.map((slide, idx) => (
          <GlassCard key={idx} className="relative !p-8 border-white/5 hover:border-primary/20 transition-colors">
            <div className="absolute -left-3 -top-3 size-12 rounded-xl bg-primary text-white flex items-center justify-center text-xl font-black italic shadow-xl border-4 border-background-dark">
              {idx + 1}
            </div>
            <div className="flex gap-6 mb-8 flex-col sm:flex-row items-start">
               <div className="flex-1 space-y-4 w-full">
                  <input 
                    className="w-full bg-transparent border-none p-0 text-white font-black text-2xl focus:ring-0" 
                    value={slide.title} 
                    onChange={(e) => {
                      const newOutlines = [...config.outlines];
                      newOutlines[idx].title = e.target.value;
                      setConfig(prev => ({ ...prev, outlines: newOutlines }));
                    }}
                  />
                  {slide.thought && (
                    <div className="p-4 bg-white/[0.03] rounded-2xl border-l-4 border-primary/40 italic">
                      <p className="text-[11px] text-gray-400 font-mono leading-relaxed">{slide.thought}</p>
                    </div>
                  )}
               </div>
               {slide.slideImage && <img src={slide.slideImage} className="size-24 rounded-2xl object-cover border border-white/10" />}
            </div>
            
            {/* Main Points */}
            <div className="space-y-4 border-l-2 border-white/5 pl-6 mb-8">
              <h4 className="text-[10px] font-black text-gray-600 uppercase tracking-widest">{t.contentDetail}</h4>
              <ul className="space-y-3">
                {slide.points.map((p, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="text-primary mt-1">•</span>
                    <textarea 
                      className="flex-1 bg-transparent border-none p-0 text-sm text-gray-300 font-medium leading-relaxed focus:ring-0 resize-none overflow-hidden" 
                      value={p} 
                      rows={1}
                      onChange={(e) => {
                        const newOutlines = [...config.outlines];
                        newOutlines[idx].points[i] = e.target.value;
                        setConfig(prev => ({ ...prev, outlines: newOutlines }));
                      }}
                    />
                  </li>
                ))}
              </ul>
            </div>

            {/* Visual Keywords Section - NEW */}
            <div className="space-y-4 border-l-2 border-primary/20 pl-6 mb-4">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-primary text-sm">auto_awesome</span>
                <h4 className="text-[10px] font-black text-primary/80 uppercase tracking-widest">{t.visualKeywords}</h4>
              </div>
              <div className="flex flex-wrap gap-2">
                {slide.keywords?.map((k, kIdx) => (
                  <div key={kIdx} className="group relative flex items-center bg-white/[0.03] hover:bg-white/5 border border-white/5 rounded-full px-4 py-2 transition-all">
                    <input 
                      className="bg-transparent border-none p-0 text-[10px] font-black uppercase text-gray-400 focus:text-white focus:ring-0 w-auto min-w-[50px]" 
                      value={k} 
                      onChange={(e) => {
                        const newOutlines = [...config.outlines];
                        newOutlines[idx].keywords![kIdx] = e.target.value;
                        setConfig(prev => ({ ...prev, outlines: newOutlines }));
                      }}
                    />
                    <button 
                      onClick={() => {
                        setLabPrompt(k);
                        setScreen(AppScreen.LAB);
                        setLabTab('image');
                      }}
                      className="ml-2 text-primary opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <span className="material-symbols-outlined text-xs">open_in_new</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-between items-center pt-6 mt-6 border-t border-white/5">
              <button onClick={() => auditSlideLogic(slide).then(res => showToast(res, 'info'))} className="flex items-center gap-2 px-4 py-2 bg-emerald-500/10 text-emerald-400 rounded-lg text-[10px] font-black border border-emerald-500/20 active:scale-95 transition-all">
                <span className="material-symbols-outlined text-sm font-black">verified</span> {t.btnAudit}
              </button>
              <div className="flex gap-2">
                <span className="px-2 py-1 bg-white/5 rounded text-[8px] text-gray-700 font-black uppercase tracking-widest">Logic Ready</span>
              </div>
            </div>
          </GlassCard>
        ))}
      </div>
    </div>
  );

  const renderPreview = () => {
    const currentSlide = config.outlines[previewIdx];
    return (
      <div className="fixed inset-0 bg-[#050505] z-[1000] flex animate-in fade-in duration-500 overflow-hidden">
        <aside className="w-24 md:w-56 bg-[#0a0a0a]/80 backdrop-blur-3xl border-r border-white/5 flex flex-col pt-8 pb-32 overflow-y-auto thin-scrollbar no-scrollbar">
          <div className="px-6 mb-8">
            <h4 className="text-[10px] font-black text-primary uppercase tracking-[0.2em]">{t.previewTitle}</h4>
          </div>
          <div className="flex flex-col gap-6 px-6">
            {config.outlines.map((o, i) => (
              <button key={i} onClick={() => setPreviewIdx(i)} className={`group relative aspect-video rounded-xl border-2 transition-all ${previewIdx === i ? 'border-primary ring-4 ring-primary/20 scale-105' : 'border-white/5 opacity-40 hover:opacity-80'}`}>
                <div className="absolute inset-0 bg-[#121110] p-3 text-[4px] pointer-events-none flex flex-col justify-between">
                  <div className="space-y-1"><div className="w-full h-1 bg-primary/40 rounded-full"></div><div className="w-3/4 h-0.5 bg-white/10 rounded-full"></div></div>
                  <span className="text-[10px] font-black text-white/20">{i+1}</span>
                </div>
              </button>
            ))}
          </div>
        </aside>

        <main className={`flex-1 flex flex-col relative theme-${prefs.appTheme}`}>
          <header className="h-20 flex items-center justify-between px-10 border-b border-white/5 backdrop-blur-2xl bg-black/20 z-10">
            <button onClick={() => setScreen(AppScreen.OUTLINE)} className="text-gray-400 hover:text-white flex items-center gap-3 transition-all group">
              <span className="material-symbols-outlined group-hover:-translate-x-1 transition-transform">arrow_back</span>
              <span className="text-xs font-black uppercase tracking-widest">{t.outline}</span>
            </button>
            <div className="text-center">
               <h3 className="text-white font-black text-sm tracking-widest uppercase">{t.previewTitle}</h3>
               <p className="text-[9px] text-gray-500 font-bold">SLIDE {previewIdx + 1} / {config.outlines.length}</p>
            </div>
            <div className="flex gap-4">
               <button onClick={handleExportPPTX} disabled={isExporting} className="bg-primary hover:brightness-110 active:scale-95 px-6 py-2.5 rounded-xl text-xs font-black text-white flex items-center gap-2 transition-all shadow-xl">
                 {isExporting ? <span className="animate-spin material-symbols-outlined text-sm">refresh</span> : <><span className="material-symbols-outlined text-sm">publish</span>{t.btnExportPPTX}</>}
               </button>
            </div>
          </header>

          <div className="flex-1 flex items-center justify-center p-8 md:p-16">
            <div className="w-full max-w-[1100px] aspect-video bg-[#1a1817]/60 backdrop-blur-3xl rounded-[3rem] shadow-[0_50px_150px_rgba(0,0,0,0.9)] border border-white/10 relative overflow-hidden flex flex-col p-16 md:p-24 animate-in zoom-in-95 duration-500">
               <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-transparent via-primary/60 to-transparent opacity-30"></div>
               <div className="relative z-10 flex flex-col h-full">
                  <h2 className="text-primary font-black text-4xl md:text-6xl mb-12 slide-title-gradient leading-tight tracking-tight">{currentSlide?.title}</h2>
                  <div className="flex-1 flex gap-16 overflow-hidden">
                    <div className="flex-1 space-y-12 overflow-y-auto no-scrollbar pr-6 pt-4">
                      {currentSlide?.points.map((p, i) => (
                        <div key={i} className="flex gap-8 group/item items-start">
                          <div className="size-3 md:size-4 rounded-full bg-primary/40 ring-4 ring-primary/10 mt-3 group-hover/item:bg-primary transition-all"></div>
                          <p className="text-white text-xl md:text-3xl font-medium leading-relaxed opacity-80 group-hover/item:opacity-100 transition-opacity tracking-tight slide-content-text">{p}</p>
                        </div>
                      ))}
                    </div>
                    {currentSlide?.slideImage && (
                      <div className="hidden lg:block w-5/12 aspect-[4/3] rounded-[2.5rem] overflow-hidden shadow-2xl border border-white/15 shrink-0 transform hover:scale-105 transition-transform duration-700">
                         <img src={currentSlide.slideImage} className="w-full h-full object-cover" />
                      </div>
                    )}
                  </div>
               </div>
            </div>
          </div>
          
          <div className="absolute bottom-12 left-1/2 -translate-x-1/2 flex gap-4 px-6 py-3 glass rounded-2xl border-white/10 shadow-2xl z-20">
             <button disabled={previewIdx === 0} onClick={() => setPreviewIdx(p => p - 1)} className="p-2 text-white hover:text-primary transition-all active:scale-90"><span className="material-symbols-outlined">chevron_left</span></button>
             <div className="flex items-center gap-1.5 px-4">{config.outlines.map((_, i) => (<div key={i} className={`size-2 rounded-full transition-all ${previewIdx === i ? 'bg-primary w-6' : 'bg-white/10'}`}></div>))}</div>
             <button disabled={previewIdx === config.outlines.length - 1} onClick={() => setPreviewIdx(p => p + 1)} className="p-2 text-white hover:text-primary transition-all active:scale-90"><span className="material-symbols-outlined">chevron_right</span></button>
          </div>
        </main>
      </div>
    );
  };

  const renderLab = () => (
    <div className="p-6 space-y-8 animate-in fade-in slide-in-from-right-8 duration-500 pb-40">
      <header className="pt-4 flex items-center justify-between">
         <div><h1 className="text-3xl font-black text-white tracking-tight">{t.labTitle}</h1><p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest mt-1">{t.labSubtitle}</p></div>
         <div className="flex gap-2 bg-white/5 p-1 rounded-xl">
            <button onClick={() => setLabTab('image')} className={`px-5 py-2.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${labTab === 'image' ? 'bg-primary text-white' : 'text-gray-500'}`}>Image</button>
            <button onClick={() => setLabTab('video')} className={`px-5 py-2.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${labTab === 'video' ? 'bg-primary text-white' : 'text-gray-500'}`}>Video</button>
         </div>
      </header>
      <GlassCard glow className="space-y-8 !p-10">
        {labTab === 'video' && (
          <div className="space-y-4">
             <label className="text-[10px] font-black text-primary/70 uppercase tracking-widest">{t.uploadPhoto}</label>
             <div className="relative h-48 w-full border-2 border-dashed border-white/10 rounded-[2rem] flex items-center justify-center overflow-hidden hover:border-primary/40 transition-all bg-black/40 group">
                {labFile ? <img src={labFile} className="w-full h-full object-contain" /> : <div className="flex flex-col items-center gap-3"><span className="material-symbols-outlined text-gray-700 text-5xl">add_photo_alternate</span><span className="text-[10px] text-gray-700 font-black uppercase">{t.uploadPhoto}</span></div>}
                <input type="file" accept="image/*" onChange={handleFileUpload} className="absolute inset-0 opacity-0 cursor-pointer" />
             </div>
          </div>
        )}
        <div className="space-y-4">
          <label className="text-[10px] font-black text-primary/70 uppercase tracking-widest">{t.promptLabel}</label>
          <textarea value={labPrompt} onChange={(e) => setLabPrompt(e.target.value)} className="w-full bg-white/5 border border-white/10 rounded-[1.5rem] p-5 text-white text-sm outline-none focus:border-primary/40 h-32 resize-none transition-all" placeholder="Describe the cinematic 3D render..." />
        </div>
        <div className="grid grid-cols-2 gap-6">
          <div className="space-y-3">
            <label className="text-[10px] font-black text-primary/70 uppercase tracking-widest">{labTab === 'image' ? t.sizeLabel : t.ratioLabel}</label>
            <select value={labTab === 'image' ? labSize : labRatio} onChange={(e) => labTab === 'image' ? setLabSize(e.target.value as ImageSize) : setLabRatio(e.target.value as VideoAspectRatio)} className="w-full bg-white/5 border border-white/10 rounded-xl p-4 text-white text-xs outline-none focus:border-primary/40 appearance-none cursor-pointer">
              {labTab === 'image' ? <><option value="1K">1K High Res</option><option value="2K">2K Ultra HD</option><option value="4K">4K Cinematic</option></> : <><option value="16:9">Landscape 16:9</option><option value="9:16">Portrait 9:16</option></>}
            </select>
          </div>
        </div>
        {loading && <div className="flex flex-col items-center gap-4 py-4"><div className="size-12 rounded-full border-4 border-primary/20 border-t-primary animate-spin"></div><p className="text-[10px] font-black text-primary uppercase animate-pulse">{statusText}</p></div>}
        <button onClick={handleLabGenerate} disabled={loading} className="w-full bg-primary h-16 rounded-[1.5rem] text-white font-black text-base flex items-center justify-center gap-3 active:scale-95 transition-all shadow-2xl hover:brightness-110">
          {!loading && <span className="material-symbols-outlined">auto_awesome</span>}
          {loading ? t.genLoading : t.startGen}
        </button>
      </GlassCard>
      {labResult && (
        <section className="space-y-6 animate-in zoom-in-95 duration-500">
          <h3 className="text-xs font-black text-white uppercase tracking-widest px-1">Result</h3>
          <div className="w-full aspect-video rounded-[2.5rem] overflow-hidden border border-white/10 shadow-2xl bg-black/60 relative group">
            {labTab === 'image' ? <img src={labResult} className="w-full h-full object-contain" /> : <video src={labResult} controls autoPlay loop className="w-full h-full object-contain" />}
            <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity">
              <button onClick={() => { const link = document.createElement('a'); link.href = labResult!; link.download = `synthetix_${Date.now()}`; link.click(); }} className="size-12 rounded-xl bg-primary text-white flex items-center justify-center shadow-xl active:scale-90 transition-all"><span className="material-symbols-outlined">download</span></button>
            </div>
          </div>
        </section>
      )}
    </div>
  );

  const renderProjects = () => (
    <div className="p-6 space-y-8 animate-in fade-in slide-in-from-right-8 duration-500 pb-40">
        <header className="flex items-center gap-5 pt-4">
            <button onClick={() => setScreen(AppScreen.HOME)} className="size-11 rounded-2xl glass flex items-center justify-center text-white transition-transform active:scale-90"><span className="material-symbols-outlined">arrow_back</span></button>
            <h1 className="text-3xl font-black text-white tracking-tight">{t.projectLibrary}</h1>
            <div className="flex-1"></div>
            {savedProjects.length > 0 && (
              <button onClick={() => { if(confirm("Clear all?")) { setSavedProjects([]); localStorage.removeItem('synthetix_ai_projects'); }}} className="text-[10px] font-black text-red-400 uppercase tracking-widest">Clear All</button>
            )}
        </header>
        <div className="grid grid-cols-1 gap-4">
            {savedProjects.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-24 text-gray-700 gap-5 opacity-40">
                <span className="material-symbols-outlined text-7xl">folder_off</span>
                <p className="font-bold text-[10px] uppercase tracking-widest">{t.noProjects}</p>
              </div>
            ) : savedProjects.map(p => (
                <GlassCard key={p.id} className="flex gap-6 p-6 items-center cursor-pointer group hover:border-primary/40 active:scale-[0.99] transition-all relative" onClick={() => { setConfig(p.config); setScreen(AppScreen.OUTLINE); setPreviewIdx(0); }}>
                    <div className="size-20 rounded-2xl bg-[#121110] overflow-hidden flex items-center justify-center border border-white/5 shadow-xl">
                        {p.config.outlines[0]?.slideImage ? <img src={p.config.outlines[0].slideImage} className="w-full h-full object-cover" /> : <span className="material-symbols-outlined text-gray-800 text-4xl">article</span>}
                    </div>
                    <div className="flex-1 space-y-2">
                        <h3 className="text-white font-black text-base line-clamp-1">{p.config.prompt}</h3>
                        <div className="flex items-center gap-3">
                          <span className="text-[10px] text-gray-500 font-black uppercase tracking-widest">{new Date(p.timestamp).toLocaleDateString()}</span>
                          <span className="size-1 rounded-full bg-white/10"></span>
                          <span className="text-[10px] text-primary font-black uppercase tracking-widest">{p.config.outlines.length} {t.pageUnit}</span>
                        </div>
                    </div>
                    <button onClick={(e) => deleteProject(p.id, e)} className="p-2 text-gray-700 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-all absolute top-2 right-2">
                      <span className="material-symbols-outlined text-sm">delete</span>
                    </button>
                    <span className="material-symbols-outlined text-gray-800 group-hover:text-primary transition-all">chevron_right</span>
                </GlassCard>
            ))}
        </div>
    </div>
  );

  const renderSettings = () => (
    <div className="p-6 space-y-10 animate-in fade-in slide-in-from-right-8 duration-500 pb-40">
      <header className="flex items-center gap-5 pt-4">
        <button onClick={() => setScreen(AppScreen.HOME)} className="size-11 rounded-2xl glass flex items-center justify-center text-white active:scale-90 transition-all"><span className="material-symbols-outlined">arrow_back</span></button>
        <h1 className="text-3xl font-black text-white tracking-tight">{t.sysSettings}</h1>
      </header>
      <section className="space-y-8">
        <GlassCard className="space-y-10 !p-8">
          {/* AI ENGINE SECTION */}
          <div className="space-y-6">
             <div className="flex items-center gap-3"><span className="material-symbols-outlined text-primary">psychology</span><h3 className="text-xs font-black text-white uppercase tracking-[0.2em]">{t.engineSelect}</h3></div>
             <div className="grid grid-cols-1 gap-4">
               {(['gemini', 'ollama', 'builtin'] as AIProvider[]).map(p => (
                 <button key={p} onClick={() => setPrefs(prev => ({ ...prev, aiProvider: p }))} className={`p-6 rounded-[1.5rem] flex flex-col items-start gap-1.5 transition-all border text-left ${prefs.aiProvider === p ? 'bg-primary border-primary text-white shadow-2xl' : 'bg-white/[0.02] border-white/5 text-gray-500'}`}>
                   <span className="text-sm font-black uppercase tracking-widest">{p === 'builtin' ? 'Nano Flash 2.5' : p.toUpperCase()}</span>
                   <p className={`text-[10px] font-bold opacity-70`}>{p === 'gemini' ? 'High-Performance Cloud reasoning' : p === 'ollama' ? 'Privacy-First Local Node' : 'Optimized Embedded Intelligence'}</p>
                 </button>
               ))}
             </div>
             {/* OLLAMA CONFIG - RESTORED */}
             {prefs.aiProvider === 'ollama' && (
               <div className="space-y-4 pt-4 border-t border-white/5 animate-in slide-in-from-top-4">
                  <h4 className="text-[10px] font-black text-primary uppercase tracking-widest">{t.ollamaConfig}</h4>
                  <div className="space-y-3">
                    <div className="space-y-1">
                      <label className="text-[9px] text-gray-500 font-bold uppercase">{t.ollamaEndpoint}</label>
                      <input value={prefs.ollamaEndpoint} onChange={(e) => setPrefs(p => ({...p, ollamaEndpoint: e.target.value}))} className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-xs text-white outline-none focus:border-primary/40" />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[9px] text-gray-500 font-bold uppercase">{t.ollamaModel}</label>
                      <input value={prefs.ollamaModel} onChange={(e) => setPrefs(p => ({...p, ollamaModel: e.target.value}))} className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-xs text-white outline-none focus:border-primary/40" />
                    </div>
                  </div>
               </div>
             )}
          </div>

          {/* FEATURES - RESTORED */}
          <div className="space-y-6 border-t border-white/5 pt-10">
             <div className="flex items-center gap-3"><span className="material-symbols-outlined text-primary">toggle_on</span><h3 className="text-xs font-black text-white uppercase tracking-[0.2em]">{t.featureToggles}</h3></div>
             <div className="space-y-4">
                <Toggle label={t.webSearch} active={prefs.webSearchEnabled} onClick={() => setPrefs(p => ({...p, webSearchEnabled: !p.webSearchEnabled}))} />
                <Toggle label={t.autoSave} active={prefs.autoSave} onClick={() => setPrefs(p => ({...p, autoSave: !p.autoSave}))} />
                <Toggle label={t.highPrecision} active={prefs.highPrecisionMode} onClick={() => setPrefs(p => ({...p, highPrecisionMode: !p.highPrecisionMode}))} />
             </div>
          </div>

          {/* THEME SELECTION - RESTORED */}
          <div className="space-y-6 border-t border-white/5 pt-10">
             <div className="flex items-center gap-3"><span className="material-symbols-outlined text-primary">palette</span><h3 className="text-xs font-black text-white uppercase tracking-[0.2em]">{t.themeSelect}</h3></div>
             <div className="grid grid-cols-3 gap-3">
                {[
                  {id: 'mesh', label: t.meshTheme},
                  {id: 'dark', label: t.darkTheme},
                  {id: 'gray', label: t.grayTheme}
                ].map(theme => (
                  <button key={theme.id} onClick={() => {
                    setPrefs(p => ({...p, appTheme: theme.id as any}));
                    document.body.className = `theme-${theme.id} min-h-screen selection:bg-primary/40`;
                  }} className={`py-4 rounded-xl border flex flex-col items-center gap-2 transition-all ${prefs.appTheme === theme.id ? 'bg-primary/20 border-primary text-primary' : 'bg-white/[0.02] border-white/5 text-gray-600'}`}>
                    <span className={`size-4 rounded-full ${theme.id === 'mesh' ? 'bg-primary' : theme.id === 'dark' ? 'bg-black' : 'bg-gray-500'}`}></span>
                    <span className="text-[9px] font-black uppercase">{theme.label}</span>
                  </button>
                ))}
             </div>
          </div>
          
          <div className="space-y-6 border-t border-white/5 pt-10">
             <div className="flex items-center gap-3"><span className="material-symbols-outlined text-primary">language</span><h3 className="text-xs font-black text-white uppercase tracking-[0.2em]">语言选择 / Language</h3></div>
             <div className="flex gap-3">
                <button onClick={() => setPrefs(p => ({...p, language: 'zh-CN'}))} className={`flex-1 py-4 rounded-xl border text-[10px] font-black uppercase tracking-widest transition-all ${prefs.language === 'zh-CN' ? 'bg-white/10 border-white/20 text-white' : 'bg-white/[0.02] border-white/5 text-gray-600'}`}>中文简体</button>
                <button onClick={() => setPrefs(p => ({...p, language: 'en-US'}))} className={`flex-1 py-4 rounded-xl border text-[10px] font-black uppercase tracking-widest transition-all ${prefs.language === 'en-US' ? 'bg-white/10 border-white/20 text-white' : 'bg-white/[0.02] border-white/5 text-gray-600'}`}>English</button>
             </div>
          </div>
        </GlassCard>
      </section>
    </div>
  );

  return (
    <div className="max-w-[600px] mx-auto min-h-screen relative pb-40">
      {toast && (
        <div className="fixed top-8 left-1/2 -translate-x-1/2 z-[2000] animate-in fade-in slide-in-from-top-10 duration-500">
          <div className={`px-8 py-5 rounded-[2rem] shadow-2xl border glass flex items-center gap-4 ${toast.type === 'error' ? 'border-red-500/40 text-red-400' : 'border-primary/40 text-primary'}`}>
            <span className="material-symbols-outlined text-2xl font-black">{toast.type === 'success' ? 'check_circle' : toast.type === 'error' ? 'error' : 'info'}</span>
            <span className="text-sm font-black tracking-tight">{toast.message}</span>
          </div>
        </div>
      )}
      <div className="relative z-10">
        {screen === AppScreen.HOME && renderHome()}
        {screen === AppScreen.OUTLINE && renderOutline()}
        {screen === AppScreen.PREVIEW && renderPreview()}
        {screen === AppScreen.LAB && renderLab()}
        {screen === AppScreen.PROJECTS && renderProjects()}
        {screen === AppScreen.SETTINGS && renderSettings()}
      </div>
      {screen !== AppScreen.PREVIEW && <Navbar currentScreen={screen} onNavigate={setScreen} labels={{ home: t.home, outline: t.outline, preview: t.preview, projects: t.projects, settings: t.settings, lab: t.lab }} />}
    </div>
  );
};

const Toggle: React.FC<{label: string, active: boolean, onClick: () => void}> = ({label, active, onClick}) => (
  <button onClick={onClick} className="w-full flex justify-between items-center group">
    <span className="text-[11px] font-bold text-gray-400 group-hover:text-white transition-colors">{label}</span>
    <div className={`w-10 h-5 rounded-full relative transition-colors ${active ? 'bg-primary' : 'bg-white/10'}`}>
      <div className={`absolute top-1 size-3 rounded-full bg-white transition-all ${active ? 'left-6' : 'left-1'}`}></div>
    </div>
  </button>
);

export default App;
