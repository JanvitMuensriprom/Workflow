import React, { useMemo, useState } from 'react';
import { WorkflowTemplate } from '../types';
import { Plus, Search, FileJson, Film, ChevronRight } from 'lucide-react';

interface SidebarProps {
  templates: WorkflowTemplate[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onCreate: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ templates, selectedId, onSelect, onCreate }) => {
  const [searchTerm, setSearchTerm] = useState('');

  const filteredTemplates = useMemo(() => {
    return templates
      .filter(t => t.title.toLowerCase().includes(searchTerm.toLowerCase()))
      .sort((a, b) => b.updatedAt - a.updatedAt);
  }, [templates, searchTerm]);

  return (
    <div className="w-80 bg-slate-900 border-r border-slate-800 flex flex-col h-full">
      {/* Header */}
      <div className="p-4 border-b border-slate-800">
        <h1 className="text-xl font-bold text-white flex items-center gap-2 mb-4">
          <FileJson className="text-blue-500" />
          Workflow Library
        </h1>
        <button
          onClick={onCreate}
          className="w-full bg-blue-600 hover:bg-blue-500 text-white py-2 px-4 rounded-md flex items-center justify-center gap-2 transition-colors text-sm font-medium"
        >
          <Plus size={16} />
          New Template
        </button>
      </div>

      {/* Search */}
      <div className="p-4 pb-2">
        <div className="relative">
          <Search className="absolute left-3 top-2.5 text-slate-500" size={16} />
          <input
            type="text"
            placeholder="Search templates..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-slate-950 border border-slate-700 text-slate-300 text-sm rounded-md pl-9 pr-3 py-2 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 placeholder-slate-600"
          />
        </div>
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        {filteredTemplates.length === 0 ? (
          <div className="text-center py-8 text-slate-500 text-sm">
            No templates found.
          </div>
        ) : (
          filteredTemplates.map((template) => (
            <button
              key={template.id}
              onClick={() => onSelect(template.id)}
              className={`w-full text-left p-3 rounded-lg flex items-start gap-3 transition-all group ${
                selectedId === template.id
                  ? 'bg-blue-900/30 border border-blue-500/30'
                  : 'hover:bg-slate-800 border border-transparent'
              }`}
            >
              <div className={`mt-1 p-1.5 rounded bg-slate-800 ${selectedId === template.id ? 'text-blue-400' : 'text-slate-400'}`}>
                <Film size={16} />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className={`text-sm font-medium truncate ${selectedId === template.id ? 'text-white' : 'text-slate-300 group-hover:text-white'}`}>
                  {template.title}
                </h3>
                <p className="text-xs text-slate-500 truncate mt-0.5">
                  {new Date(template.updatedAt).toLocaleDateString()}
                </p>
              </div>
              {selectedId === template.id && (
                <ChevronRight className="self-center text-blue-500" size={16} />
              )}
            </button>
          ))
        )}
      </div>
      
      <div className="p-4 border-t border-slate-800 text-xs text-slate-600 text-center">
        {templates.length} Template{templates.length !== 1 ? 's' : ''} Saved
      </div>
    </div>
  );
};

export default Sidebar;
