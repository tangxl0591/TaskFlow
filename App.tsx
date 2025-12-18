import React, { useState, useEffect, useRef } from 'react';
import { 
  format, 
  startOfMonth, 
  endOfMonth, 
  startOfWeek, 
  endOfWeek, 
  addDays, 
  isSameMonth, 
  isSameDay, 
  isToday,
  addMonths,
  subMonths,
  parseISO,
  isValid
} from 'date-fns';
import { zhCN, enUS } from 'date-fns/locale';
import { ChevronLeft, ChevronRight, LayoutGrid, Calendar as CalendarIcon, Languages, Kanban, Download, Upload, Database } from 'lucide-react';
import { Task, Product } from './types';
import { DayPanel } from './components/DayPanel';
import { BoardView } from './components/BoardView';
import { useLanguage } from './contexts/LanguageContext';
import { loadData, saveData } from './services/storageService';

const App: React.FC = () => {
  const { language, setLanguage, t } = useLanguage();
  
  // State
  const [viewMode, setViewMode] = useState<'calendar' | 'board'>('calendar');
  const [currentMonth, setCurrentMonth] = useState(new Date());
  
  // Default selected date to today for the right panel
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  
  // Initialize state directly from File System (Synchronous load ensures no empty flash)
  const [initialLoad] = useState(() => loadData());

  const [tasks, setTasks] = useState<Task[]>(initialLoad.tasks);
  const [products, setProducts] = useState<Product[]>(initialLoad.products);

  // Determine if we are running in Electron to show/hide file path info
  const isElectron = !!(window as any).require;

  // Effects
  // Save to File System whenever tasks or products change
  // We use a ref to skip the very first render if needed, but since we load synchronously, it's safe.
  useEffect(() => {
    saveData({ tasks, products });
  }, [tasks, products]);

  // Calendar Logic
  const locale = language === 'zh' ? zhCN : enUS;
  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(monthStart);
  const startDate = startOfWeek(monthStart, { locale });
  const endDate = endOfWeek(monthEnd, { locale });

  const dateFormat = "d";
  const rows = [];
  let days = [];
  let day = startDate;
  let formattedDate = "";

  // Helper to safely check same day
  const isTaskOnDay = (task: Task, targetDate: Date) => {
    if (!task.date) return false;
    const taskDate = parseISO(task.date);
    return isValid(taskDate) && isSameDay(taskDate, targetDate);
  };

  // Handlers
  const handleAddTask = (newTask: Omit<Task, 'id' | 'completed'>) => {
    const task: Task = {
      ...newTask,
      id: crypto.randomUUID(),
      completed: false,
    };
    setTasks([...tasks, task]);
  };

  const handleUpdateTask = (updatedTask: Task) => {
    setTasks(tasks.map(t => t.id === updatedTask.id ? updatedTask : t));
  };

  const handleToggleTask = (id: string) => {
    setTasks(tasks.map(t => t.id === id ? { ...t, completed: !t.completed } : t));
  };

  const handleDeleteTask = (id: string) => {
    setTasks(tasks.filter(t => t.id !== id));
  };

  const handleAddProduct = (name: string) => {
    const newProduct: Product = {
      id: crypto.randomUUID(),
      name,
      color: `#${Math.floor(Math.random()*16777215).toString(16).padStart(6, '0')}` // Random color
    };
    setProducts([...products, newProduct]);
  };

  const handleDeleteProduct = (id: string) => {
    setProducts(products.filter(p => p.id !== id));
  };

  // --- Data Storage: JSON Export ---
  const handleExportData = () => {
    const data = { 
      version: "1.0",
      timestamp: new Date().toISOString(),
      tasks, 
      products 
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `taskflow_backup_${format(new Date(), 'yyyy-MM-dd_HHmm')}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // --- Data Storage: JSON Import ---
  const handleImportData = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!window.confirm(language === 'zh' ? '导入将覆盖当前所有数据，确定继续吗？' : 'Importing will overwrite current data. Continue?')) {
      event.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const content = e.target?.result as string;
        const data = JSON.parse(content);
        
        // Basic validation
        if (Array.isArray(data.tasks) && Array.isArray(data.products)) {
          setTasks(data.tasks);
          setProducts(data.products);
          alert(t('dataLoaded'));
        } else {
          throw new Error("Invalid structure");
        }
      } catch (err) {
        console.error(err);
        alert(t('dataError'));
      }
    };
    reader.readAsText(file);
    // Reset input so same file can be selected again
    event.target.value = '';
  };

  const nextMonth = () => setCurrentMonth(addMonths(currentMonth, 1));
  const prevMonth = () => setCurrentMonth(subMonths(currentMonth, 1));

  // Render Calendar Cells
  while (day <= endDate) {
    for (let i = 0; i < 7; i++) {
      formattedDate = format(day, dateFormat);
      const cloneDay = day;
      const dayTasks = tasks.filter(t => isTaskOnDay(t, day));
      const isSelected = isSameDay(day, selectedDate);

      days.push(
        <div
          key={day.toString()}
          className={`relative h-24 sm:h-32 border border-gray-100 p-2 transition-all cursor-pointer group hover:bg-indigo-50/30 ${
            !isSameMonth(day, monthStart) ? "text-gray-300 bg-gray-50/30" : "bg-white text-gray-700"
          } ${isToday(day) ? "bg-indigo-50/50" : ""} ${isSelected ? "ring-2 ring-indigo-500 z-10" : ""}`}
          onClick={() => setSelectedDate(cloneDay)}
        >
          {/* Day Number */}
          <div className="flex justify-between items-start">
            <span className={`text-sm font-semibold w-7 h-7 flex items-center justify-center rounded-full ${
              isToday(day) ? "bg-indigo-600 text-white shadow-md" : ""
            }`}>
              {formattedDate}
            </span>
            {dayTasks.length > 0 && (
               <span className="text-[10px] font-bold text-gray-400 bg-gray-100 px-1.5 rounded-full">
                 {dayTasks.length}
               </span>
            )}
          </div>

          {/* Mini Task Indicators */}
          <div className="mt-2 space-y-1 overflow-hidden">
             {dayTasks.slice(0, 3).map((task, idx) => (
                <div key={idx} className="flex items-center text-xs truncate">
                  <div className={`w-1.5 h-1.5 rounded-full mr-1.5 flex-shrink-0 ${
                    task.category === 'Work' ? 'bg-indigo-500' : 'bg-emerald-500'
                  }`} />
                  <span className={`truncate ${task.completed ? 'line-through text-gray-300' : 'text-gray-600'}`}>
                    {task.title}
                  </span>
                </div>
             ))}
             {dayTasks.length > 3 && (
               <div className="text-[10px] text-gray-400 pl-3">
                 + {dayTasks.length - 3} {t('more')}
               </div>
             )}
          </div>
        </div>
      );
      day = addDays(day, 1);
    }
    rows.push(
      <div className="grid grid-cols-7" key={day.toString()}>
        {days}
      </div>
    );
    days = [];
  }

  // Weekday Headers
  const weekDayHeaders = t('days').map((dayName: string) => (
    <div key={dayName} className="py-3 text-center text-xs font-semibold text-gray-500 uppercase tracking-wider">
      {dayName}
    </div>
  ));

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col overflow-hidden">
      {/* Navbar */}
      <nav className="bg-white border-b border-gray-200 sticky top-0 z-20 shadow-sm flex-shrink-0">
        <div className="max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <div className="bg-indigo-600 p-2 rounded-lg mr-3">
                 <LayoutGrid className="w-5 h-5 text-white" />
              </div>
              <h1 className="text-xl font-bold text-gray-900 tracking-tight">{t('appTitle')}</h1>
              {isElectron && (
                <span className="ml-3 text-xs text-gray-400 border border-gray-200 rounded px-1.5 py-0.5 hidden md:inline-block" title="Data stored locally">
                  Local Mode
                </span>
              )}
            </div>
            <div className="flex items-center space-x-2 sm:space-x-4">
               
               {/* View Toggles */}
               <div className="flex bg-gray-100 p-1 rounded-lg">
                  <button
                    onClick={() => setViewMode('calendar')}
                    className={`p-2 rounded-md transition-all ${viewMode === 'calendar' ? 'bg-white shadow-sm text-indigo-600' : 'text-gray-500 hover:text-gray-700'}`}
                    title={t('calendarView')}
                  >
                    <CalendarIcon className="w-5 h-5" />
                  </button>
                  <button
                    onClick={() => setViewMode('board')}
                    className={`p-2 rounded-md transition-all ${viewMode === 'board' ? 'bg-white shadow-sm text-indigo-600' : 'text-gray-500 hover:text-gray-700'}`}
                    title={t('boardView')}
                  >
                    <Kanban className="w-5 h-5" />
                  </button>
               </div>

               <div className="hidden md:flex items-center text-sm text-gray-500 space-x-4 ml-2">
                  <div className="flex items-center"><div className="w-2 h-2 rounded-full bg-indigo-500 mr-2"></div>{t('work')}</div>
                  <div className="flex items-center"><div className="w-2 h-2 rounded-full bg-emerald-500 mr-2"></div>{t('life')}</div>
               </div>

               {/* Data Management & Language */}
               <div className="flex items-center space-x-1 ml-2 border-l border-gray-200 pl-3">
                 <div className="hidden sm:flex items-center text-xs text-gray-400 mr-2 cursor-help" title="Data is auto-saved to disk">
                    <Database className="w-3 h-3 mr-1" /> JSON
                 </div>
                 <button 
                    onClick={handleExportData}
                    className="p-2 text-gray-500 hover:text-indigo-600 hover:bg-gray-100 rounded-lg transition-colors"
                    title={t('exportData')}
                 >
                    <Download className="w-5 h-5" />
                 </button>
                 <label 
                    className="p-2 text-gray-500 hover:text-indigo-600 hover:bg-gray-100 rounded-lg transition-colors cursor-pointer"
                    title={t('importData')}
                 >
                    <Upload className="w-5 h-5" />
                    <input type="file" hidden onChange={handleImportData} accept=".json" />
                 </label>
                 <button 
                    onClick={() => setLanguage(language === 'en' ? 'zh' : 'en')}
                    className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors flex items-center space-x-1"
                 >
                    <Languages className="w-5 h-5" />
                    <span className="text-sm font-medium hidden sm:inline">{language === 'en' ? 'EN' : '中'}</span>
                 </button>
               </div>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="flex-1 w-full flex flex-col overflow-hidden">
        
        {viewMode === 'calendar' ? (
          <div className="flex flex-col lg:flex-row h-full">
            {/* Left: Calendar Grid */}
            <div className="flex-1 flex flex-col p-4 lg:p-6 overflow-y-auto">
                {/* Calendar Header */}
                <div className="flex flex-col sm:flex-row items-center justify-between mb-6 bg-white p-4 rounded-2xl shadow-sm border border-gray-100 flex-shrink-0">
                <h2 className="text-2xl font-bold text-gray-800 flex items-center">
                    <CalendarIcon className="w-6 h-6 mr-3 text-indigo-500" />
                    {format(currentMonth, 'MMMM yyyy', { locale })}
                </h2>
                <div className="flex items-center space-x-2 mt-4 sm:mt-0">
                    <button onClick={prevMonth} className="p-2 hover:bg-gray-100 rounded-full text-gray-600 transition-colors border border-gray-200">
                    <ChevronLeft className="w-5 h-5" />
                    </button>
                    <button onClick={() => setCurrentMonth(new Date())} className="px-4 py-2 text-sm font-medium hover:bg-gray-100 rounded-lg text-gray-600 transition-colors border border-gray-200">
                    {t('today')}
                    </button>
                    <button onClick={nextMonth} className="p-2 hover:bg-gray-100 rounded-full text-gray-600 transition-colors border border-gray-200">
                    <ChevronRight className="w-5 h-5" />
                    </button>
                </div>
                </div>

                {/* Calendar Grid */}
                <div className="bg-white rounded-2xl shadow-lg border border-gray-200 overflow-hidden">
                {/* Weekday Headers */}
                <div className="grid grid-cols-7 border-b border-gray-200 bg-gray-50">
                    {weekDayHeaders}
                </div>
                {/* Days */}
                <div>{rows}</div>
                </div>
            </div>

            {/* Right: Task Panel (Split View) */}
            <div className="w-full lg:w-[400px] xl:w-[450px] flex-shrink-0 h-full border-l border-gray-200">
                 <DayPanel
                    date={selectedDate}
                    tasks={tasks.filter(t => isTaskOnDay(t, selectedDate))}
                    products={products}
                    onAddTask={handleAddTask}
                    onUpdateTask={handleUpdateTask}
                    onToggleTask={handleToggleTask}
                    onDeleteTask={handleDeleteTask}
                    onAddProduct={handleAddProduct}
                    onDeleteProduct={handleDeleteProduct}
                 />
            </div>
          </div>
        ) : (
          <div className="p-4 sm:p-6 h-full">
              <BoardView 
                tasks={tasks} 
                products={products}
                onToggleTask={handleToggleTask} 
              />
          </div>
        )}
      </main>
    </div>
  );
};

export default App;