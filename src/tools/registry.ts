import { Beaker } from 'lucide-react';
import type { LabToolDefinition } from '../types/tool';
import { DilutionCalculatorTool } from './dilution-calculator';

/**
 * 【工具註冊表】
 * 之後每週新增一個小工具時：
 * 1. 在 src/tools/<工具名稱>/ 建立資料夾與元件
 * 2. 在下方 LAB_TOOLS 陣列新增一筆設定即可自動出現在首頁與導覽列
 */
export const LAB_TOOLS: LabToolDefinition[] = [
  {
    id: 'dilution-calculator',
    name: '溶液稀釋計算機',
    englishSubtitle: 'Dilution Calculator (C1V1 = C2V2)',
    category: '溶液配製',
    description:
      '支援跨單位（ppm / ppb / M / mM）單筆或批次稀釋換算，可從 Excel 貼上或匯入檔案，並自動檢查取樣量是否過低。',
    icon: Beaker,
    component: DilutionCalculatorTool,
  },
];

export function findToolById(id: string | null): LabToolDefinition | undefined {
  if (!id) return undefined;
  return LAB_TOOLS.find((tool) => tool.id === id);
}
