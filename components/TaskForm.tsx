import React, { useState, useEffect } from 'react';
import { Task, Category, WorkSubCategory, WORK_SUB_CATEGORIES, Product } from '../types';
import { Plus, Briefcase, Coffee, Clock, Calendar, PenLine, Eye, Save, Timer, Box, X, Check, Trash2 } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

interface TaskFormProps {
  date: string;
  initialData?: Task;
  products: Product[];
  onAddTask: (task: Omit<Task, 'id' | 'completed'>) => void;
  onCancel: () => void;
  onAddProduct: (name: string) => void;
  onDeleteProduct: (id: string) => void;
}

export const TaskForm: React.FC<TaskFormProps> = ({ 
  date, 
  initialData, 
  products,
  onAddTask, 
  onCancel,
  onAddProduct,
  onDeleteProduct
}) => {
  const { t } = useLanguage();
  
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<Category>('Work');
  const [workSubCategory, setWorkSubCategory] = useState<WorkSubCategory>('New Project');
  
  // Product Selection
  const [selectedProductId, setSelectedProductId] = useState<string>('');
  const [isAddingProduct, setIsAddingProduct] = useState(false);
  const [newProductName, setNewProductName] = useState('');

  // Time for Meetings
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:00');
  
  // Man Hours for Work
  const [manHours, setManHours] = useState<number>(1);
  
  // Date for Life tasks (or generic fallback)
  const [lifeDate, setLifeDate] = useState(date);

  // Markdown Preview Mode
  const [isPreview, setIsPreview] = useState(true);

  // Load initial data if editing
  useEffect(() => {
    if (initialData) {
      setTitle(initialData.title);
      setDescription(initialData.description);
      setCategory(initialData.category);
      if (initialData.workSubCategory) {
        setWorkSubCategory(initialData.workSubCategory);
      }
      if (initialData.productId) setSelectedProductId(initialData.productId);
      if (initialData.startTime) setStartTime(initialData.startTime);
      if (initialData.endTime) setEndTime(initialData.endTime);
      if (initialData.manHours) setManHours(initialData.manHours);
      
      // For Life tasks, we allow changing the date, default to current selected date
      setLifeDate(initialData.date);
    } else {
      // Reset defaults when opening new form
      setLifeDate(date);
      // Auto select first product if available
      if (products.length > 0) {
        setSelectedProductId(products[0].id);
      } else {
        setSelectedProductId('');
      }
    }
  }, [initialData, date, products]);

  // Determine if this task type requires specific time slots
  const isMeeting = category === 'Work' && workSubCategory === 'Meeting';
  const isWorkTask = category === 'Work' && !isMeeting;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    const taskDate = category === 'Life' ? lifeDate : (initialData ? initialData.date : date);
    
    onAddTask({
      date: taskDate,
      title,
      description,
      category,
      workSubCategory: category === 'Work' ? workSubCategory : undefined,
      productId: isWorkTask ? selectedProductId : undefined,
      startTime: isMeeting ? startTime : undefined,
      endTime: isMeeting ? endTime : undefined,
      manHours: isWorkTask ? Number(manHours) : undefined
    });
  };

  const handleCreateProduct = () => {
    if (newProductName.trim()) {
      onAddProduct(newProductName.trim());
      setNewProductName('');
      setIsAddingProduct(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5 p-5 bg-white rounded-xl shadow-lg border border-gray-100 animate-fade-in">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-bold text-gray-900">{initialData ? t('editTask') : t('newTask')}</h3>
      </div>

      {/* Category Selection */}
      <div className="flex space-x-2">
        <button
          type="button"
          onClick={() => setCategory('Work')}
          className={`flex-1 flex items-center justify-center py-2.5 px-4 rounded-lg border transition-all duration-200 ${
            category === 'Work'
              ? 'bg-indigo-600 border-indigo-600 text-white font-medium shadow-md'
              : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
          }`}
        >
          <Briefcase className="w-4 h-4 mr-2" />
          {t('work')}
        </button>
        <button
          type="button"
          onClick={() => setCategory('Life')}
          className={`flex-1 flex items-center justify-center py-2.5 px-4 rounded-lg border transition-all duration-200 ${
            category === 'Life'
              ? 'bg-emerald-600 border-emerald-600 text-white font-medium shadow-md'
              : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
          }`}
        >
          <Coffee className="w-4 h-4 mr-2" />
          {t('life')}
        </button>
      </div>

      {/* Work Sub-Category */}
      {category === 'Work' && (
        <div className="space-y-2">
          <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">{t('workType')}</label>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {WORK_SUB_CATEGORIES.map((sub) => (
              <button
                key={sub}
                type="button"
                onClick={() => setWorkSubCategory(sub)}
                className={`text-xs py-2 px-2 rounded-lg border text-center truncate transition-colors ${
                  workSubCategory === sub
                    ? 'bg-indigo-50 text-indigo-700 border-indigo-200 font-semibold ring-1 ring-indigo-200'
                    : 'bg-white text-gray-600 border-gray-200 hover:border-indigo-300'
                }`}
              >
                {t(`categories.${sub}`)}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Product Selection (Only for Work Tasks, not Meetings) */}
      {isWorkTask && (
        <div className="space-y-2">
            <label className="text-xs font-bold text-gray-500 uppercase tracking-wider flex items-center">
              <Box className="w-3.5 h-3.5 mr-1.5" /> Product
            </label>
            <div className="flex items-center space-x-2">
              {isAddingProduct ? (
                 <div className="flex-1 flex items-center space-x-2">
                    <input 
                      type="text"
                      value={newProductName}
                      onChange={(e) => setNewProductName(e.target.value)}
                      placeholder="Product Name"
                      className="flex-1 p-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                      autoFocus
                    />
                    <button type="button" onClick={handleCreateProduct} className="p-2 bg-green-500 text-white rounded-lg hover:bg-green-600">
                      <Check className="w-4 h-4" />
                    </button>
                    <button type="button" onClick={() => setIsAddingProduct(false)} className="p-2 bg-gray-200 text-gray-600 rounded-lg hover:bg-gray-300">
                      <X className="w-4 h-4" />
                    </button>
                 </div>
              ) : (
                <>
                  <select 
                    value={selectedProductId}
                    onChange={(e) => {
                      if (e.target.value === 'ADD_NEW') {
                         setIsAddingProduct(true);
                      } else {
                         setSelectedProductId(e.target.value);
                      }
                    }}
                    className="flex-1 p-2.5 bg-white border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                  >
                     <option value="" disabled>-- Select Product --</option>
                     {products.map(p => (
                       <option key={p.id} value={p.id}>{p.name}</option>
                     ))}
                     <option value="ADD_NEW" className="text-indigo-600 font-medium">+ Create New Product...</option>
                  </select>
                  {/* Delete Button (Only if there are products and current one is selected) */}
                  {products.length > 0 && selectedProductId && (
                     <button 
                       type="button" 
                       onClick={() => onDeleteProduct(selectedProductId)}
                       className="p-2.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors border border-gray-200"
                       title="Delete Selected Product"
                     >
                       <Trash2 className="w-4 h-4" />
                     </button>
                  )}
                </>
              )}
            </div>
        </div>
      )}

      {/* Dynamic Fields: Time (Meeting) vs Man-Hours (Work) vs Date (Life) */}
      <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
        {isMeeting ? (
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-bold text-gray-500 uppercase tracking-wider flex items-center">
                <Clock className="w-3.5 h-3.5 mr-1.5" /> {t('start')}
              </label>
              <input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full p-2.5 bg-white text-gray-900 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none text-sm font-medium shadow-sm"
                required
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-gray-500 uppercase tracking-wider flex items-center">
                <Clock className="w-3.5 h-3.5 mr-1.5" /> {t('end')}
              </label>
              <input
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full p-2.5 bg-white text-gray-900 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none text-sm font-medium shadow-sm"
                required
              />
            </div>
          </div>
        ) : category === 'Work' ? (
           <div className="space-y-1">
            <label className="text-xs font-bold text-gray-500 uppercase tracking-wider flex items-center">
              <Timer className="w-3.5 h-3.5 mr-1.5" /> {t('manHours')}
            </label>
            <div className="flex items-center">
              <input
                type="number"
                value={manHours}
                onChange={(e) => setManHours(Number(e.target.value))}
                min="0.5"
                max="8"
                step="0.5"
                className="w-full p-2.5 bg-white text-gray-900 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none text-sm font-medium shadow-sm"
                required
              />
              <span className="ml-2 text-sm text-gray-500 font-medium">h</span>
            </div>
            <p className="text-xs text-gray-400 mt-1">Max 8 hours per day</p>
          </div>
        ) : (
          <div className="space-y-1">
            <label className="text-xs font-bold text-gray-500 uppercase tracking-wider flex items-center">
              <Calendar className="w-3.5 h-3.5 mr-1.5" /> {t('deadline')}
            </label>
            <input
              type="date"
              value={lifeDate}
              onChange={(e) => setLifeDate(e.target.value)}
              className="w-full p-2.5 bg-white text-gray-900 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none text-sm font-medium shadow-sm"
              required
            />
          </div>
        )}
      </div>

      {/* Task Details */}
      <div className="space-y-4">
        <div>
          <input
            type="text"
            placeholder={t('titlePlaceholder')}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full p-3 bg-white text-gray-900 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none font-medium shadow-sm placeholder-gray-400"
            required
          />
        </div>
        
        {/* Markdown Description */}
        <div className="border border-gray-300 rounded-lg overflow-hidden shadow-sm bg-white">
          <div className="flex items-center justify-end px-3 py-2 bg-gray-50 border-b border-gray-200">
             <div className="flex bg-gray-200 rounded-md p-0.5">
                <button
                  type="button"
                  onClick={() => setIsPreview(false)}
                  className={`flex items-center px-2 py-1 text-xs font-medium rounded ${!isPreview ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                >
                  <PenLine className="w-3 h-3 mr-1" />
                  {t('write')}
                </button>
                <button
                  type="button"
                  onClick={() => setIsPreview(true)}
                  className={`flex items-center px-2 py-1 text-xs font-medium rounded ${isPreview ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                >
                  <Eye className="w-3 h-3 mr-1" />
                  {t('preview')}
                </button>
             </div>
          </div>
          
          {isPreview ? (
            <div className="min-h-[120px] p-3 text-sm text-gray-800 prose prose-sm max-w-none bg-white">
               {description ? (
                 <ReactMarkdown remarkPlugins={[remarkGfm]}>{description}</ReactMarkdown>
               ) : (
                 <span className="text-gray-400 italic">{t('descPlaceholder')}</span>
               )}
            </div>
          ) : (
            <textarea
              placeholder={t('descPlaceholder')}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={5}
              className="w-full p-3 bg-white text-gray-900 focus:ring-0 focus:outline-none resize-none text-sm"
            />
          )}
        </div>
      </div>

      {/* Actions */}
      <div className="flex space-x-3 pt-2">
        <button
          type="button"
          onClick={onCancel}
          className="flex-1 py-2.5 px-4 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 font-medium transition-colors"
        >
          {t('cancel')}
        </button>
        <button
          type="submit"
          className="flex-1 py-2.5 px-4 bg-gray-900 text-white rounded-lg hover:bg-gray-800 font-medium flex items-center justify-center transition-colors shadow-lg shadow-gray-200"
        >
          {initialData ? <Save className="w-4 h-4 mr-2" /> : <Plus className="w-4 h-4 mr-2" />}
          {initialData ? t('save') : t('addTask')}
        </button>
      </div>
    </form>
  );
};