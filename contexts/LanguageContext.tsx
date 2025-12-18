import React, { createContext, useContext, useState, ReactNode } from 'react';
import { Language } from '../types';

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => any;
}

const translations = {
  en: {
    appTitle: 'TaskFlow',
    calendarView: 'Calendar',
    boardView: 'Board',
    work: 'Work',
    life: 'Life',
    today: 'Today',
    newTask: 'New Action Item',
    editTask: 'Edit Action Item',
    workType: 'Work Type',
    start: 'Start',
    end: 'End',
    deadline: 'Deadline',
    manHours: 'Man-Hours (h)',
    dailyCapacity: 'Daily Capacity',
    titlePlaceholder: 'What needs to be done?',
    descPlaceholder: 'Description (Markdown supported)',
    cancel: 'Cancel',
    addTask: 'Add Task',
    save: 'Save Changes',
    timeline: 'Timeline',
    add: 'Add',
    addItem: '+ Add Action Item',
    noTasks: 'No action items yet.',
    planDay: 'Select a day to plan.',
    aiAssistant: 'AI Assistant',
    analyze: 'Analyze Day',
    analyzing: 'Analyzing your schedule...',
    analysisError: 'Could not generate analysis.',
    write: 'Write',
    preview: 'Preview',
    exportData: 'Export Data',
    importData: 'Import Data',
    dataLoaded: 'Data imported successfully.',
    dataError: 'Invalid data file.',
    categories: {
      'New Project': 'New Project',
      'Maintenance': 'Maintenance',
      'Research': 'Research',
      'Meeting': 'Meeting',
      'Assistance': 'Assistance',
      'NRE Customization': 'NRE Customization'
    },
    days: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    more: 'more',
    board: {
      pending: 'Pending',
      completed: 'Completed',
      overdue: 'Overdue',
      thisWeek: 'This Week',
      prevWeek: 'Previous',
      nextWeek: 'Next',
      allTasks: 'All Tasks',
      filterStatus: 'Status',
      showAll: 'Show All',
      onlyPending: 'Unfinished Only',
      onlyCompleted: 'Completed Only'
    }
  },
  zh: {
    appTitle: 'TaskFlow',
    calendarView: '日历视图',
    boardView: '看板视图',
    work: '工作',
    life: '生活',
    today: '今天',
    newTask: '新增行动项',
    editTask: '编辑行动项',
    workType: '工作内容',
    start: '开始时间',
    end: '结束时间',
    deadline: '最迟完成时间',
    manHours: '工时 (小时)',
    dailyCapacity: '今日工时饱和度',
    titlePlaceholder: '请输入事项标题',
    descPlaceholder: '备注信息（支持 Markdown）',
    cancel: '取消',
    addTask: '添加任务',
    save: '保存修改',
    timeline: '任务列表',
    add: '新增',
    addItem: '+ 新增行动项',
    noTasks: '暂无行动项',
    planDay: '选择左侧日期开始规划',
    aiAssistant: 'AI 助手',
    analyze: '分析日程',
    analyzing: '正在分析您的日程...',
    analysisError: '无法生成分析结果。',
    write: '编辑',
    preview: '预览',
    exportData: '导出数据 (JSON)',
    importData: '导入数据 (JSON)',
    dataLoaded: '数据导入成功。',
    dataError: '无效的数据文件。',
    categories: {
      'New Project': '新项目',
      'Maintenance': '维护任务',
      'Research': '预研任务',
      'Meeting': '会议',
      'Assistance': '项目协助',
      'NRE Customization': 'NRE定制'
    },
    days: ['周日', '周一', '周二', '周三', '周四', '周五', '周六'],
    more: '更多',
    board: {
      pending: '待办事项',
      completed: '已完成',
      overdue: '已逾期',
      thisWeek: '本周',
      prevWeek: '上周',
      nextWeek: '下周',
      allTasks: '所有任务',
      filterStatus: '状态筛选',
      showAll: '全部显示',
      onlyPending: '仅显示未完成',
      onlyCompleted: '仅显示已完成'
    }
  }
};

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const LanguageProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [language, setLanguage] = useState<Language>('zh');

  const t = (key: string) => {
    const keys = key.split('.');
    let value: any = translations[language];
    for (const k of keys) {
      if (value && value[k]) {
        value = value[k];
      } else {
        return key;
      }
    }
    return value;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};
