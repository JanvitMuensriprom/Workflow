import React, { useState, useEffect } from 'react';
import { WorkflowTemplate, ViewState, ToastNotification } from './types';
import { STORAGE_KEY, SAMPLE_TEMPLATE } from './constants';
import Gallery from './components/Gallery';
import TemplateDetail from './components/TemplateDetail';
import TemplateForm from './components/TemplateForm';
import { Upload } from 'lucide-react';
import { get, set } from './storage';
import { extractLoras } from './src/utils/loraExtractor';

const extractMetadataFromVideo = async (file: File): Promise<string | null> => {
  try {
    // Optimization: Only read the first 5MB and last 5MB of the file
    // Metadata is usually at the beginning or end of the file
    const CHUNK_SIZE = 5 * 1024 * 1024; // 5MB
    const fileSize = file.size;
    
    let text = '';
    const decoder = new TextDecoder();

    // Read start
    const startBuffer = await file.slice(0, Math.min(CHUNK_SIZE, fileSize)).arrayBuffer();
    text += decoder.decode(startBuffer);

    // Read end if file is larger than chunk
    if (fileSize > CHUNK_SIZE) {
        const endBuffer = await file.slice(Math.max(0, fileSize - CHUNK_SIZE)).arrayBuffer();
        text += decoder.decode(endBuffer);
    }
    
    // Look for ComfyUI workflow pattern
    // It usually starts with {"id": "..." or {"nodes": [...]
    let startIdx = text.indexOf('{"id":');
    if (startIdx === -1) startIdx = text.indexOf('{"nodes":');
    if (startIdx === -1) return null;
    
    // Find the end of the JSON block by counting braces
    let braceCount = 0;
    let endIdx = -1;
    let inString = false;
    let escaped = false;

    for (let i = startIdx; i < text.length; i++) {
        const char = text[i];
        if (char === '"' && !escaped) inString = !inString;
        if (!inString) {
            if (char === '{') braceCount++;
            else if (char === '}') {
                braceCount--;
                if (braceCount === 0) {
                    endIdx = i;
                    break;
                }
            }
        }
        escaped = char === '\\' && !escaped;
    }

    if (endIdx !== -1) {
        const jsonStr = text.substring(startIdx, endIdx + 1);
        try {
            const parsed = JSON.parse(jsonStr);
            if (parsed.nodes || parsed.id) return jsonStr;
        } catch (e) {
            return null;
        }
    }
    return null;
  } catch (e) {
    console.error("Metadata extraction failed:", e);
    return null;
  }
};

