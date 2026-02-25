import React, { useMemo, useState } from 'react';
import { WorkflowTemplate } from '../types';
import { Plus, Search, Film, Calendar, Clock, Play, Star, Trash2, Download, Upload, Filter, X, Tag as TagIcon, LayoutGrid, Maximize2, Minimize2, Cpu } from 'lucide-react';

interface GalleryProps {
  templates: WorkflowTemplate[];
  searchTerm: string;
  onSearchChange: (value: string) => void;
  onSelect: (id: string) => void;
  onCreate: () => void;
  onDelete: (id: string) => void;
  onSetRating: (id: string, rating: number) => void;
  onAddTag: (id: string, tag: string) => void;
  onRemoveTag: (id: string, tag: string) => void;
  onExport: () => void;
  onImport: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

const Gallery: React.FC<GalleryProps> = ({ 
  templates, 
  searchTerm,
  onSearchChange,
  onSelect, 
  onCreate, 
  onDelete, 
  onSetRating,
  onAddTag,
  onRemoveTag,
  onExport,
  onImport
}) => {
  const [showFilters, setShowFilters] = useState(false);
  const [filterMinRating, setFilterMinRating] = useState(0);
  const [filterTag, setFilterTag] = useState('');
  const [filterLora, setFilterLora] = useState('');
  const [sortBy, setSortBy] = useState<'updated' | 'created' | 'title' | 'rating'>('updated');
  const [gridSize, setGridSize] = useState<number>(3); // 1 to 5 columns on large screens
  const [tagInputId, setTagInputId] = useState<string | null>(null);
  const [newTagValue, setNewTagValue] = useState('');

  const handleAddTagSubmit = (id: string) => {
    if (newTagValue.trim()) {
        onAddTag(id, newTagValue.trim());
        setNewTagValue('');
        setTagInputId(null);
    }
  };

  const allTags = useMemo(() => {
    const tags = new Set<string>();
    templates.forEach(t => t.tags?.forEach(tag => tags.add(tag)));
    return Array.from(tags).sort();
  }, [templates]);

  const allLoras = useMemo(() => {
    const loras = new Set<string>();
    templates.forEach(t => {
      if (t.loras && typeof t.loras === 'object') {
        t.loras.high?.forEach(lora => loras.add(lora));
        t.loras.low?.forEach(lora => loras.add(lora));
      }
    });
    return Array.from(loras).sort();
  }, [templates]);

  const filteredTemplates = useMemo(() => {
    return templates
      .filter(t => {
        const loraList = t.loras && typeof t.loras === 'object' ? [...(t.loras.high || []), ...(t.loras.low || [])] : [];
        const matchesSearch = t.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
                             t.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
                             t.prompt?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                             loraList.some(l => l.toLowerCase().includes(searchTerm.toLowerCase()));
        const matchesRating = t.rating >= filterMinRating;
        const matchesTag = !filterTag || t.tags?.includes(filterTag);
        const matchesLora = !filterLora || loraList.includes(filterLora);
        return matchesSearch && matchesRating && matchesTag && matchesLora;
      })
      .sort((a, b) => {
        if (sortBy === 'updated') return b.updatedAt - a.updatedAt;
        if (sortBy === 'created') return b.createdAt - a.createdAt;
        if (sortBy === 'rating') return b.rating - a.rating;
        return a.title.localeCompare(b.title);
      });
  }, [templates, searchTerm, filterMinRating, filterTag, filterLora, sortBy]);

  const getGridClass = () => {
    if (gridSize === 1) return 'columns-1';
    if (gridSize === 2) return 'columns-1 sm:columns-2';
    if (gridSize === 3) return 'columns-1 sm:columns-2 lg:columns-3';
    if (gridSize === 4) return 'columns-1 sm:columns-2 lg:columns-3 xl:columns-4';
    return 'columns-1 sm:columns-2 lg:columns-3 xl:columns-4 2xl:columns-5';
  };

  const StarRating = ({ rating, onSet, size = 14 }: { rating: number, onSet?: (r: number) => void, size?: number }) => (
    <div className="flex items-center gap-0.5">
        {[1, 2, 3, 4, 5].map((star) => (
            <button
                key={star}
                onClick={(e) => {
                    if (onSet) {
                        e.stopPropagation();
                        onSet(star === rating ? 0 : star);
                    }
                }}
                className={`${onSet ? 'cursor-pointer hover:scale-110 transition-transform' : 'cursor-default'} ${star <= rating ? 'text-yellow-500' : 'text-slate-700'}`}
            >
                <Star size={size} fill={star <= rating ? "currentColor" : "none"} />
            </button>
        ))}
    </div>
  );

  return (
    <div className="flex flex-col h-full w-full p-6 lg:p-8 overflow-hidden bg-slate-950">
      {/* Header Section */}
      <div className="flex flex-col gap-6 mb-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
                <h1 className="text-2xl font-bold text-white mb-1">Workflow Gallery</h1>
                <p className="text-slate-400 text-sm">Manage and preview your automation templates</p>
            </div>
            
            <div className="flex items-center gap-3">
                <div className="flex items-center gap-1 bg-slate-900 border border-slate-800 rounded-full px-2 py-1 mr-2">
                    <button 
                        onClick={() => setGridSize(Math.max(1, gridSize - 1))}
                        className="p-1.5 text-slate-500 hover:text-white transition-colors"
                        title="Zoom In (Fewer Columns)"
                    >
                        <Maximize2 size={16} />
                    </button>
                    <div className="w-px h-4 bg-slate-800 mx-1"></div>
                    <button 
                        onClick={() => setGridSize(Math.min(5, gridSize + 1))}
                        className="p-1.5 text-slate-500 hover:text-white transition-colors"
                        title="Zoom Out (More Columns)"
                    >
                        <Minimize2 size={16} />
                    </button>
                </div>
                <label className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-slate-300 px-4 py-2.5 rounded-full text-sm font-medium transition-all cursor-pointer">
                    <Upload size={16} />
                    <span>Import</span>
                    <input type="file" accept=".json" onChange={onImport} className="hidden" />
                </label>
                <button
                    onClick={onExport}
                    className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-slate-300 px-4 py-2.5 rounded-full text-sm font-medium transition-all"
                >
                    <Download size={16} />
                    <span>Export</span>
                </button>
                <button
                    onClick={onCreate}
                    className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white px-5 py-2.5 rounded-full text-sm font-medium shadow-lg shadow-blue-900/20 transition-all hover:scale-105 active:scale-95 whitespace-nowrap"
                >
                    <Plus size={18} />
                    <span>New Template</span>
                </button>
            </div>
        </div>

        <div className="flex flex-col md:flex-row gap-4">
            <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={16} />
                <input
                    type="text"
                    placeholder="Search titles, prompts, or LoRAs..."
                    value={searchTerm}
                    onChange={(e) => onSearchChange(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 text-slate-200 text-sm rounded-full pl-9 pr-4 py-2.5 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
                />
            </div>
            <div className="flex items-center gap-2">
                <button 
                    onClick={() => setShowFilters(!showFilters)}
                    className={`flex items-center gap-2 px-4 py-2.5 rounded-full text-sm font-medium transition-all border ${showFilters ? 'bg-blue-600/20 border-blue-500 text-blue-400' : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'}`}
                >
                    <Filter size={16} />
                    Filters
                    {(filterMinRating > 0 || filterTag || filterLora) && <span className="w-2 h-2 bg-blue-500 rounded-full"></span>}
                </button>
                <select 
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as any)}
                    className="bg-slate-900 border border-slate-800 text-slate-400 text-sm rounded-full px-4 py-2.5 focus:outline-none focus:border-blue-500 transition-all"
                >
                    <option value="updated">Recently Updated</option>
                    <option value="created">Recently Created</option>
                    <option value="rating">Highest Rated</option>
                    <option value="title">Alphabetical</option>
                </select>
            </div>
        </div>

        {showFilters && (
            <div className="flex flex-col gap-4 p-5 bg-slate-900/50 rounded-2xl border border-slate-800 animate-fade-in">
                <div className="flex flex-wrap items-center gap-6">
                    <div className="flex items-center gap-3">
                        <span className="text-xs text-slate-500 font-medium uppercase tracking-wider">Min Rating:</span>
                        <StarRating rating={filterMinRating} onSet={setFilterMinRating} size={18} />
                    </div>

                    <div className="flex items-center gap-3 flex-1 min-w-[200px]">
                        <span className="text-xs text-slate-500 font-medium uppercase tracking-wider">LoRA:</span>
                        <select 
                            value={filterLora}
                            onChange={(e) => setFilterLora(e.target.value)}
                            className="bg-slate-800 border border-slate-700 text-slate-300 text-xs rounded-lg px-3 py-1.5 focus:outline-none focus:border-blue-500 transition-all flex-1"
                        >
                            <option value="">All LoRAs</option>
                            {allLoras.map(lora => {
                                const count = templates.filter(t => {
                                    const list = t.loras && typeof t.loras === 'object' ? [...(t.loras.high || []), ...(t.loras.low || [])] : [];
                                    return list.includes(lora);
                                }).length;
                                return <option key={lora} value={lora}>{lora} ({count})</option>;
                            })}
                        </select>
                    </div>
                </div>

                <div className="flex items-center gap-3">
                    <span className="text-xs text-slate-500 font-medium uppercase tracking-wider">Tag:</span>
                    <div className="flex flex-wrap gap-2">
                        <button 
                            onClick={() => setFilterTag('')}
                            className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all ${!filterTag ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-400'}`}
                        >
                            All
                        </button>
                        {allTags.map(tag => (
                            <button 
                                key={tag}
                                onClick={() => setFilterTag(tag)}
                                className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all ${filterTag === tag ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-400'}`}
                            >
                                {tag}
                            </button>
                        ))}
                    </div>
                    <button 
                        onClick={() => {
                            setFilterMinRating(0);
                            setFilterTag('');
                            setFilterLora('');
                            onSearchChange('');
                        }}
                        className="ml-auto text-xs text-slate-500 hover:text-slate-300 flex items-center gap-1"
                    >
                        <X size={14} /> Reset All
                    </button>
                </div>
            </div>
        )}
      </div>

      {/* Masonry Content */}
      <div className="flex-1 overflow-y-auto -mr-2 pr-2 custom-scrollbar">
        {filteredTemplates.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-slate-500 min-h-[400px]">
            <div className="bg-slate-900/50 p-6 rounded-full mb-4 ring-1 ring-slate-800">
              <Film size={48} className="opacity-40" />
            </div>
            <p className="text-lg font-medium text-slate-400">No templates found</p>
            <p className="text-sm">Try adjusting your filters or search terms.</p>
          </div>
        ) : (
          <div className={`${getGridClass()} gap-6 pb-8`}>
            {filteredTemplates.map((template) => (
              <div
                key={template.id}
                className="group break-inside-avoid mb-6 bg-slate-900 border border-slate-800 rounded-xl overflow-hidden hover:border-blue-500/50 hover:shadow-xl hover:shadow-blue-900/10 transition-all cursor-pointer flex flex-col relative"
              >
                {/* Quick Actions Overlay */}
                <div className="absolute top-3 right-3 z-20 flex flex-col gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button 
                        onClick={(e) => {
                            e.stopPropagation();
                            onDelete(template.id);
                        }}
                        className="p-2 rounded-full bg-black/40 text-white hover:bg-red-600 transition-all backdrop-blur-md"
                    >
                        <Trash2 size={16} />
                    </button>
                </div>

                {/* Thumbnail */}
                <div 
                    onClick={() => onSelect(template.id)}
                    className="relative w-full bg-slate-950"
                >
                    {template.videoUrl ? (
                        <video
                            src={template.videoUrl}
                            className="w-full h-auto object-cover block"
                            muted
                            playsInline
                            loop
                            autoPlay
                        />
                    ) : (
                        <div className="w-full aspect-video flex items-center justify-center bg-slate-900">
                            <Film size={32} className="text-slate-700" />
                        </div>
                    )}
                    
                    {/* Play Overlay on Hover */}
                    <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300 bg-black/30 backdrop-blur-[1px]">
                        <span className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-full text-xs font-bold shadow-lg transform scale-90 group-hover:scale-100 transition-transform">
                            <Play size={12} fill="currentColor" /> Open Workflow
                        </span>
                    </div>

                    <div className="absolute top-3 left-3 bg-black/40 backdrop-blur-md px-2 py-1 rounded-lg border border-white/10 z-30 transition-all">
                        <StarRating rating={template.rating} onSet={(r) => onSetRating(template.id, r)} />
                    </div>
                </div>

                {/* Info */}
                <div 
                    onClick={() => onSelect(template.id)}
                    className="p-4 flex flex-col"
                >
                    <div className="flex items-start justify-between gap-2 mb-2">
                        <h3 className="font-semibold text-slate-200 group-hover:text-blue-400 transition-colors leading-snug" title={template.title}>
                            {template.title}
                        </h3>
                    </div>
                    
                    {((template.tags && template.tags.length > 0) || tagInputId === template.id) && (
                        <div className="flex flex-wrap gap-1.5 mb-3">
                            {template.tags?.map(tag => (
                                <span key={tag} className="group/tag flex items-center gap-1 px-2 py-0.5 bg-slate-800 text-slate-400 rounded text-[10px] uppercase font-bold tracking-wider hover:bg-slate-700 transition-colors">
                                    <TagIcon size={8} /> {tag}
                                    <button 
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            onRemoveTag(template.id, tag);
                                        }}
                                        className="ml-1 hover:text-red-400 opacity-0 group-hover/tag:opacity-100 transition-opacity"
                                    >
                                        <X size={8} />
                                    </button>
                                </span>
                            ))}
                            {tagInputId === template.id ? (
                                <div className="flex items-center bg-slate-800 rounded px-1.5 py-0.5 border border-blue-500/50">
                                    <input 
                                        autoFocus
                                        type="text"
                                        value={newTagValue}
                                        onChange={(e) => setNewTagValue(e.target.value)}
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter') handleAddTagSubmit(template.id);
                                            if (e.key === 'Escape') setTagInputId(null);
                                        }}
                                        onBlur={() => setTagInputId(null)}
                                        className="bg-transparent border-none outline-none text-[10px] text-slate-200 w-16"
                                        placeholder="Tag..."
                                        onClick={(e) => e.stopPropagation()}
                                    />
                                </div>
                            ) : (
                                <button 
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        setTagInputId(template.id);
                                        setNewTagValue('');
                                    }}
                                    className="flex items-center gap-1 px-2 py-0.5 bg-slate-800/50 text-slate-500 hover:text-slate-300 rounded text-[10px] uppercase font-bold tracking-wider border border-dashed border-slate-700 hover:border-slate-500 transition-all"
                                >
                                    <Plus size={8} /> Add Tag
                                </button>
                            )}
                        </div>
                    )}

                    {template.loras && typeof template.loras === 'object' && (template.loras.high?.length > 0 || template.loras.low?.length > 0) && (
                        <div className="flex flex-wrap gap-1.5 mb-3">
                            {[...(template.loras.high || []), ...(template.loras.low || [])].slice(0, 2).map(lora => (
                                <span key={lora} className="flex items-center gap-1 px-2 py-0.5 bg-blue-900/20 text-blue-400 rounded text-[10px] font-medium border border-blue-900/30">
                                    <Cpu size={8} /> {lora.split('/').pop()?.split('\\').pop()}
                                </span>
                            ))}
                            {[...(template.loras.high || []), ...(template.loras.low || [])].length > 2 && (
                                <span className="text-[10px] text-slate-500 font-medium">+{([...(template.loras.high || []), ...(template.loras.low || [])].length - 2)} more</span>
                            )}
                        </div>
                    )}

                    <p className="text-sm text-slate-400 line-clamp-2 mb-3">
                        {template.description || <span className="italic opacity-50">No description provided.</span>}
                    </p>
                    
                    <div className="flex items-center justify-between text-xs text-slate-500 pt-3 border-t border-slate-800/50">
                        <div className="flex items-center gap-1.5" title="Last Updated">
                            <Calendar size={12} />
                            <span>{new Date(template.updatedAt).toLocaleDateString()}</span>
                        </div>
                        <div className="flex items-center gap-1.5" title="Config Size">
                            <Clock size={12} />
                            <span>{(template.jsonContent.length / 1024).toFixed(1)} KB</span>
                        </div>
                    </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Gallery;