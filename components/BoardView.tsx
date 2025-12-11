import React, { useState, useMemo, useEffect, useRef } from 'react';
import { Task, Product } from '../types';
import { 
  format, 
  startOfWeek, 
  endOfWeek, 
  isWithinInterval, 
  parseISO, 
  addWeeks, 
  subWeeks, 
  addMonths, 
  subMonths, 
  startOfMonth, 
  endOfMonth, 
  startOfYear,
  endOfYear,
  addYears,
  subYears,
  isBefore, 
  eachDayOfInterval, 
  isSameDay, 
  addDays, 
  isSameMonth 
} from 'date-fns';
import { zhCN, enUS } from 'date-fns/locale';
import { useLanguage } from '../contexts/LanguageContext';
import { ChevronLeft, ChevronRight, Calendar, PieChart, AlertCircle, Clock, X } from 'lucide-react';

// --- Helper: Mini Calendar for Date Picker ---
const MiniDatePicker: React.FC<{ 
  currentDate: Date; 
  onChange: (date: Date) => void; 
  onClose: () => void;
  locale: any 
}> = ({ currentDate, onChange, onClose, locale }) => {
  const [viewDate, setViewDate] = useState(currentDate);
  const monthStart = startOfMonth(viewDate);
  const startDate = startOfWeek(monthStart, { locale });
  const endDate = endOfWeek(endOfMonth(viewDate), { locale });
  const dateFormat = "d";
  
  const rows = [];
  let days = [];
  let day = startDate;
  let formattedDate = "";

  const nextMonth = () => setViewDate(addMonths(viewDate, 1));
  const prevMonth = () => setViewDate(subMonths(viewDate, 1));

  while (day <= endDate) {
    for (let i = 0; i < 7; i++) {
      formattedDate = format(day, dateFormat);
      const cloneDay = day;
      const isSelected = isSameDay(day, currentDate);
      const isCurrentMonth = isSameMonth(day, monthStart);

      days.push(
        <button
          key={day.toString()}
          onClick={() => { onChange(cloneDay); onClose(); }}
          className={`w-8 h-8 flex items-center justify-center rounded-full text-xs font-medium transition-colors
            ${isSelected ? 'bg-indigo-600 text-white' : ''}
            ${!isSelected && isCurrentMonth ? 'text-gray-700 hover:bg-gray-100' : ''}
            ${!isSelected && !isCurrentMonth ? 'text-gray-300' : ''}
          `}
        >
          {formattedDate}
        </button>
      );
      day = addDays(day, 1);
    }
    rows.push(<div className="flex justify-between mb-1" key={day.toString()}>{days}</div>);
    days = [];
  }

  return (
    <div className="absolute top-full left-1/2 transform -translate-x-1/2 mt-2 bg-white rounded-xl shadow-xl border border-gray-200 p-4 z-50 w-64 animate-in fade-in zoom-in-95 duration-200">
      <div className="flex justify-between items-center mb-4">
        <button onClick={prevMonth} className="p-1 hover:bg-gray-100 rounded-full"><ChevronLeft className="w-4 h-4" /></button>
        <span className="text-sm font-bold text-gray-800">{format(viewDate, 'MMMM yyyy', { locale })}</span>
        <button onClick={nextMonth} className="p-1 hover:bg-gray-100 rounded-full"><ChevronRight className="w-4 h-4" /></button>
      </div>
      <div className="flex justify-between mb-2">
        {['Su','Mo','Tu','We','Th','Fr','Sa'].map(d => (
            <span key={d} className="w-8 text-center text-xs font-bold text-gray-400">{d}</span>
        ))}
      </div>
      <div>{rows}</div>
      <div className="mt-2 pt-2 border-t border-gray-100 text-center">
          <button onClick={onClose} className="text-xs text-gray-500 hover:text-gray-800">Close</button>
      </div>
    </div>
  );
};

