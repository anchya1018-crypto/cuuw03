import type { ComponentType } from 'react';

export interface LabToolDefinition {
  /** 唯一識別碼，會用於網址 hash（例如 #/tool/dilution-calculator） */
  id: string;
  /** 工具中文名稱 */
  name: string;
  /** 英文副標題或常用簡稱 */
  englishSubtitle: string;
  /** 工具分類（例如：溶液配製、儀器分析、數據彙整） */
  category: string;
  /** 首頁卡片上的簡短說明 */
  description: string;
  /** 顯示在卡片與標題旁的圖示 */
  icon: ComponentType<{ size?: number }>;
  /** 工具主元件 */
  component: ComponentType;
}
