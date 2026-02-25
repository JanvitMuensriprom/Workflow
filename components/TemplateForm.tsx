import React, { useState, useEffect } from 'react';
import { WorkflowTemplate } from '../types';
import { Save, X, FileJson, Video, Tag as TagIcon, Star, MessageSquare, Cpu, RefreshCw } from 'lucide-react';
import { extractLoras } from '../src/utils/loraExtractor';

interface TemplateFormProps {
  initialData?: WorkflowTemplate | null;
  onSave: (template: Omit<WorkflowTemplate, 'id' | 'createdAt' | 'updatedAt'>) => void;
  onCancel: () => void;
  onDelete?: (id: string) => void;
}

const TemplateForm: React.FC<TemplateFormProps> = ({ initialData, onSave, onCancel, onDelete }) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [prompt, setPrompt] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');
  const [rating, setRating] = useState(0);
  const [jsonContent, setJsonContent] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [targetHighId, setTargetHighId] = useState('1149');
  const [targetLowId, setTargetLowId] = useState('1148');
  const [jsonError, setJsonError] = useState<string | null>(null);
  const [extractedPreview, setExtractedPreview] = useState<{high: string[], low: string[]} | null>(null);

  useEffect(() => {
    if (initialData) {
      setTitle(initialData.title);
      setDescription(initialData.description);
      setPrompt(initialData.prompt || '');
      setTags(initialData.tags || []);
      setTagInput((initialData.tags || []).join(', '));
      setRating(initialData.rating || 0);
      setJsonContent(initialData.jsonContent);
      setVideoUrl(initialData.videoUrl);
      setTargetHighId(initialData.targetHighId || '1149');
      setTargetLowId(initialData.targetLowId || '1148');
      setExtractedPreview(initialData.loras);
    } else {
      setTitle('');
      setDescription('');
      setPrompt('');
      setTags([]);
      setTagInput('');
      setRating(0);
      setJsonContent('');
      setVideoUrl('');
      setTargetHighId('1149');
      setTargetLowId('1148');
      setExtractedPreview(null);
    }
  }, [initialData]);

  const handleScan = () => {
    try {
        const loras = extractLoras(jsonContent, targetHighId, targetLowId);
        setExtractedPreview(loras);
    } catch (e) {
        console.error("Scan failed", e);
    }
  };

  const handleTagInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setTagInput(val);
    const newTags = val.split(',').map(t => t.trim()).filter(t => t !== '');
    setTags(newTags);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      JSON.parse(jsonContent);
    } catch (err) {
      setJsonError("Invalid JSON format. Please check your syntax.");
      return;
    }

    onSave({
      title,
      description,
      prompt,
      tags,
      rating,
      jsonContent,
      videoUrl,
      targetHighId,
      targetLowId
    });
  };

  const handleJsonChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setJsonContent(e.target.value);
    if (jsonError) setJsonError(null);
  };

  return (
    <div className="h-full flex flex-col bg-slate-950 animate-fade-in">
      <div className="flex items-center justify-between p-6 border-b border-slate-800">
        <div className="flex items-center gap-6">
            <h2 className="text-2xl font-bold text-white">
                {initialData && initialData.id !== 'draft' ? 'Edit Template' : 'Create New Template'}
            </h2>
            <div className="flex items-center gap-1 bg-slate-900 px-3 py-1.5 rounded-full border border-slate-800">
                <span className="text-xs text-slate-500 font-medium mr-2 uppercase tracking-wider">Rating:</span>
                {[1, 2, 3, 4, 5].map((star) => (
                    <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star === rating ? 0 : star)}
                        className={`transition-all hover:scale-110 ${star <= rating ? 'text-yellow-500' : 'text-slate-700'}`}
                    >
                        <Star size={18} fill={star <= rating ? "currentColor" : "none"} />
                    </button>
                ))}
            </div>
        </div>
        <div className="flex items-center gap-3">
          {initialData && initialData.id !== 'draft' && onDelete && (
            <button
              type="button"
              onClick={() => onDelete(initialData.id)}
              className="px-4 py-2 text-sm text-red-400 hover:text-red-300 hover:bg-red-950/30 rounded-md transition-colors border border-red-900/30 mr-4"
            >
              Delete Template
            </button>
          )}
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 text-sm text-slate-300 hover:text-white hover:bg-slate-800 rounded-md transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium rounded-md shadow-lg shadow-blue-900/20 transition-all"
          >
            <Save size={16} />
            Save Template
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-6">
        <div className="max-w-4xl mx-auto space-y-8">
          
          {/* Basic Info Section */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="block text-sm font-medium text-slate-400">Template Title</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Dark & Gritty Upscale"
                className="w-full bg-slate-900 border border-slate-700 rounded-md px-4 py-2.5 text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                required
              />
            </div>
            <div className="space-y-2">
              <label className="block text-sm font-medium text-slate-400 flex items-center gap-2">
                <Video size={14}/> Video URL / Local Path
              </label>
              <input
                type="text"
                value={videoUrl}
                onChange={(e) => setVideoUrl(e.target.value)}
                placeholder="https://example.com/video.mp4"
                className="w-full bg-slate-900 border border-slate-700 rounded-md px-4 py-2.5 text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all font-mono text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
                <label className="block text-sm font-medium text-slate-400 flex items-center gap-2">
                    <TagIcon size={14}/> Tags (comma separated)
                </label>
                <input
                    type="text"
                    value={tagInput}
                    onChange={handleTagInputChange}
                    placeholder="cinematic, slow-mo, dark"
                    className="w-full bg-slate-900 border border-slate-700 rounded-md px-4 py-2.5 text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                />
                <div className="flex flex-wrap gap-1.5 mt-2">
                    {tags.map(tag => (
                        <span key={tag} className="px-2 py-0.5 bg-slate-800 text-slate-400 rounded text-[10px] uppercase font-bold tracking-wider">
                            {tag}
                        </span>
                    ))}
                </div>
            </div>
            <div className="space-y-2">
                <label className="block text-sm font-medium text-slate-400">Description</label>
                <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Describe what this workflow achieves..."
                    rows={2}
                    className="w-full bg-slate-900 border border-slate-700 rounded-md px-4 py-2.5 text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all resize-none"
                />
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium text-slate-400 flex items-center gap-2">
                <MessageSquare size={14}/> Prompt Details
            </label>
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Paste the prompt used for this workflow..."
              rows={3}
              className="w-full bg-slate-900 border border-slate-700 rounded-md px-4 py-3 text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all resize-none font-mono text-sm"
            />
          </div>

          {/* JSON Editor Section */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
                <label className="block text-sm font-medium text-slate-400 flex items-center gap-2">
                    <Cpu size={14}/> Target High LoRA ID
                </label>
                <input
                    type="text"
                    value={targetHighId}
                    onChange={(e) => setTargetHighId(e.target.value)}
                    placeholder="e.g., 2493 or 1149"
                    className="w-full bg-slate-900 border border-slate-700 rounded-md px-4 py-2.5 text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all font-mono text-sm"
                />
            </div>
            <div className="space-y-2">
                <label className="block text-sm font-medium text-slate-400 flex items-center gap-2">
                    <Cpu size={14}/> Target Low LoRA ID
                </label>
                <input
                    type="text"
                    value={targetLowId}
                    onChange={(e) => setTargetLowId(e.target.value)}
                    placeholder="e.g., 2492 or 1148"
                    className="w-full bg-slate-900 border border-slate-700 rounded-md px-4 py-2.5 text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all font-mono text-sm"
                />
            </div>
          </div>

          {/* LoRA Extraction Preview */}
          <div className="bg-slate-900/50 border border-slate-800 rounded-lg p-4 space-y-4">
            <div className="flex items-center justify-between">
                <h4 className="text-sm font-medium text-slate-300 flex items-center gap-2">
                    <Cpu size={14} className="text-blue-400" />
                    Extracted LoRAs Preview
                </h4>
                <button 
                    type="button"
                    onClick={handleScan}
                    className="flex items-center gap-2 px-3 py-1.5 text-xs font-medium bg-blue-600 hover:bg-blue-500 text-white rounded-md transition-colors"
                >
                    <RefreshCw size={14} />
                    Scan Now
                </button>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                    <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2">
                        <div className="w-1.5 h-1.5 rounded-full bg-blue-500"></div>
                        High LoRAs
                    </div>
                    <div className="flex flex-wrap gap-2 min-h-[32px] p-2 bg-slate-950/50 rounded border border-slate-800/50">
                        {extractedPreview?.high && extractedPreview.high.length > 0 ? (
                            extractedPreview.high.map(l => (
                                <span key={l} className="px-2 py-0.5 bg-blue-950/30 text-blue-400 rounded text-[10px] border border-blue-900/30">{l}</span>
                            ))
                        ) : (
                            <span className="text-slate-600 text-[10px] italic">None detected</span>
                        )}
                    </div>
                </div>
                <div className="space-y-2">
                    <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2">
                        <div className="w-1.5 h-1.5 rounded-full bg-cyan-500"></div>
                        Low LoRAs
                    </div>
                    <div className="flex flex-wrap gap-2 min-h-[32px] p-2 bg-slate-950/50 rounded border border-slate-800/50">
                        {extractedPreview?.low && extractedPreview.low.length > 0 ? (
                            extractedPreview.low.map(l => (
                                <span key={l} className="px-2 py-0.5 bg-cyan-950/30 text-cyan-400 rounded text-[10px] border border-cyan-900/30">{l}</span>
                            ))
                        ) : (
                            <span className="text-slate-600 text-[10px] italic">None detected</span>
                        )}
                    </div>
                </div>
            </div>
          </div>

          <div className="space-y-2 flex flex-col h-[400px]">
             <label className="block text-sm font-medium text-slate-400 flex items-center justify-between">
                <span className="flex items-center gap-2"><FileJson size={14}/> Workflow JSON</span>
                {jsonError && <span className="text-red-400 text-xs flex items-center gap-1"><X size={12}/> {jsonError}</span>}
             </label>
             <div className={`flex-1 relative rounded-md border overflow-hidden transition-colors ${jsonError ? 'border-red-900/50 ring-1 ring-red-900/50' : 'border-slate-700 focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-transparent'}`}>
                <textarea
                    value={jsonContent}
                    onChange={handleJsonChange}
                    placeholder='Paste your JSON here or drag and drop a .json file...'
                    className="absolute inset-0 w-full h-full bg-slate-900 p-4 text-sm font-mono text-emerald-400 resize-none outline-none"
                    spellCheck={false}
                />
             </div>
          </div>

        </div>
      </div>
    </div>
  );
};

export default TemplateForm;