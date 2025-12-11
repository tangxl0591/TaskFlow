import React, { useState } from 'react';
import { format } from 'date-fns';
import { zhCN, enUS } from 'date-fns/locale';
import { Task, Product } from '../types';
import { TaskForm } from './TaskForm';
import { Trash2, CheckCircle2, Circle, Sparkles, BrainCircuit, Clock, Calendar, Pencil, Timer, Box } from 'lucide-react';
import { analyzeSchedule } from '../services/geminiService';
import { useLanguage } from '../contexts/LanguageContext';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

interface DayPanelProps {
  date: Date;
  tasks: Task[];
  products: Product[];
  onAddTask: (task: Omit<Task, 'id' | 'completed'>) => void;
  onUpdateTask?: (task: Task) => void;
  onToggleTask: (taskId: string) => void;
  onDeleteTask: (taskId: string) => void;
  onAddProduct: (name: string) => void;
  onDeleteProduct: (id: string) => void;
}

export const DayPanel: React.FC<DayPanelProps> = ({
  date,
  tasks,
  products,
  onAddTask,
  onUpdateTask,
  onToggleTask,
  onDeleteTask,
  onAddProduct,
  onDeleteProduct
}) => {
  const { t, language } = useLanguage();
  const [isAdding, setIsAdding] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [aiAnalysis, setAiAnalysis] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  // Calculate Total Man Hours for Work (Man-hours field OR Duration for meetings)
  const totalHours = tasks
    .filter(t => t.category === 'Work')
    .reduce((acc, curr) => {
      let duration = 0;
      if (curr.manHours) {
        duration = curr.manHours;
      } else if (curr.startTime && curr.endTime) {
         const [startH, startM] = curr.startTime.split(':').map(Number);
         const [endH, endM] = curr.endTime.split(':').map(Number);
         const diffInMinutes = (endH * 60 + endM) - (startH * 60 + startM);
         duration = diffInMinutes > 0 ? diffInMinutes / 60 : 0;
      }
      return acc + duration;
    }, 0);
  
  // Format total hours to avoid long decimals (e.g., 1.5, 2.25)
  const formattedTotalHours = Number(totalHours.toFixed(2));
  const capacityPercentage = Math.min((totalHours / 8) * 100, 100);

  // Sort tasks: Meetings by startTime, Others by creation (or potentially other criteria)
  const sortedTasks = [...tasks].sort((a, b) => {
    if (a.startTime && b.startTime) {
      return a.startTime.localeCompare(b.startTime);
    }
    if (a.startTime) return -1;
    if (b.startTime) return 1;
    return 0;
  });

  const handleAnalyze = async () => {
    setIsAnalyzing(true);
    const result = await analyzeSchedule(format(date, 'yyyy-MM-dd'), sortedTasks, language);
    setAiAnalysis(result);
    setIsAnalyzing(false);
  };

  const handleCloseForm = () => {
    setIsAdding(false);
    setEditingTask(null);
  };

  const handleSaveTask = (data: Omit<Task, 'id' | 'completed'>) => {
    if (editingTask && onUpdateTask) {
      // Update existing
      onUpdateTask({
        ...editingTask,
        ...data,
      });
    } else {
      // Add new
      onAddTask(data);
    }
    setAiAnalysis(null);
    handleCloseForm();
  };

  const getProductName = (id?: string) => {
    if (!id) return null;
    return products.find(p => p.id === id)?.name;
  };

  const locale = language === 'zh' ? zhCN : enUS;

  return (
    <div className="flex flex-col h-full bg-white border-l border-gray-200 shadow-xl overflow-hidden">
        {/* Header */}
        <div className="p-6 border-b border-gray-100 bg-white">
          <div className="flex items-center justify-between mb-4">
             <div>
               <h2 className="text-2xl font-bold text-gray-900">{format(date, 'EEEE', { locale })}</h2>
               <p className="text-gray-500">{format(date, 'yyyy-MM-dd', { locale })}</p>
             </div>
          </div>
          
          {/* Daily Capacity Bar */}
          <div className="space-y-1.5">
             <div className="flex justify-between text-xs font-semibold uppercase tracking-wider text-gray-500">
               <span>{t('dailyCapacity')}</span>
               <span className={formattedTotalHours > 8 ? 'text-red-500' : 'text-gray-700'}>{formattedTotalHours} / 8 h</span>
             </div>
             <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                <div 
                  className={`h-full rounded-full transition-all duration-500 ${
                     formattedTotalHours > 8 ? 'bg-red-500' : 'bg-indigo-500'
                  }`}
                  style={{ width: `${capacityPercentage}%` }}
                />
             </div>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-6 bg-gray-50">
          
          {/* AI Insights Section */}
          {!isAdding && !editingTask && sortedTasks.length > 0 && (
            <div className="bg-white rounded-xl p-4 border border-indigo-100 shadow-sm">
               <div className="flex items-center justify-between mb-2">
                 <div className="flex items-center text-indigo-700 font-semibold text-sm">
                    <BrainCircuit className="w-4 h-4 mr-2" />
                    <span>{t('aiAssistant')}</span>
                 </div>
                 {!aiAnalysis && !isAnalyzing && (
                   <button 
                     onClick={handleAnalyze}
                     className="text-xs bg-indigo-50 px-3 py-1.5 rounded-full text-indigo-600 font-medium hover:bg-indigo-100 transition-colors flex items-center"
                   >
                     <Sparkles className="w-3 h-3 mr-1" />
                     {t('analyze')}
                   </button>
                 )}
               </div>
               
               {isAnalyzing && (
                 <div className="flex items-center space-x-2 text-xs text-gray-500 animate-pulse">
                   <span>{t('analyzing')}</span>
                 </div>
               )}

               {aiAnalysis && (
                 <div className="text-sm text-gray-700 leading-relaxed mt-2">
                   {aiAnalysis}
                 </div>
               )}
            </div>
          )}

          {/* Form or List */}
          {isAdding || editingTask ? (
            <TaskForm 
              date={format(date, 'yyyy-MM-dd')}
              initialData={editingTask || undefined}
              products={products}
              onAddTask={handleSaveTask}
              onCancel={handleCloseForm}
              onAddProduct={onAddProduct}
              onDeleteProduct={onDeleteProduct}
            />
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-gray-700">{t('timeline')}</h3>
                <button
                  onClick={() => setIsAdding(true)}
                  className="text-sm text-indigo-600 font-medium hover:text-indigo-800"
                >
                  {t('addItem')}
                </button>
              </div>

              {sortedTasks.length === 0 ? (
                <div className="text-center py-12 text-gray-400">
                  <p>{t('noTasks')}</p>
                  <p className="text-sm mt-1">{t('planDay')}</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {sortedTasks.map((task) => (
                    <div 
                      key={task.id} 
                      className={`relative group bg-white rounded-xl p-4 shadow-sm border border-gray-100 hover:shadow-md transition-all ${task.completed ? 'opacity-60' : ''}`}
                    >
                        <div className="flex items-start justify-between">
                          <div className="flex-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-2 mb-2">
                               {/* Time or ManHours Badge */}
                               {task.startTime && task.endTime ? (
                                 <span className="flex items-center text-xs font-mono font-medium text-gray-500 bg-gray-50 px-2 py-1 rounded border border-gray-100">
                                   <Clock className="w-3 h-3 mr-1" />
                                   {task.startTime} - {task.endTime}
                                 </span>
                               ) : task.category === 'Work' ? (
                                 <span className="flex items-center text-xs font-medium text-indigo-600 bg-indigo-50 px-2 py-1 rounded border border-indigo-100">
                                    <Timer className="w-3 h-3 mr-1" />
                                    {task.manHours}h
                                 </span>
                               ) : (
                                <span className="flex items-center text-xs font-medium text-amber-600 bg-amber-50 px-2 py-1 rounded border border-amber-100">
                                    <Calendar className="w-3 h-3 mr-1" />
                                    {task.date}
                                 </span>
                               )}

                               {/* Category Badges */}
                               {task.category === 'Work' && task.workSubCategory && (
                                 <span className="text-[10px] uppercase font-bold tracking-wider text-gray-600 bg-gray-50 px-2 py-1 rounded border border-gray-100">
                                   {t(`categories.${task.workSubCategory}`)}
                                 </span>
                               )}
                               
                               {/* Product Badge */}
                               {task.category === 'Work' && task.productId && (
                                 <span className="flex items-center text-[10px] font-bold text-pink-600 bg-pink-50 px-2 py-1 rounded border border-pink-100 truncate max-w-[100px]">
                                   <Box className="w-2.5 h-2.5 mr-1" />
                                   {getProductName(task.productId)}
                                 </span>
                               )}

                               {task.category === 'Life' && (
                                 <span className="text-[10px] uppercase font-bold tracking-wider text-emerald-600 bg-emerald-50 px-2 py-1 rounded border border-emerald-100">
                                   {t('life')}
                                 </span>
                               )}
                            </div>
                            
                            <h4 className={`text-base font-semibold text-gray-800 ${task.completed ? 'line-through decoration-gray-400 text-gray-400' : ''}`}>
                              {task.title}
                            </h4>
                            
                            {task.description && (
                              <div className={`mt-2 text-sm text-gray-600 prose prose-sm max-w-none ${task.completed ? 'opacity-70' : ''}`}>
                                <ReactMarkdown remarkPlugins={[remarkGfm]}>{task.description}</ReactMarkdown>
                              </div>
                            )}
                          </div>
                          
                          <div className="flex items-center space-x-1 ml-3 flex-shrink-0">
                             <button
                               onClick={() => setEditingTask(task)}
                               className="p-1.5 text-gray-300 hover:text-indigo-500 hover:bg-indigo-50 rounded-full transition-colors opacity-0 group-hover:opacity-100"
                             >
                               <Pencil className="w-5 h-5" />
                             </button>
                             <button
                               onClick={() => onToggleTask(task.id)}
                               className={`p-1.5 rounded-full transition-colors ${
                                 task.completed ? 'text-green-600 hover:bg-green-50' : 'text-gray-300 hover:bg-gray-100'
                               }`}
                             >
                               {task.completed ? <CheckCircle2 className="w-6 h-6" /> : <Circle className="w-6 h-6" />}
                             </button>
                             <button
                               onClick={() => onDeleteTask(task.id)}
                               className="p-1.5 text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-full transition-colors opacity-0 group-hover:opacity-100"
                             >
                               <Trash2 className="w-5 h-5" />
                             </button>
                          </div>
                        </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
    </div>
  );
};
