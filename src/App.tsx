/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { 
  Plus, 
  Trash2, 
  Download, 
  Upload, 
  Play, 
  Settings2, 
  FileText, 
  ChevronRight, 
  Dice5,
  X,
  Copy,
  Check
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Dataset, DatasetItem } from './types';
import { processTemplate } from './lib/weightedRandom';

const LOCAL_STORAGE_KEY = 'weighty_datasets';

export default function App() {
  const [datasets, setDatasets] = useState<Dataset[]>([]);
  const [selectedDatasetId, setSelectedDatasetId] = useState<string | null>(null);
  const [template, setTemplate] = useState('In the quiet corners of the [loc_exterior], a solitary figure holds a [fruits] with a sense of [moods]. The texture was [modifiers] against their palm.');
  const [output, setOutput] = useState('');
  const [copied, setCopied] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<any>(null);
  const [isOffline, setIsOffline] = useState(!navigator.onLine);

  // Handle Install Prompt
  useEffect(() => {
    const handler = (e: any) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handler);
    
    const onlineHandler = () => setIsOffline(false);
    const offlineHandler = () => setIsOffline(true);
    window.addEventListener('online', onlineHandler);
    window.addEventListener('offline', offlineHandler);

    return () => {
      window.removeEventListener('beforeinstallprompt', handler);
      window.removeEventListener('online', onlineHandler);
      window.removeEventListener('offline', offlineHandler);
    };
  }, []);

  const handleInstall = async () => {
    if (!installPrompt) return;
    installPrompt.prompt();
    const { outcome } = await installPrompt.userChoice;
    if (outcome === 'accepted') setInstallPrompt(null);
  };

  // Load datasets on mount
  useEffect(() => {
    const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (saved) {
      try {
        setDatasets(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to load datasets", e);
      }
    } else {
      // Default datasets for better initial experience
      const defaultDatasets: Dataset[] = [
        {
          id: '1',
          name: 'fruits',
          items: [
            { id: 'f1', value: 'Green Apple', weight: 75 },
            { id: 'f2', value: 'Valencia Orange', weight: 20 },
            { id: 'f3', value: 'Bosc Pear', weight: 5 }
          ]
        },
        {
          id: '2',
          name: 'moods',
          items: [
            { id: 'm1', value: 'melancholy', weight: 40 },
            { id: 'm2', value: 'serenity', weight: 30 },
            { id: 'm3', value: 'anticipation', weight: 30 }
          ]
        },
        {
          id: '3',
          name: 'loc_exterior',
          items: [
            { id: 'l1', value: 'sunken garden', weight: 50 },
            { id: 'l2', value: 'abandoned chapel', weight: 50 }
          ]
        },
        {
          id: '4',
          name: 'modifiers',
          items: [
            { id: 'mo1', value: 'cold and damp', weight: 50 },
            { id: 'mo2', value: 'rough and weathered', weight: 50 }
          ]
        }
      ];
      setDatasets(defaultDatasets);
    }
  }, []);

  // Save datasets on change
  useEffect(() => {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(datasets));
  }, [datasets]);

  const activeDataset = useMemo(() => 
    datasets.find(d => d.id === selectedDatasetId) || datasets[0]
  , [datasets, selectedDatasetId]);

  const addDataset = () => {
    const newDataset: Dataset = {
      id: crypto.randomUUID(),
      name: 'new_set',
      items: [{ id: crypto.randomUUID(), value: 'New Option', weight: 100 }]
    };
    setDatasets([...datasets, newDataset]);
    setSelectedDatasetId(newDataset.id);
  };

  const removeDataset = (id: string) => {
    const fresh = datasets.filter(d => d.id !== id);
    setDatasets(fresh);
    if (selectedDatasetId === id) setSelectedDatasetId(fresh[0]?.id || null);
  };

  const updateDatasetName = (id: string, name: string) => {
    setDatasets(datasets.map(d => d.id === id ? { ...d, name: name.replace(/\s+/g, '_').toLowerCase() } : d));
  };

  const addItem = (datasetId: string) => {
    setDatasets(datasets.map(d => {
      if (d.id === datasetId) {
        return {
          ...d,
          items: [...d.items, { id: crypto.randomUUID(), value: '', weight: 0 }]
        };
      }
      return d;
    }));
  };

  const updateItem = (datasetId: string, itemId: string, updates: Partial<DatasetItem>) => {
    setDatasets(datasets.map(d => {
      if (d.id === datasetId) {
        return {
          ...d,
          items: d.items.map(i => i.id === itemId ? { ...i, ...updates } : i)
        };
      }
      return d;
    }));
  };

  const removeItem = (datasetId: string, itemId: string) => {
    setDatasets(datasets.map(d => {
      if (d.id === datasetId) {
        return { ...d, items: d.items.filter(i => i.id !== itemId) };
      }
      return d;
    }));
  };

  const handleGenerate = () => {
    const result = processTemplate(template, datasets);
    setOutput(result);
  };

  const exportTemplate = () => {
    const dataStr = "data:text/plain;charset=utf-8," + encodeURIComponent(template);
    const downloadAnchorNode = document.createElement('a');
    downloadAnchorNode.setAttribute("href", dataStr);
    downloadAnchorNode.setAttribute("download", "template.txt");
    document.body.appendChild(downloadAnchorNode);
    downloadAnchorNode.click();
    downloadAnchorNode.remove();
  };

  const importTemplate = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      setTemplate(text);
    };
    reader.readAsText(file);
  };

  const normalizeWeights = (datasetId: string) => {
    setDatasets(datasets.map(d => {
      if (d.id === datasetId) {
        const sum = d.items.reduce((s, i) => s + i.weight, 0);
        if (sum === 0) return d;
        return {
          ...d,
          items: d.items.map(i => ({ 
            ...i, 
            weight: Number(((i.weight / sum) * 100).toFixed(1)) 
          }))
        };
      }
      return d;
    }));
  };

  const importCsv = (datasetId: string) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.csv';
    input.onchange = (e: any) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (event) => {
        const text = event.target?.result as string;
        const lines = text.split('\n');
        const newItems: DatasetItem[] = lines
          .map(line => {
            const [value, weight] = line.split(',');
            return {
              id: crypto.randomUUID(),
              value: value?.trim() || '',
              weight: parseFloat(weight) || 0
            };
          })
          .filter(item => item.value);
        
        if (newItems.length > 0) {
          setDatasets(datasets.map(d => d.id === datasetId ? { ...d, items: [...d.items, ...newItems] } : d));
        }
      };
      reader.readAsText(file);
    };
    input.click();
  };

  const importNewDatasetCsv = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.csv';
    input.multiple = true;
    input.onchange = (e: any) => {
      const files = Array.from(e.target.files || []) as File[];
      if (files.length === 0) return;
      
      const newDatasets: Dataset[] = [];
      let processedCount = 0;

      files.forEach(file => {
        const fileName = file.name.replace(/\.[^/.]+$/, "").replace(/\s+/g, '_').toLowerCase();
        const reader = new FileReader();
        
        reader.onload = (event) => {
          const text = event.target?.result as string;
          const lines = text.split('\n');
          const items: DatasetItem[] = lines
            .map(line => {
              const [value, weight] = line.split(',');
              return {
                id: crypto.randomUUID(),
                value: value?.trim() || '',
                weight: parseFloat(weight) || 0
              };
            })
            .filter(item => item.value);
          
          if (items.length > 0) {
            newDatasets.push({
              id: crypto.randomUUID(),
              name: fileName,
              items
            });
          }

          processedCount++;
          if (processedCount === files.length) {
            setDatasets(prev => [...prev, ...newDatasets]);
            if (newDatasets.length > 0) {
              setSelectedDatasetId(newDatasets[newDatasets.length - 1].id);
            }
          }
        };
        reader.readAsText(file);
      });
    };
    input.click();
  };

  const exportActiveDatasetCsv = (dataset: Dataset) => {
    const csvContent = dataset.items.map(item => `${item.value},${item.weight}`).join('\n');
    const dataStr = "data:text/csv;charset=utf-8," + encodeURIComponent(csvContent);
    const downloadAnchorNode = document.createElement('a');
    downloadAnchorNode.setAttribute("href", dataStr);
    downloadAnchorNode.setAttribute("download", `${dataset.name}.csv`);
    document.body.appendChild(downloadAnchorNode);
    downloadAnchorNode.click();
    downloadAnchorNode.remove();
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(output);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const exportDatasets = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(datasets, null, 2));
    const downloadAnchorNode = document.createElement('a');
    downloadAnchorNode.setAttribute("href", dataStr);
    downloadAnchorNode.setAttribute("download", "weighty_datasets.json");
    document.body.appendChild(downloadAnchorNode);
    downloadAnchorNode.click();
    downloadAnchorNode.remove();
  };

  const importDatasets = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const json = JSON.parse(event.target?.result as string);
        setDatasets(json);
        if (json.length > 0) setSelectedDatasetId(json[0].id);
      } catch (err) {
        alert("Invalid JSON format");
      }
    };
    reader.readAsText(file);
  };

  const totalWeight = activeDataset?.items.reduce((s, i) => s + i.weight, 0) || 0;

  return (
    <div className="flex h-screen w-full bg-slate-900 font-sans text-slate-300 overflow-hidden">
      {/* Left Sidebar: Dataset Library */}
      <div className="w-68 border-r border-slate-700 flex flex-col bg-slate-800/50">
        <div className="p-4 border-b border-slate-700 flex items-center justify-between">
          <div>
            <h1 className="text-[10px] font-bold uppercase tracking-widest text-indigo-400">Weighty Pro</h1>
            <p className="text-[9px] text-slate-500 font-mono">v1.2.4-STABLE</p>
          </div>
          <Dice5 size={16} className="text-indigo-500 opacity-50" />
        </div>
        
        <div className="flex-1 overflow-y-auto p-2 custom-scrollbar">
          <div className="mb-4">
            <div className="flex items-center justify-between px-2 mb-2 text-[10px] uppercase tracking-tighter text-slate-500 font-semibold">
              <span>Active Datasets</span>
              <span className="px-1.5 py-0.5 bg-slate-700 rounded text-slate-400 font-mono">{datasets.length}</span>
            </div>
            <div className="space-y-1">
              {datasets.map(d => (
                <div 
                  key={d.id}
                  onClick={() => setSelectedDatasetId(d.id)}
                  className={`group flex items-center gap-2 p-2 cursor-pointer transition-all border-l-2 ${
                    (selectedDatasetId === d.id || (!selectedDatasetId && datasets[0]?.id === d.id))
                    ? 'bg-indigo-600/20 border-indigo-500 text-slate-100' 
                    : 'border-transparent hover:bg-slate-700/50 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <div className={`w-1.5 h-1.5 rounded-full ${
                    (selectedDatasetId === d.id || (!selectedDatasetId && datasets[0]?.id === d.id))
                    ? 'bg-indigo-500' : 'bg-slate-600'
                  }`}></div>
                  <span className="text-xs font-mono truncate">[{d.name}]</span>
                  <button 
                    onClick={(e) => { e.stopPropagation(); removeDataset(d.id); }}
                    className="ml-auto opacity-0 group-hover:opacity-100 p-1 text-slate-500 hover:text-red-400 transition-opacity"
                  >
                    <X size={12} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="p-4 border-t border-slate-700 bg-slate-900/50 space-y-2">
          {installPrompt ? (
            <button 
              onClick={handleInstall}
              className="w-full py-2 bg-indigo-500 hover:bg-indigo-400 text-white text-[11px] font-bold rounded flex items-center justify-center gap-2 shadow-lg shadow-indigo-900/40 transition-all animate-pulse"
            >
              <Dice5 size={14} /> Install App
            </button>
          ) : (
            <div className="text-[9px] text-slate-600 text-center px-2 py-1 bg-slate-900/30 rounded italic leading-tight">
              To install as an app, please <a href={window.location.href} target="_blank" rel="noreferrer" className="text-indigo-400 hover:underline">Open in New Tab</a> first.
            </div>
          )}
          <div className="grid grid-cols-2 gap-2">
            <button 
              onClick={addDataset}
              className="py-2 bg-slate-700 hover:bg-slate-600 text-[11px] font-semibold rounded flex items-center justify-center gap-2 border border-slate-600 transition-colors"
            >
              <Plus size={14} /> New
            </button>
            <button 
              onClick={importNewDatasetCsv}
              className="py-2 bg-slate-700 hover:bg-slate-600 text-[11px] font-semibold rounded flex items-center justify-center gap-2 border border-slate-600 transition-colors"
              title="Create dataset from CSV"
            >
              <Upload size={14} /> CSV
            </button>
          </div>
          <div className="flex gap-2">
             <button onClick={exportDatasets} title="Export config" className="flex-1 py-1.5 bg-slate-800/50 hover:bg-slate-700 text-slate-400 hover:text-slate-200 rounded border border-slate-700 flex justify-center items-center">
               <Download size={12} />
             </button>
             <label className="flex-1 py-1.5 bg-slate-800/50 hover:bg-slate-700 text-slate-400 hover:text-slate-200 rounded border border-slate-700 flex justify-center items-center cursor-pointer">
               <Upload size={12} />
               <input type="file" className="hidden" accept=".json" onChange={importDatasets} />
             </label>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top: Dataset Weight Editor */}
        <div className="h-[45%] flex flex-col border-b border-slate-700 bg-slate-900">
          <div className="p-4 border-b border-slate-800/50 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-100 flex items-center gap-2">
                Edit Dataset: <span className="text-indigo-400 font-mono">[{activeDataset?.name}]</span>
              </h2>
              <p className="text-[10px] text-slate-500">Define values and relative probability weights.</p>
            </div>
            
            <div className="flex items-center gap-4">
              <button 
                onClick={() => activeDataset && normalizeWeights(activeDataset.id)}
                className="px-3 py-1 bg-slate-800 hover:bg-indigo-900/40 text-[10px] text-indigo-400 rounded border border-indigo-500/30 transition-all font-bold uppercase tracking-widest"
                title="Scale all weights to sum to 100%"
              >
                Normalize
              </button>
              <button 
                onClick={() => activeDataset && importCsv(activeDataset.id)}
                className="px-3 py-1 bg-slate-800 hover:bg-slate-700 text-[10px] text-slate-400 rounded border border-slate-700 transition-all font-bold uppercase tracking-widest"
              >
                Import CSV
              </button>
              <button 
                onClick={() => activeDataset && exportActiveDatasetCsv(activeDataset)}
                className="px-3 py-1 bg-slate-800 hover:bg-slate-700 text-[10px] text-slate-400 rounded border border-slate-700 transition-all font-bold uppercase tracking-widest"
              >
                Export CSV
              </button>
              <div className="w-px h-6 bg-slate-800"></div>
              <input 
                type="text"
                value={activeDataset?.name || ''}
                onChange={(e) => activeDataset && updateDatasetName(activeDataset.id, e.target.value)}
                className="bg-slate-800 border-none rounded px-2 py-1 text-[11px] font-mono text-indigo-300 w-32 focus:ring-1 focus:ring-indigo-500 outline-none"
                placeholder="slug_id"
              />
            </div>
          </div>
          
          <div className="flex-1 overflow-y-auto custom-scrollbar p-0">
            {activeDataset ? (
              <table className="w-full text-xs text-left border-collapse">
                <thead className="sticky top-0 bg-slate-900 shadow-sm z-10">
                  <tr className="text-slate-500 border-b border-slate-800 font-bold uppercase tracking-tighter text-[10px]">
                    <th className="p-3 pl-6 font-medium">Value (Text Output)</th>
                    <th className="p-3 w-28 font-medium">Prob. (%)</th>
                    <th className="p-3 w-24 font-medium">Raw Weight</th>
                    <th className="p-3 font-medium hidden md:table-cell">Visual Density</th>
                    <th className="w-10"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/40">
                  {activeDataset.items.map(item => (
                    <tr key={item.id} className="hover:bg-slate-800/20 transition-colors group">
                      <td className="p-2 pl-6">
                        <input 
                          type="text" 
                          value={item.value} 
                          onChange={(e) => updateItem(activeDataset.id, item.id, { value: e.target.value })}
                          className="bg-transparent border-none outline-none text-slate-200 w-full placeholder:text-slate-700" 
                          placeholder="Empty value..."
                        />
                      </td>
                      <td className="p-2 w-28">
                        <div className="flex items-center gap-1">
                          <span className="text-xs font-mono text-indigo-400 w-12 text-right">
                            {totalWeight > 0 ? ((item.weight / totalWeight) * 100).toFixed(1) : '0.0'}%
                          </span>
                        </div>
                      </td>
                      <td className="p-2 w-24">
                        <input 
                          type="number" 
                          value={item.weight} 
                          onChange={(e) => updateItem(activeDataset.id, item.id, { weight: Number(e.target.value) })}
                          className="bg-slate-800/50 px-2 py-1 rounded border border-slate-700 text-slate-400 font-mono text-right w-full focus:border-indigo-500 outline-none text-[11px]"
                        />
                      </td>
                      <td className="p-2 hidden md:table-cell">
                        <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden w-full max-w-[200px]">
                          <motion.div 
                            initial={{ width: 0 }}
                            animate={{ width: `${(item.weight / (totalWeight || 1)) * 100}%` }}
                            className="h-full bg-indigo-500"
                            style={{ opacity: 0.3 + (item.weight / (totalWeight || 1)) * 0.7 }}
                          ></motion.div>
                        </div>
                      </td>
                      <td className="p-2">
                        <button 
                          onClick={() => removeItem(activeDataset.id, item.id)}
                          className="opacity-0 group-hover:opacity-100 p-1.5 text-slate-600 hover:text-red-400 transition-all"
                        >
                          <Trash2 size={12} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="h-full flex items-center justify-center text-slate-600 italic text-sm">
                No active dataset selected.
              </div>
            )}
          </div>
          
          <div 
            onClick={() => activeDataset && addItem(activeDataset.id)}
            className="p-3 text-slate-500 italic text-[11px] hover:text-slate-300 cursor-pointer border-t border-slate-800 flex items-center gap-2 pl-6"
          >
            <Plus size={12} /> Add new entry...
          </div>
        </div>

        {/* Bottom: Template Composer */}
        <div className="flex-1 flex flex-col p-6 bg-slate-900/60">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-[11px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
              <FileText size={14} className="text-indigo-500" />
              Template Composer
            </h2>
            <div className="flex gap-1 items-center">
              <button 
                onClick={exportTemplate}
                className="text-[9px] font-bold uppercase tracking-widest bg-indigo-600/20 hover:bg-indigo-600/40 text-indigo-400 px-2 py-0.5 rounded transition-all border border-indigo-500/30 flex items-center gap-1"
                title="Export template as .txt"
              >
                <Download size={10} /> Save
              </button>
              <label 
                className="text-[9px] font-bold uppercase tracking-widest bg-slate-800 hover:bg-slate-700 text-slate-400 px-2 py-0.5 rounded transition-all border border-slate-700 flex items-center gap-1 cursor-pointer"
                title="Load template from .txt"
              >
                <Upload size={10} /> Load
                <input type="file" className="hidden" accept=".txt" onChange={importTemplate} />
              </label>
              <div className="w-px h-3 bg-slate-800 mx-1"></div>
              {datasets.slice(0, 4).map(d => (
                <button 
                  key={d.id}
                  onClick={() => setTemplate(t => t + `[${d.name}]`)}
                  className="text-[9px] font-mono bg-slate-800 hover:bg-slate-700 text-slate-400 px-2 py-0.5 rounded transition-all border border-slate-700"
                >
                  +{d.name}
                </button>
              ))}
            </div>
          </div>
          <div className="flex-1 bg-slate-950 rounded-lg p-4 border border-slate-800 shadow-inner group relative">
            <textarea 
              value={template}
              onChange={(e) => setTemplate(e.target.value)}
              className="w-full h-full bg-transparent border-none outline-none resize-none text-slate-300 placeholder-slate-800 font-mono text-sm leading-relaxed custom-scrollbar" 
              spellCheck="false"
              placeholder="Start writing... Use [brackets] to inject your datasets."
            />
            <div className="absolute bottom-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-2 pointer-events-none">
              <span className="text-[9px] font-mono text-slate-700 uppercase tracking-tighter">Draft status: Unsaved</span>
            </div>
          </div>
        </div>
      </div>

      {/* Right Sidebar: Live Preview */}
      <div className="w-80 border-l border-slate-700 bg-slate-800/20 p-6 flex flex-col">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)] animate-pulse"></div>
            <h2 className="text-[10px] font-bold uppercase tracking-widest text-slate-100 italic">Generator v2.0</h2>
          </div>
          <Settings2 size={14} className="text-slate-600" />
        </div>
        
        <div className="flex-1 overflow-y-auto custom-scrollbar">
          <div className="bg-slate-950 rounded border border-slate-800 p-5 min-h-[160px] text-[13px] leading-relaxed text-slate-400 shadow-xl overflow-hidden relative group">
            <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-emerald-500/20 to-transparent"></div>
            <AnimatePresence mode="wait">
              {output ? (
                <motion.div 
                  key={output}
                  initial={{ opacity: 0, x: -5 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 5 }}
                  className="whitespace-pre-wrap select-text"
                >
                  {output.split(/(\[[^\]]+\])/).map((part, idx) => {
                    const match = part.match(/\[([^\]]+)\]/);
                    if (match) {
                      return <span key={idx} className="text-emerald-400 font-bold">{part}</span>;
                    }
                    return part;
                  })}
                </motion.div>
              ) : (
                <div className="flex items-center justify-center h-full opacity-30 italic text-slate-600">
                  Ready for generation sequence...
                </div>
              )}
            </AnimatePresence>
          </div>
        </div>

        <div className="mt-6 space-y-3">
          <button 
            onClick={handleGenerate}
            className="w-full py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded font-bold text-[11px] shadow-lg shadow-indigo-900/40 uppercase tracking-widest transition-all active:scale-[0.97]"
          >
            Regenerate Output
          </button>
          <button 
            onClick={copyToClipboard}
            className={`w-full py-2.5 rounded font-bold text-[11px] border uppercase tracking-widest transition-all flex items-center justify-center gap-2 ${
              copied ? 'bg-emerald-600 border-emerald-500 text-white' : 'bg-slate-800 hover:bg-slate-700 text-slate-400 border-slate-700'
            }`}
          >
            {copied ? <Check size={14} /> : <X size={14} className="rotate-45" />}
            {copied ? 'Result Copied' : 'Copy Output'}
          </button>
        </div>

        <div className="mt-6">
          <div className="p-3 bg-slate-800/80 rounded border border-slate-700">
            <div className="text-[9px] text-slate-500 mb-2 font-mono uppercase border-b border-slate-700 pb-1">Telemetry Status</div>
            <div className="flex justify-between items-end gap-2">
              <div className="flex flex-col">
                 <span className="text-[9px] text-slate-500 uppercase">Process ID</span>
                 <span className="text-[10px] text-indigo-400 font-mono tracking-tighter">#WEIGHT-721-X</span>
              </div>
              <div className="flex flex-col items-end">
                 <span className="text-[9px] text-slate-500 uppercase">Connection</span>
                 <span className={`text-[10px] font-mono tracking-tighter ${isOffline ? 'text-red-500 animate-pulse' : 'text-emerald-500'}`}>
                   {isOffline ? 'OFFLINE' : 'STABLE'}
                 </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

