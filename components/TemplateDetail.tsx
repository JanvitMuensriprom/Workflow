import React, { useState } from 'react';
import { WorkflowTemplate } from '../types';
import { Edit, Trash2, Copy, Check, Play, ExternalLink, Download, ArrowLeft, Star, Tag as TagIcon, MessageSquare, GripVertical, Cpu, RefreshCw } from 'lucide-react';

interface TemplateDetailProps {
  template: WorkflowTemplate;
  onEdit: () => void;
  onDelete: () => void;
  onBack: () => void;
  onSearchLora: (lora: string) => void;
  onRescan: (id: string) => void;
}

const TemplateDetail: React.FC<TemplateDetailProps> = ({ template, onEdit, onDelete, onBack, onSearchLora, onRescan }) => {
  const [copied, setCopied] = useState(false);
  const [isRescanning, setIsRescanning] = useState(false);

  const handleRescanClick = () => {
    setIsRescanning(true);
    onRescan(template.id);
    setTimeout(() => setIsRescanning(false), 1000);
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(template.jsonContent);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const blob = new Blob([template.jsonContent], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${template.title.replace(/\s+/g, '_').toLowerCase()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleDragStart = (e: React.DragEvent) => {
    const blob = new Blob([template.jsonContent], { type: 'application/json' });
    const file = new File([blob], `${template.title.replace(/\s+/g, '_').toLowerCase()}.json`, { type: 'application/json' });
    
    e.dataTransfer.setData('DownloadURL', `application/json:${file.name}:${URL.createObjectURL(blob)}`);
    e.dataTransfer.setData('text/plain', template.jsonContent);
    
    try {
        e.dataTransfer.items.add(file);
    } catch (err) {
        console.warn("Could not add file to dataTransfer items", err);
    }
  };

  const StarRating = ({ rating }: { rating: number }) => (
    <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
            <Star 
                key={star} 
                size={20} 
                className={star <= rating ? 'text-yellow-500' : 'text-slate-700'} 
                fill={star <= rating ? "currentColor" : "none"} 
            />
        ))}
    </div>
  );

  return (
    <div className="flex flex-col h-full bg-slate-950 animate-fade-in">
      {/* Header */}
      <div className="flex items-start gap-4 p-6 border-b border-slate-800 bg-slate-900/50">
        <button 
          onClick={onBack}
          className="mt-1 p-2 hover:bg-slate-800 rounded-full text-slate-400 hover:text-white transition-colors group"
          title="Back to Gallery"
        >
           <ArrowLeft size={24} className="group-hover:-translate-x-1 transition-transform" />
        </button>
        
        <div className="flex-1">
            <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
                <div>
                    <div className="flex items-center gap-6 mb-2">
                        <h2 className="text-2xl font-bold text-white">{template.title}</h2>
                        {template.rating > 0 && <StarRating rating={template.rating} />}
                    </div>
                    <p className="text-slate-400 max-w-3xl leading-relaxed mb-4">{template.description}</p>
                    
                    <div className="flex flex-wrap gap-4">
                        {/* Tags only in header now */}
                        {template.tags && template.tags.length > 0 && (
                            <div className="flex flex-wrap gap-2">
                                {template.tags.map(tag => (
                                    <span key={tag} className="flex items-center gap-1.5 px-3 py-1 bg-slate-800 text-slate-300 rounded-full text-xs font-medium border border-slate-700">
                                        <TagIcon size={12} /> {tag}
                                    </span>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                    <div 
                        draggable
                        onDragStart={handleDragStart}
                        className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-blue-400 bg-blue-950/20 hover:bg-blue-900/30 rounded-md border border-blue-900/50 transition-all cursor-grab active:cursor-grabbing group"
                        title="Drag this button to your desktop or another app to export the JSON file"
                    >
                        <GripVertical size={16} className="text-blue-500/50 group-hover:text-blue-400" />
                        Drag to Export
                    </div>
                    <button
                        onClick={onEdit}
                        className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-slate-300 bg-slate-800 hover:bg-slate-700 rounded-md border border-slate-700 transition-colors"
                    >
                        <Edit size={16} />
                        Edit
                    </button>
                    <button
                        onClick={onDelete}
                        className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-red-400 bg-red-950/30 hover:bg-red-900/50 rounded-md border border-red-900/50 transition-colors"
                    >
                        <Trash2 size={16} />
                        Delete
                    </button>
                </div>
            </div>
        </div>
      </div>

      {/* Content Grid */}
      <div className="flex-1 overflow-hidden grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-slate-800">
        
        {/* Left: Video Preview & Prompt */}
        <div className="p-6 overflow-y-auto bg-slate-950 custom-scrollbar">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-lg font-semibold text-white flex items-center gap-2">
              <Play size={18} className="text-purple-400" />
              Result Preview
            </h3>
            {template.videoUrl && (
               <a 
                 href={template.videoUrl} 
                 target="_blank" 
                 rel="noopener noreferrer"
                 className="text-xs text-blue-400 hover:underline flex items-center gap-1"
               >
                 Open in new tab <ExternalLink size={12}/>
               </a>
            )}
          </div>
          
          <div className="aspect-video bg-black rounded-lg overflow-hidden border border-slate-800 shadow-2xl relative group mb-8">
            {template.videoUrl ? (
              <video 
                src={template.videoUrl} 
                controls 
                autoPlay
                loop
                className="w-full h-full object-contain"
                onError={(e) => {
                    const target = e.target as HTMLVideoElement;
                    target.style.display = 'none';
                    target.parentElement?.querySelector('.error-msg')?.classList.remove('hidden');
                }}
              />
            ) : (
              <div className="flex items-center justify-center h-full text-slate-600">
                No video URL provided
              </div>
            )}
            
            <div className="error-msg hidden absolute inset-0 flex flex-col items-center justify-center bg-slate-900/90 text-slate-400 p-4 text-center">
                <p className="mb-2">Could not load video.</p>
                <p className="text-xs text-slate-500">Format might not be supported or URL is invalid.</p>
            </div>
          </div>

          {/* Target IDs Display in Preview Section */}
          <div className="flex items-center gap-4 mb-8 bg-slate-900/30 rounded-lg p-3 border border-slate-800/50">
            <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Target High ID:</span>
                <span className="px-2 py-0.5 bg-blue-950/40 text-blue-400 rounded text-xs font-mono border border-blue-900/30">
                    {template.targetHighId || '1149'}
                </span>
            </div>
            <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Target Low ID:</span>
                <span className="px-2 py-0.5 bg-cyan-950/40 text-cyan-400 rounded text-xs font-mono border border-cyan-900/30">
                    {template.targetLowId || '1148'}
                </span>
            </div>
          </div>

          {template.prompt && (
            <div className="mb-8">
                <h3 className="text-lg font-semibold text-white flex items-center gap-2 mb-4">
                    <MessageSquare size={18} className="text-emerald-400" />
                    Prompt Details
                </h3>
                <div className="bg-slate-900/50 rounded-xl p-5 border border-slate-800 relative group">
                    <p className="text-slate-300 text-sm font-mono leading-relaxed whitespace-pre-wrap">
                        {template.prompt}
                    </p>
                    <button 
                        onClick={() => {
                            navigator.clipboard.writeText(template.prompt || '');
                            // Notification handled by parent or just silent
                        }}
                        className="absolute top-3 right-3 p-2 bg-slate-800 text-slate-400 rounded-md opacity-0 group-hover:opacity-100 transition-opacity hover:text-white"
                        title="Copy Prompt"
                    >
                        <Copy size={14} />
                    </button>
                </div>
            </div>
          )}

          <div className="mb-8">
            <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                    <Cpu size={18} className="text-blue-400" />
                    Template Data (LoRAs)
                </h3>
                <button 
                    onClick={handleRescanClick}
                    disabled={isRescanning}
                    className={`flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-md border transition-all ${isRescanning ? 'bg-blue-900/20 border-blue-800 text-blue-400 opacity-50' : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700 hover:text-white'}`}
                >
                    <RefreshCw size={14} className={isRescanning ? 'animate-spin' : ''} />
                    {isRescanning ? 'Rescanning...' : 'Rescan LoRAs'}
                </button>
            </div>
            
            <div className="space-y-4">
                {/* High LoRAs */}
                <div>
                    <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-2">
                        <div className="w-1.5 h-1.5 rounded-full bg-blue-500"></div>
                        High LoRAs {template.targetHighId && <span className="text-[10px] text-blue-400/70 ml-auto font-mono">Target ID: {template.targetHighId}</span>}
                    </h4>
                    <div className="flex flex-wrap gap-2">
                        {template.loras?.high && template.loras.high.length > 0 ? (
                            template.loras.high.map(lora => (
                                <button 
                                    key={lora} 
                                    onClick={() => onSearchLora(lora)}
                                    className="flex items-center gap-1.5 px-3 py-1 bg-blue-950/30 text-blue-400 rounded-lg text-xs font-medium border border-blue-900/30 hover:bg-blue-900/50 transition-colors"
                                    title={`Search for ${lora}`}
                                >
                                    {lora}
                                </button>
                            ))
                        ) : (
                            <span className="text-slate-600 text-xs italic">None detected</span>
                        )}
                    </div>
                </div>

                {/* Low LoRAs */}
                <div>
                    <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-2">
                        <div className="w-1.5 h-1.5 rounded-full bg-cyan-500"></div>
                        Low LoRAs {template.targetLowId && <span className="text-[10px] text-cyan-400/70 ml-auto font-mono">Target ID: {template.targetLowId}</span>}
                    </h4>
                    <div className="flex flex-wrap gap-2">
                        {template.loras?.low && template.loras.low.length > 0 ? (
                            template.loras.low.map(lora => (
                                <button 
                                    key={lora} 
                                    onClick={() => onSearchLora(lora)}
                                    className="flex items-center gap-1.5 px-3 py-1 bg-cyan-950/30 text-cyan-400 rounded-lg text-xs font-medium border border-cyan-900/30 hover:bg-cyan-900/50 transition-colors"
                                    title={`Search for ${lora}`}
                                >
                                    {lora}
                                </button>
                            ))
                        ) : (
                            <span className="text-slate-600 text-xs italic">None detected</span>
                        )}
                    </div>
                </div>
            </div>
          </div>

          <div className="">
            <h4 className="text-sm font-medium text-slate-300 mb-2">Template Metadata</h4>
            <div className="bg-slate-900 rounded p-4 border border-slate-800 text-sm space-y-2">
                <div className="flex justify-between">
                    <span className="text-slate-500">ID:</span>
                    <span className="font-mono text-slate-300 select-all">{template.id}</span>
                </div>
                <div className="flex justify-between">
                    <span className="text-slate-500">Last Updated:</span>
                    <span className="text-slate-300">{new Date(template.updatedAt).toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                    <span className="text-slate-500">Created At:</span>
                    <span className="text-slate-300">{new Date(template.createdAt).toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                    <span className="text-slate-500">JSON Size:</span>
                    <span className="text-slate-300">{(template.jsonContent.length / 1024).toFixed(2)} KB</span>
                </div>
            </div>
          </div>
        </div>

        {/* Right: JSON Code */}
        <div className="flex flex-col h-full overflow-hidden bg-slate-900/30">
          <div className="p-3 border-b border-slate-800 flex items-center justify-between bg-slate-900">
            <h3 className="text-sm font-medium text-slate-300 font-mono">workflow.json</h3>
            <div className="flex gap-2">
                <button
                    onClick={handleDownload}
                    className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded transition-colors"
                    title="Download JSON"
                >
                    <Download size={16} />
                </button>
                <button
                    onClick={handleCopy}
                    className="flex items-center gap-1.5 px-2 py-1 text-xs font-medium text-slate-300 bg-slate-800 hover:bg-slate-700 rounded border border-slate-700 transition-colors"
                >
                    {copied ? <Check size={14} className="text-green-400" /> : <Copy size={14} />}
                    {copied ? 'Copied!' : 'Copy JSON'}
                </button>
            </div>
          </div>
          <div className="flex-1 overflow-auto p-0 custom-scrollbar">
            <pre className="p-4 text-sm font-mono text-emerald-400 whitespace-pre leading-relaxed selection:bg-emerald-900 selection:text-white">
              {(() => {
                try {
                  const parsed = JSON.parse(template.jsonContent);
                  return JSON.stringify(parsed, null, 2);
                } catch (e) {
                  return template.jsonContent;
                }
              })()}
            </pre>
          </div>
        </div>

      </div>
    </div>
  );
};

export default TemplateDetail;