// --- Helper for Charts ---
const ChartPie: React.FC<{ data: { label: string; value: number; color: string }[]; title: string }> = ({ data, title }) => {
  const total = data.reduce((acc, cur) => acc + cur.value, 0);
  let currentAngle = 0;

  if (total === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-64 bg-white rounded-xl border border-gray-100 p-4">
        <h4 className="text-sm font-semibold text-gray-500 mb-4">{title}</h4>
        <div className="w-32 h-32 rounded-full border-4 border-gray-100 flex items-center justify-center text-gray-300 text-xs">
          No Data
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-white rounded-xl border border-gray-200 shadow-sm p-5">
      <h4 className="text-sm font-bold text-gray-800 mb-6 flex items-center">
         <PieChart className="w-4 h-4 mr-2 text-indigo-500" />
         {title}
      </h4>
      <div className="flex items-center justify-center space-x-8">
        {/* CSS Conic Gradient Pie Chart */}
        <div 
          className="w-40 h-40 rounded-full flex-shrink-0 relative shadow-inner"
          style={{
            background: `conic-gradient(${data.map(item => {
              const start = currentAngle;
              const angle = (item.value / total) * 360;
              currentAngle += angle;
              return `${item.color} ${start}deg ${currentAngle}deg`;
            }).join(', ')})`
          }}
        >
            <div className="absolute inset-0 m-auto w-24 h-24 bg-white rounded-full flex items-center justify-center shadow-sm">
                <div className="text-center">
                    <span className="block text-xl font-bold text-gray-800">{total.toFixed(1)}</span>
                    <span className="text-[10px] text-gray-500 uppercase font-medium">Hours</span>
                </div>
            </div>
        </div>

        {/* Legend */}
        <div className="flex-1 space-y-2 max-h-48 overflow-y-auto custom-scrollbar">
          {data.map((item, idx) => (
            <div key={idx} className="flex items-center justify-between text-xs">
              <div className="flex items-center">
                <div className="w-3 h-3 rounded-full mr-2 shadow-sm" style={{ backgroundColor: item.color }}></div>
                <span className="text-gray-600 font-medium truncate max-w-[100px]">{item.label}</span>
              </div>
              <span className="font-bold text-gray-700 ml-2">{Math.round((item.value / total) * 100)}%</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// --- Task Card Component (Read Only / Log Style) ---
const TaskCard: React.FC<{ task: Task; products: Product[] }> = ({ task, products }) => {
    const { t } = useLanguage();
    const productName = task.productId ? products.find(p => p.id === task.productId)?.name : null;

    return (
        <div className="bg-white p-3 rounded-lg shadow-sm border border-gray-200 mb-2 hover:shadow-md transition-shadow">
          <div className="flex items-start justify-between">
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
                    {task.startTime ? (
                    <span className="text-[10px] font-mono text-gray-500 bg-gray-100 px-1.5 py-0.5 rounded">
                        {task.startTime}
                    </span>
                    ) : (
                      task.manHours && (
                        <span className="text-[10px] font-mono text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded">
                           {task.manHours}h
                        </span>
                      )
                    )}
                    
                    {task.category === 'Work' && task.workSubCategory && (
                        <span className="text-[10px] uppercase font-bold tracking-wider text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded border border-indigo-100 truncate max-w-[120px]">
                        {t(`categories.${task.workSubCategory}`)}
                        </span>
                    )}
                    {productName && (
                        <span className="text-[10px] font-bold text-pink-600 bg-pink-50 px-1.5 py-0.5 rounded border border-pink-100 truncate max-w-[100px]">
                        {productName}
                        </span>
                    )}
                </div>
                <h4 className="text-sm font-medium text-gray-800 leading-tight">
                    {task.title}
                </h4>
              </div>
          </div>
        </div>
    );
};


interface BoardViewProps {
  tasks: Task[];
  products: Product[];
  onToggleTask: (taskId: string) => void;
}

export const BoardView: React.FC<BoardViewProps> = ({ tasks, products, onToggleTask }) => {
  const { t, language } = useLanguage();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [mode, setMode] = useState<'week' | 'month' | 'year'>('week');
  const [showDatePicker, setShowDatePicker] = useState(false);
  
  // Close date picker when clicking outside
  const datePickerRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (datePickerRef.current && !datePickerRef.current.contains(event.target as Node)) {
        setShowDatePicker(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const locale = language === 'zh' ? zhCN : enUS;

  // Date Range Logic
  const rangeStart = useMemo(() => {
    if (mode === 'week') return startOfWeek(currentDate, { locale });
    if (mode === 'month') return startOfMonth(currentDate);
    return startOfYear(currentDate);
  }, [mode, currentDate, locale]);

  const rangeEnd = useMemo(() => {
    if (mode === 'week') return endOfWeek(currentDate, { locale });
    if (mode === 'month') return endOfMonth(currentDate);
    return endOfYear(currentDate);
  }, [mode, currentDate, locale]);

  const next = () => {
    if (mode === 'week') setCurrentDate(addWeeks(currentDate, 1));
    else if (mode === 'month') setCurrentDate(addMonths(currentDate, 1));
    else setCurrentDate(addYears(currentDate, 1));
  };

  const prev = () => {
    if (mode === 'week') setCurrentDate(subWeeks(currentDate, 1));
    else if (mode === 'month') setCurrentDate(subMonths(currentDate, 1));
    else setCurrentDate(subYears(currentDate, 1));
  };

  // Filter Tasks by Range
  const rangeTasks = useMemo(() => {
    return tasks.filter(task => {
        const taskDate = parseISO(task.date);
        return isWithinInterval(taskDate, { start: rangeStart, end: rangeEnd });
    });
  }, [tasks, rangeStart, rangeEnd]);

  // --- Statistics Logic ---
  const stats = useMemo(() => {
     const typeStats: Record<string, number> = {};
     const productStats: Record<string, number> = {};

     rangeTasks.forEach(task => {
         if (task.category !== 'Work') return;

         // Calculate Duration
         let duration = 0;
         if (task.manHours) {
             duration = task.manHours;
         } else if (task.startTime && task.endTime) {
            const [startH, startM] = task.startTime.split(':').map(Number);
            const [endH, endM] = task.endTime.split(':').map(Number);
            const diff = (endH * 60 + endM) - (startH * 60 + startM);
            if (diff > 0) duration = diff / 60;
         }

         // Add to Type Stats (SubCategory)
         if (task.workSubCategory) {
             typeStats[task.workSubCategory] = (typeStats[task.workSubCategory] || 0) + duration;
         }

         if (task.productId) {
             productStats[task.productId] = (productStats[task.productId] || 0) + duration;
         }
     });

     // Format for Chart
     const typeData = Object.entries(typeStats).map(([key, value]) => ({
         label: t(`categories.${key}`),
         value,
         color: getTypeColor(key)
     })).sort((a,b) => b.value - a.value);

     const productData = Object.entries(productStats).map(([id, value]) => {
         const prod = products.find(p => p.id === id);
         return {
             label: prod ? prod.name : 'Unknown',
             value,
             color: prod ? prod.color : '#cbd5e1'
         };
     }).sort((a,b) => b.value - a.value);

     return { typeData, productData };
  }, [rangeTasks, products, t]);

  // Weekly Grid Data
  const weekDays = useMemo(() => {
    if (mode !== 'week') return [];
    return eachDayOfInterval({ start: rangeStart, end: rangeEnd });
  }, [rangeStart, rangeEnd, mode]);

  return (
    <div className="flex-1 overflow-hidden flex flex-col h-full space-y-4">
      
      {/* 1. Top Controls */}
      <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4 flex-shrink-0 relative z-20">
        
        <div className="flex bg-gray-100 p-1 rounded-lg">
           <button 
             onClick={() => setMode('week')}
             className={`px-3 py-1.5 text-sm font-medium rounded-md transition-all ${mode === 'week' ? 'bg-white shadow-sm text-indigo-600' : 'text-gray-500 hover:text-gray-700'}`}
           >
             Weekly
           </button>
           <button 
             onClick={() => setMode('month')}
             className={`px-3 py-1.5 text-sm font-medium rounded-md transition-all ${mode === 'month' ? 'bg-white shadow-sm text-indigo-600' : 'text-gray-500 hover:text-gray-700'}`}
           >
             Monthly
           </button>
           <button 
             onClick={() => setMode('year')}
             className={`px-3 py-1.5 text-sm font-medium rounded-md transition-all ${mode === 'year' ? 'bg-white shadow-sm text-indigo-600' : 'text-gray-500 hover:text-gray-700'}`}
           >
             Yearly
           </button>
        </div>

        <div className="flex items-center space-x-2 bg-gray-50 rounded-lg p-1 border border-gray-200" ref={datePickerRef}>
          <button onClick={prev} className="p-1.5 hover:bg-white rounded-md shadow-sm transition-all text-gray-600">
            <ChevronLeft className="w-4 h-4" />
          </button>
          
          <div className="relative">
            <button 
              onClick={() => setShowDatePicker(!showDatePicker)}
              className="text-sm font-bold text-gray-700 px-3 min-w-[180px] text-center hover:bg-gray-100 rounded-md py-1 transition-colors flex items-center justify-center"
            >
              <Calendar className="w-4 h-4 mr-2 text-indigo-500" />
              {mode === 'week' 
                 ? `${format(rangeStart, 'MMM d')} - ${format(rangeEnd, 'MMM d, yyyy')}`
                 : mode === 'month'
                   ? format(rangeStart, 'MMMM yyyy')
                   : format(rangeStart, 'yyyy')
              }
            </button>
            
            {showDatePicker && (
              <MiniDatePicker 
                 currentDate={currentDate} 
                 onChange={setCurrentDate} 
                 onClose={() => setShowDatePicker(false)}
                 locale={locale}
              />
            )}
          </div>

          <button onClick={next} className="p-1.5 hover:bg-white rounded-md shadow-sm transition-all text-gray-600">
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 2. Charts Area (Fixed) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 h-72 flex-shrink-0">
          <ChartPie data={stats.typeData} title="Work Type Distribution" />
          <ChartPie data={stats.productData} title="Product Investment" />
      </div>

      {/* 3. Task Lists (Only for Weekly View - By Date Columns) */}
      {mode === 'week' && (
        <div className="flex-1 overflow-x-auto overflow-y-hidden bg-gray-50 rounded-xl border border-gray-200">
           <div className="flex h-full min-w-[1400px] divide-x divide-gray-200">
              {weekDays.map(day => {
                const dayTasks = rangeTasks.filter(t => isSameDay(parseISO(t.date), day));
                const isTodayDate = isSameDay(day, new Date());

                return (
                  <div key={day.toString()} className={`flex-1 flex flex-col min-w-[200px] ${isTodayDate ? 'bg-indigo-50/30' : 'bg-white'}`}>
                    {/* Column Header */}
                    <div className={`p-3 border-b border-gray-100 flex items-center justify-between ${isTodayDate ? 'bg-indigo-50' : 'bg-gray-50/50'}`}>
                        <div className="flex flex-col">
                           <span className={`text-xs font-semibold uppercase ${isTodayDate ? 'text-indigo-600' : 'text-gray-500'}`}>
                             {format(day, 'EEEE', { locale })}
                           </span>
                           <span className={`text-sm font-bold ${isTodayDate ? 'text-indigo-700' : 'text-gray-800'}`}>
                             {format(day, 'MMM d')}
                           </span>
                        </div>
                        <span className={`text-xs px-2 py-0.5 rounded-full font-bold ${dayTasks.length > 0 ? 'bg-gray-200 text-gray-700' : 'bg-gray-100 text-gray-300'}`}>
                          {dayTasks.length}
                        </span>
                    </div>

                    {/* Task List */}
                    <div className="flex-1 overflow-y-auto p-3 custom-scrollbar">
                        {dayTasks.map(task => (
                          <TaskCard key={task.id} task={task} products={products} />
                        ))}
                        {dayTasks.length === 0 && (
                          <div className="h-full flex flex-col items-center justify-center text-gray-300 opacity-50">
                             <div className="w-1 h-1 bg-gray-300 rounded-full mb-1"></div>
                             <div className="w-1 h-1 bg-gray-300 rounded-full mb-1"></div>
                             <div className="w-1 h-1 bg-gray-300 rounded-full"></div>
                          </div>
                        )}
                    </div>
                  </div>
                );
              })}
           </div>
        </div>
      )}
    </div>
  );
};

// Helper color function
function getTypeColor(type: string): string {
    const colors: Record<string, string> = {
        'New Project': '#6366f1', // Indigo
        'Maintenance': '#3b82f6', // Blue
        'Research': '#8b5cf6',    // Violet
        'Meeting': '#10b981',     // Emerald
        'Assistance': '#f59e0b',  // Amber
        'NRE Customization': '#ec4899' // Pink
    };
    return colors[type] || '#94a3b8';
}
