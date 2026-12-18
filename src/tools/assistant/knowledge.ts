export interface KnowledgeEntry {
  id: string;
  toolId?: string;
  toolName?: string;
  title: string;
  keywords: string[];
  answer: string;
}

export interface AssistantReply {
  matched: boolean;
  entry: KnowledgeEntry | null;
  answer: string;
  relatedToolId?: string;
  relatedToolName?: string;
}

export const LAB_KNOWLEDGE_BASE: KnowledgeEntry[] = [
  {
    id: 'qc-chart-guide',
    toolId: 'qc-chart',
    toolName: 'QC 管制圖',
    title: 'QC 管制圖使用與欄位格式',
    keywords: [
      'qc',
      'lcs',
      '管制圖',
      'levey',
      'jennings',
      '2sd',
      '3sd',
      '標準差',
      '7點',
      '偏移',
      '回收率',
      '固定門檻',
    ],
    answer:
      '「QC 管制圖」支援欄位：Date、QC Sample、Element、Recovery (%)。系統會自動計算平均值 (CL)、±2 SD（警戒線，黃點）與 ±3 SD（管制線，紅點），並偵測「連續 7 點落在 CL 同側」的偏移趨勢。你也可以勾選「疊加固定門檻」（如 85%～115%）同步檢查。',
  },
  {
    id: 'teq-nd-guide',
    toolId: 'teq',
    toolName: '戴奧辛 TEQ 計算機',
    title: '戴奧辛 TEQ 計算與 ND 三種基準說明',
    keywords: [
      'teq',
      '戴奧辛',
      'dioxin',
      'tef',
      'who2005',
      'nd',
      'dl',
      'lower',
      'middle',
      'upper',
      '13c',
      '同源物',
    ],
    answer:
      '「戴奧辛 TEQ 計算機」內建 WHO2005-TEF 的 17 項同源物係數，公式為 TEQ = Σ(濃度 × TEF)。遇到 ND 時會同時列出三種基準：Lower-bound (ND=0)、Middle-bound (ND=0.5×DL)、Upper-bound (ND=1×DL)。¹³C 內標回收率預設檢查 40%～130%，超出會以黃色標記。',
  },
  {
    id: 'merge-batch-guide',
    toolId: 'merge',
    toolName: '多批次結果彙整',
    title: '多批次結果彙整與表頭相容說明',
    keywords: [
      '多批次',
      '彙整',
      '合併',
      '農藥',
      '容許量',
      '超標',
      'loq',
      '<loq',
      'sampleid',
      '化合物',
      '雙工作表',
    ],
    answer:
      '「多批次結果彙整」可一次選取多個 .csv / .xlsx 批次檔，會自動相容 Sample ID / SampleID、Matrix / 基質、Analyte / 化合物等不同寫法，並忽略農藥大小寫。數值為 <LOQ 時視為未超標；大於容許量才會列入「超過容許量清單」，匯出 Excel 時會分成「完整總表」與「超過容許量清單」兩個工作表。',
  },
  {
    id: 'calibration-guide',
    toolId: 'calibration-curve',
    toolName: 'ICP-MS 檢量線計算機',
    title: 'ICP-MS 檢量線計算與 R² 判定',
    keywords: [
      'icp-ms',
      'icpms',
      '檢量線',
      '回歸',
      '斜率',
      '截距',
      'r2',
      'r²',
      '原點',
      '線性範圍',
      '未知樣品',
    ],
    answer:
      '「ICP-MS 檢量線計算機」至少需輸入 2 個標準品濃度與訊號，可算出斜率 (m)、截距 (b) 與 R²（預設門檻 ≥ 0.999），也支援勾選「強制過原點」。未知樣品會依 (訊號 − b) / m × 稀釋倍數 換算原始濃度；若超過最高標準點或低於空白截距會顯示警示。',
  },
  {
    id: 'units-matrix-guide',
    toolId: 'units',
    toolName: '稀釋與單位換算',
    title: '水樣與固體（土壤／食品）單位換算差異',
    keywords: [
      '單位',
      '水樣',
      '土壤',
      '食品',
      'mg/l',
      'mg/kg',
      'ug/l',
      'ppb',
      'ppm',
      'ng/ml',
      '有效位數',
      '定容',
      '樣品重',
    ],
    answer:
      '「稀釋與單位換算」會自動統一 ug/L、µg/L、UG/L、ppb、ng/mL、mg/L、ppm 等寫法。水樣依「上機濃度 × 稀釋倍數」報 mg/L（或 µg/L）；土壤與食品則依「上機濃度(mg/L) × 稀釋倍數 × 定容體積(mL) ÷ 樣品重(g)」報 mg/kg（或 µg/kg）。遇到缺漏數值會標記異常，絕不當成 0 計算。',
  },
  {
    id: 'dilution-guide',
    toolId: 'dilution-calculator',
    toolName: '溶液稀釋計算機',
    title: '溶液稀釋計算機（C₁V₁ = C₂V₂）',
    keywords: [
      '稀釋',
      'c1v1',
      'c2v2',
      '母液',
      '溶劑',
      '序列稀釋',
      '1ul',
      '取樣量',
      'm',
      'mm',
    ],
    answer:
      '「溶液稀釋計算機」使用公式 C₁ × V₁ = C₂ × V₂ 算出應取母液體積 V₁ 與應補溶劑體積 (V₂ − V₁)，支援質量濃度（ppm/ppb）與莫耳濃度（M/mM/µM）各自跨單位換算。當 V₁ 小於 1 µL 時會提醒改採二階序列稀釋。',
  },
  {
    id: 'io-export-guide',
    title: 'Excel 貼上、檔案上傳與列印 PDF 說明',
    keywords: [
      'excel',
      'csv',
      'xlsx',
      '貼上',
      '上傳',
      '匯出',
      '下載',
      'pdf',
      '列印',
      '複製',
      '範例',
      '清空',
      '隱私',
    ],
    answer:
      '所有工具都支援「載入範例數據」、「清空重置」、從 Excel 直接複製貼上、上傳 .csv / .xlsx 檔案，以及匯出 Excel、CSV、一鍵複製與「列印 / 匯出 PDF」。所有實驗數據皆只在瀏覽器本機運算，不會上傳外部伺服器，重整網頁即自動清空。',
  },
  {
    id: 'auth-account-guide',
    title: '帳號登入、管理員審核與忘記密碼說明',
    keywords: [
      '登入',
      '註冊',
      '帳號',
      '密碼',
      '忘記密碼',
      '審核',
      '核准',
      '停用',
      '管理員',
      '會員管理',
    ],
    answer:
      '第一位註冊的使用者會自動成為管理員；之後註冊的同事狀態為「待審核」，須由管理員進入右上角「會員管理」核准後才能登入。若忘記密碼，可在登入頁點「忘記密碼？」送出申請，再請管理員於「會員管理」協助重設密碼。',
  },
];