const App: React.FC = () => {
  const [templates, setTemplates] = useState<WorkflowTemplate[]>([]);
  const [viewState, setViewState] = useState<ViewState>('dashboard');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [notifications, setNotifications] = useState<ToastNotification[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);
  
  // Drag and Drop State
  const [isDragging, setIsDragging] = useState(false);
  const [draftTemplate, setDraftTemplate] = useState<WorkflowTemplate | null>(null);

  // Load data on mount from IndexedDB
  useEffect(() => {
    const loadTemplates = async () => {
      try {
        const stored = await get<WorkflowTemplate[]>(STORAGE_KEY);
        if (stored && Array.isArray(stored)) {
          // Recreate Blob URLs for stored blobs
          const hydratedTemplates = stored.map(t => ({
            ...t,
            videoUrl: t.videoBlob ? URL.createObjectURL(t.videoBlob) : t.videoUrl
          }));
          setTemplates(hydratedTemplates);
        } else {
          setTemplates([SAMPLE_TEMPLATE]);
        }
      } catch (err) {
        console.error("Failed to load templates from IDB:", err);
        setTemplates([SAMPLE_TEMPLATE]);
      }
    };
    loadTemplates();
  }, []);

  // Save data on change to IndexedDB
  useEffect(() => {
    const saveTemplates = async () => {
      if (templates.length > 0) {
        try {
          // IndexedDB can store Blobs directly, no need to stringify
          await set(STORAGE_KEY, templates);
        } catch (err) {
          console.error("Failed to save templates to IDB:", err);
          addNotification("Failed to save changes to storage", "error");
        }
      }
    };
    
    // Debounce slightly to prevent rapid writes
    const timeout = setTimeout(saveTemplates, 500);
    return () => clearTimeout(timeout);
  }, [templates]);

  const addNotification = (message: string, type: ToastNotification['type'] = 'info') => {
    const id = Date.now().toString();
    setNotifications(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setNotifications(prev => prev.filter(n => n.id !== id));
    }, 3000);
  };

  const handleCreate = () => {
    setDraftTemplate(null); // Clear any imported draft
    setSelectedId(null);
    setViewState('create');
  };

  const handleSelect = (id: string) => {
    setSelectedId(id);
    setViewState('detail');
  };

  const handleBackToGallery = () => {
    setSelectedId(null);
    setViewState('dashboard');
  };

  const handleAddTag = (id: string, tag: string) => {
    setTemplates(prev => prev.map(t => {
      if (t.id === id) {
        const newTags = [...(t.tags || [])];
        if (!newTags.includes(tag)) {
          newTags.push(tag);
        }
        return { ...t, tags: newTags, updatedAt: Date.now() };
      }
      return t;
    }));
  };

  const handleRemoveTag = (id: string, tagToRemove: string) => {
    setTemplates(prev => prev.map(t => {
      if (t.id === id) {
        return { 
          ...t, 
          tags: (t.tags || []).filter(tag => tag !== tagToRemove),
          updatedAt: Date.now() 
        };
      }
      return t;
    }));
  };

  const handleSave = (data: Omit<WorkflowTemplate, 'id' | 'createdAt' | 'updatedAt' | 'loras'>) => {
    const extractedLoras = extractLoras(data.jsonContent, data.targetHighId, data.targetLowId);

    if (viewState === 'edit' && selectedId) {
      // Update existing
      setTemplates(prev => prev.map(t => {
        if (t.id === selectedId) {
          // Logic to preserve videoBlob if URL hasn't changed
          let preservedBlob = t.videoBlob;
          
          // If the new videoUrl is different from the current one, checks if we should drop the blob
          // (User manually entered a URL, so we drop the local file blob)
          if (data.videoUrl !== t.videoUrl) {
            preservedBlob = undefined;
          }

          return {
            ...t,
            ...data,
            loras: extractedLoras,
            videoBlob: preservedBlob,
            updatedAt: Date.now()
          };
        }
        return t;
      }));
      addNotification("Template updated successfully", "success");
      setViewState('detail');
    } else {
      // Create new
      // Check if we have a draft blob to attach (from drag and drop)
      let blobToSave: Blob | undefined = undefined;
      if (draftTemplate && draftTemplate.videoUrl === data.videoUrl) {
        blobToSave = draftTemplate.videoBlob;
      }

      const newTemplate: WorkflowTemplate = {
        id: crypto.randomUUID(),
        createdAt: Date.now(),
        updatedAt: Date.now(),
        ...data,
        loras: extractedLoras,
        videoBlob: blobToSave
      };
      setTemplates(prev => [newTemplate, ...prev]);
      setSelectedId(newTemplate.id);
      addNotification("New template created", "success");
      setViewState('detail');
    }
    // Clear draft after save
    setDraftTemplate(null);
  };

  const handleDelete = (id?: string) => {
    const targetId = id || selectedId;
    if (!targetId) return;

    if (deletingId === targetId) {
      // Confirmed delete
      setTemplates(prev => prev.filter(t => t.id !== targetId));
      if (targetId === selectedId) {
        setSelectedId(null);
        setViewState('dashboard');
      }
      addNotification("Template deleted successfully", "success");
      setDeletingId(null);
    } else {
      // First click - ask for confirmation
      setDeletingId(targetId);
      addNotification("⚠️ Click DELETE again to confirm deletion", "error");
      // Reset confirmation after 4 seconds
      setTimeout(() => setDeletingId(null), 4000);
    }
  };

  const handleSetRating = (id: string, rating: number) => {
    setTemplates(prev => prev.map(t => 
      t.id === id ? { ...t, rating } : t
    ));
  };

  const handleExport = () => {
    const data = JSON.stringify(templates, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `workflow_templates_export_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    addNotification("Database exported successfully", "success");
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const imported = JSON.parse(text);
      if (Array.isArray(imported)) {
        // Basic validation and hydration
        const hydrated = imported.map(t => ({
          ...t,
          id: t.id || crypto.randomUUID(),
          createdAt: t.createdAt || Date.now(),
          updatedAt: t.updatedAt || Date.now(),
          tags: Array.isArray(t.tags) ? t.tags : [],
          rating: typeof t.rating === 'number' ? t.rating : (t.isStarred ? 5 : 0),
          loras: typeof t.loras === 'object' && t.loras !== null && 'high' in t.loras ? t.loras : extractLoras(t.jsonContent || ''),
          videoUrl: t.videoBlob ? URL.createObjectURL(t.videoBlob) : t.videoUrl
        }));
        setTemplates(prev => [...hydrated, ...prev]);
        addNotification(`Imported ${hydrated.length} templates`, "success");
      }
    } catch (err) {
      console.error("Import failed:", err);
      addNotification("Failed to import database. Invalid file format.", "error");
    }
    // Clear input
    e.target.value = '';
  };

  // --- Drag and Drop Handlers ---
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    // Only set false if leaving the main window context (not just entering a child)
    if (e.currentTarget.contains(e.relatedTarget as Node)) return;
    setIsDragging(false);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);

    const files = Array.from(e.dataTransfer.files) as File[];
    if (files.length === 0) return;

    let jsonContent = '';
    let videoUrl = '';
    let videoBlob: Blob | undefined = undefined;
    let title = '';

    // Process files
    for (const file of files) {
      // JSON
      if (file.type === 'application/json' || file.type === 'text/plain' || file.name.endsWith('.json')) {
        try {
          const text = await file.text();
          jsonContent = text;
          if (!title) title = file.name.replace('.json', '');
        } catch (err) {
          console.error("Error reading JSON", err);
          addNotification("Failed to read JSON file", "error");
        }
      }
      // Video
      else if (file.type.startsWith('video/') || file.name.match(/\.(mp4|webm|mov)$/i)) {
        videoBlob = file;
        videoUrl = URL.createObjectURL(file);
        if (!title) title = file.name.replace(/\.(mp4|webm|mov)$/i, '');
        
        // Try to extract metadata if we don't have jsonContent yet
        if (!jsonContent) {
          const extracted = await extractMetadataFromVideo(file);
          if (extracted) {
            jsonContent = extracted;
            addNotification("Extracted workflow from video metadata!", "success");
          }
        }
      }
    }

    if (jsonContent || videoUrl) {
      const newDraft: WorkflowTemplate = {
        id: 'draft', // Temporary
        title: title || 'Imported Template',
        description: 'Imported via Drag and Drop',
        prompt: '',
        tags: [],
        rating: 0,
        loras: extractLoras(jsonContent),
        jsonContent: jsonContent,
        videoUrl: videoUrl,
        videoBlob: videoBlob, // Store the blob for persistence
        createdAt: Date.now(),
        updatedAt: Date.now()
      };
      
      setDraftTemplate(newDraft);
      setSelectedId(null);
      setViewState('create');
      addNotification("Files imported! Please review and save.", "success");
    } else {
        addNotification("No valid JSON or Video files detected.", "error");
    }
  };

  const handleRescan = (id: string) => {
    setTemplates(prev => prev.map(t => {
      if (t.id === id) {
        const extractedLoras = extractLoras(t.jsonContent, t.targetHighId, t.targetLowId);
        return { ...t, loras: extractedLoras, updatedAt: Date.now() };
      }
      return t;
    }));
    addNotification("LoRAs rescanned", "success");
  };

  const handleSearchLora = (lora: string) => {
    setSearchTerm(lora);
    setSelectedId(null);
    setViewState('dashboard');
  };

  const selectedTemplate = templates.find(t => t.id === selectedId);

  // Determine initial data for form: specific template (edit) or draft (create via drop)
  const formInitialData = viewState === 'edit' ? selectedTemplate : (viewState === 'create' ? draftTemplate : null);

  return (
    <div 
        className="flex h-screen w-full bg-slate-950 text-slate-200 font-sans selection:bg-blue-500/30 relative"
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
    >
      {/* Main Content Area */}
      <main className="flex-1 flex flex-col h-full overflow-hidden relative z-10">
        
        {viewState === 'dashboard' && (
            <Gallery 
                templates={templates}
                searchTerm={searchTerm}
                onSearchChange={setSearchTerm}
                onSelect={handleSelect}
                onCreate={handleCreate}
                onDelete={handleDelete}
                onSetRating={handleSetRating}
                onAddTag={handleAddTag}
                onRemoveTag={handleRemoveTag}
                onExport={handleExport}
                onImport={handleImport}
            />
        )}

        {viewState === 'detail' && selectedTemplate && (
          <TemplateDetail 
            template={selectedTemplate} 
            onEdit={() => setViewState('edit')} 
            onDelete={handleDelete}
            onBack={handleBackToGallery}
            onSearchLora={handleSearchLora}
            onRescan={handleRescan}
          />
        )}

        {(viewState === 'create' || viewState === 'edit') && (
          <TemplateForm 
            initialData={formInitialData}
            onSave={handleSave}
            onDelete={handleDelete}
            onCancel={() => {
              if (selectedId && viewState === 'edit') setViewState('detail');
              else setViewState('dashboard');
            }}
          />
        )}

        {/* Toast Container */}
        <div className="absolute bottom-6 right-6 flex flex-col gap-2 pointer-events-none z-50">
          {notifications.map(n => (
            <div key={n.id} className={`
              pointer-events-auto px-4 py-3 rounded-lg shadow-xl border text-sm font-medium animate-fade-in-up backdrop-blur-sm
              ${n.type === 'success' ? 'bg-emerald-950/90 border-emerald-800 text-emerald-200' : 
                n.type === 'error' ? 'bg-red-950/90 border-red-800 text-red-200' : 
                'bg-slate-800/90 border-slate-700 text-white'}
            `}>
              {n.message}
            </div>
          ))}
        </div>
      </main>

      {/* Drag Overlay */}
      {isDragging && (
        <div className="absolute inset-0 z-50 bg-slate-950/80 backdrop-blur-sm border-4 border-blue-500/50 border-dashed m-4 rounded-2xl flex flex-col items-center justify-center animate-in fade-in duration-200 pointer-events-none">
           <div className="bg-slate-900 p-8 rounded-2xl shadow-2xl flex flex-col items-center border border-slate-800">
               <div className="p-4 bg-blue-500/10 rounded-full mb-4 animate-bounce">
                 <Upload size={48} className="text-blue-400" />
               </div>
               <h3 className="text-2xl font-bold text-white mb-2">Drop to Import</h3>
               <p className="text-slate-400 text-center">
                 Drag <strong>.json</strong> workflows and <strong>video</strong> previews here<br/>
                 to instantly create a new template.
               </p>
           </div>
        </div>
      )}
    </div>
  );
};

export default App;
