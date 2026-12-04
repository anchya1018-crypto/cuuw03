import { Activity, BarChart3, Beaker, FolderKanban, LineChart, Scale } from 'lucide-react';
import type { LabToolDefinition } from '../types/tool';
import { CalibrationCurveTool } from './calibration-curve';
import { DilutionCalculatorTool } from './dilution-calculator';
import { MultiBatchMergeTool } from './merge';
import { QcChartTool } from './qc-chart';
import { DioxinTeqTool } from './teq';
import { UnitsConverterTool } from './units';

/**
 * 【工具註冊表】
 * 之後每週新增一個小工具時：
 * 1. 在 src/tools/<工具名稱>/ 建立資料夾與元件
 * 2. 在下方 LAB_TOOLS 陣列新增一筆設定即可自動出現在首頁與導覽列
 */
export const LAB_TOOLS: LabToolDefinition[] = [
  {
    id: 'qc-chart',
    name: 'QC 管制圖',
    englishSubtitle: 'QC Control Chart (Levey-Jennings)',
    category: '品管追蹤',
    description:
      '匯入 LCS 回收率長期紀錄，自動計算平均值、±2 SD / ±3 SD 管制界線，繪製管制圖並偵測失控與連續 7 點同側偏移。',
    icon: BarChart3,
    component: QcChartTool,
  },
  {
    id: 'teq',
    name: '戴奧辛 TEQ 計算機',
    englishSubtitle: 'Dioxin TEQ Calculator (WHO2005-TEF)',
    category: '毒性當量換算',
    description:
      '匯入 17 種戴奧辛同源物濃度，同步計算 Lower / Middle / Upper-bound 總毒性當量 (TEQ) 並檢查 ¹³C 內標回收率 QC。',
    icon: Activity,
    component: DioxinTeqTool,
  },
  {
    id: 'merge',
    name: '多批次結果彙整',
    englishSubtitle: 'Multi-Batch Result Merger',
    category: '數據彙整',
    description:
      '一次匯入多個批次檢測檔，自動相容不同表頭與農藥大小寫，依樣品編號彙整總表並篩出超過容許量清單（支援雙工作表 Excel 匯出）。',
    icon: FolderKanban,
    component: MultiBatchMergeTool,
  },
  {
    id: 'calibration-curve',
    name: 'ICP-MS 檢量線計算機',
    englishSubtitle: 'ICP-MS Calibration Curve Calculator',
    category: '儀器分析',
    description:
      '輸入標準品濃度與訊號計算斜率、截距與 R²，繪製檢量線圖表並換算未知樣品原始濃度（含稀釋倍數與超線性範圍警示）。',
    icon: LineChart,
    component: CalibrationCurveTool,
  },
  {
    id: 'units',
    name: '稀釋與單位換算',
    englishSubtitle: 'Dilution & Unit Converter',
    category: '數據換算',
    description:
      '匯入上機濃度 CSV / Excel，自動標準化單位並依水樣（mg/L）、土壤與食品（mg/kg）基質換算報告濃度與檢查缺漏異常。',
    icon: Scale,
    component: UnitsConverterTool,
  },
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