function normalizeText(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/[\u00b5\u03bc]/g, 'u');
}

export function searchAssistant(
  query: string,
  activeToolId: string | null
): AssistantReply {
  const normalizedQuery = normalizeText(query);
  if (!normalizedQuery) {
    return {
      matched: false,
      entry: null,
      answer: '請輸入想詢問的工具名稱或關鍵字（例如：ND、R²、ug/L、管制圖、忘記密碼）。',
    };
  }

  const tokens = normalizedQuery.split(/[\s,，。?？!！、]+/).filter(Boolean);

  let bestEntry: KnowledgeEntry | null = null;
  let bestScore = 0;

  for (const entry of LAB_KNOWLEDGE_BASE) {
    let score = 0;

    for (const kw of entry.keywords) {
      const nKw = normalizeText(kw);
      if (normalizedQuery.includes(nKw)) {
        score += 4;
      } else {
        for (const tk of tokens) {
          if (tk.length >= 2 && (nKw.includes(tk) || tk.includes(nKw))) {
            score += 2;
          }
        }
      }
    }

    const nTitle = normalizeText(entry.title);
    for (const tk of tokens) {
      if (tk.length >= 2 && nTitle.includes(tk)) {
        score += 2;
      }
    }

    if (score > 0 && activeToolId && entry.toolId === activeToolId) {
      score += 2;
    }

    if (score > bestScore) {
      bestScore = score;
      bestEntry = entry;
    }
  }

  if (!bestEntry || bestScore === 0) {
    return {
      matched: false,
      entry: null,
      answer:
        '找不到完全符合的說明，建議換個關鍵字試試看（例如：「ND」、「R²」、「7點」、「水樣」、「Excel」、「忘記密碼」），或告訴我你想了解哪一個工具！',
    };
  }

  return {
    matched: true,
    entry: bestEntry,
    answer: bestEntry.answer,
    relatedToolId: bestEntry.toolId,
    relatedToolName: bestEntry.toolName,
  };
}
