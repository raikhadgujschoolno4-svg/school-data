import { jsPDF } from 'jspdf';
import * as XLSX from 'xlsx';
import { filterAndSortStudents, getCategoryTitleGu } from './studentFilter';
import {
  ExportFormat,
  ExportScope,
  type ExportDataset,
  type ExportOptionInfo,
  type ExportTableSection,
} from '../types/export';
import {
  AppScreen,
  CompletionState,
  GenderValue,
  type MappedSpreadsheetData,
  type ParsedSheetTab,
  type StudentFilterCriteria,
  type StudentRecord,
} from '../types/school';

export interface ExportContext {
  activeScreen: AppScreen;
  filterCriteria: StudentFilterCriteria;
  activeTabInExplorer?: ParsedSheetTab | null;
}

function formatNowGu(): string {
  try {
    return new Intl.DateTimeFormat('gu-IN', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date());
  } catch {
    return new Date().toLocaleString();
  }
}

function getDateStamp(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function sanitizeSheetName(raw: string, usedNames: Set<string>): string {
  // Excel sheet names max 31 chars and cannot contain \ / ? * [ ] :
  let clean = raw.replace(/[\\/?*[\]:]/g, ' ').trim() || 'Sheet';
  if (clean.length > 28) clean = clean.slice(0, 28).trim();
  let candidate = clean;
  let counter = 2;
  while (usedNames.has(candidate)) {
    const suffix = ` (${counter++})`;
    candidate = `${clean.slice(0, 31 - suffix.length)}${suffix}`;
  }
  usedNames.add(candidate);
  return candidate;
}

function studentsToSection(
  sheetName: string,
  titleGu: string,
  students: StudentRecord[],
  fallbackHeaders: string[]
): ExportTableSection {
  const headers =
    students.length > 0 && students[0].orderedHeaders.length > 0
      ? students[0].orderedHeaders
      : fallbackHeaders;

  const finalHeaders = ['ક્રમ', ...headers];
  const rows = students.map((st, idx) => [
    String(idx + 1),
    ...headers.map((h) => st.rawValues[h] || ''),
  ]);

  return {
    sheetName,
    titleGu,
    headers: finalHeaders,
    rows,
  };
}

function buildSchoolInfoSection(data: MappedSpreadsheetData): ExportTableSection {
  const info = data.schoolInfo;
  const rows: string[][] = [];
  if (info.schoolName) rows.push(['શાળાનું નામ', info.schoolName]);
  if (info.academicYear) rows.push(['શૈક્ષણિક વર્ષ', info.academicYear]);
  if (info.standardAndClass) rows.push(['ધોરણ અને વર્ગ', info.standardAndClass]);
  if (info.village) rows.push(['ગામ', info.village]);
  if (info.taluka) rows.push(['તાલુકો', info.taluka]);
  if (info.classTeacher) rows.push(['વર્ગ શિક્ષક', info.classTeacher]);
  for (const extra of info.extraFields) {
    rows.push([extra.label, extra.value]);
  }

  return {
    sheetName: 'શાળાની માહિતી',
    titleGu: 'શાળાની માહિતી',
    headers: ['વિગત', 'માહિતી'],
    rows,
  };
}

function buildSummarySection(data: MappedSpreadsheetData): ExportTableSection {
  const s = data.studentSummary;
  const rows: string[][] = [];
  if (s.totalStudents !== null) rows.push(['કુલ વિદ્યાર્થીઓ', String(s.totalStudents)]);
  if (s.hasCompletionData && s.completedCount !== null) {
    rows.push(['માહિતી ભરાવેલ વિદ્યાર્થીઓ', String(s.completedCount)]);
  }
  if (s.hasCompletionData && s.incompleteCount !== null) {
    rows.push(['માહિતી ન ભરાવેલ વિદ્યાર્થીઓ', String(s.incompleteCount)]);
  }
  if (s.hasGenderData && s.boysCount !== null) rows.push(['કુમાર', String(s.boysCount)]);
  if (s.hasGenderData && s.girlsCount !== null) rows.push(['કન્યા', String(s.girlsCount)]);
  if (s.hasBirthDateData && s.birthDateCount !== null) {
    rows.push(['જન્મ તારીખ નોંધાયેલ', String(s.birthDateCount)]);
  }

  for (const cls of s.classBreakdown) {
    rows.push([
      `વર્ગ: ${cls.className}`,
      `કુલ ${cls.total} (કુમાર: ${cls.boys}, કન્યા: ${cls.girls})`,
    ]);
  }

  return {
    sheetName: 'વિદ્યાર્થી સારાંશ',
    titleGu: 'વિદ્યાર્થી સારાંશ',
    headers: ['વર્ગ / શ્રેણી', 'સંખ્યા'],
    rows,
  };
}

export function getAvailableExportOptions(
  data: MappedSpreadsheetData | null,
  context: ExportContext
): ExportOptionInfo[] {
  if (!data) return [];

  const students = data.students;
  const boys = students.filter((s) => s.gender === GenderValue.KUMAR);
  const girls = students.filter((s) => s.gender === GenderValue.KANYA);
  const dobList = students.filter((s) => s.dob.trim().length > 0);
  const completed = students.filter((s) => s.completion === CompletionState.COMPLETED);
  const incomplete = students.filter((s) => s.completion === CompletionState.INCOMPLETE);
  const filtered = filterAndSortStudents(students, context.filterCriteria);

  let currentScreenLabel = 'હાલની સ્ક્રીનનો રિપોર્ટ';
  let currentScreenCount = 0;

  if (context.activeScreen === AppScreen.SCHOOL_INFO) {
    currentScreenLabel = 'હાલની સ્ક્રીન (શાળાની માહિતી)';
    currentScreenCount = buildSchoolInfoSection(data).rows.length;
  } else if (context.activeScreen === AppScreen.STUDENT_SUMMARY) {
    currentScreenLabel = 'હાલની સ્ક્રીન (વિદ્યાર્થી સારાંશ)';
    currentScreenCount = buildSummarySection(data).rows.length;
  } else if (context.activeScreen === AppScreen.STUDENT_DETAILS) {
    currentScreenLabel = `હાલની સ્ક્રીન (${getCategoryTitleGu(
      context.filterCriteria.category,
      context.filterCriteria.selectedClass
    )})`;
    currentScreenCount = filtered.length;
  } else if (context.activeScreen === AppScreen.ALL_TABS && context.activeTabInExplorer) {
    currentScreenLabel = `હાલની ટેબ (${context.activeTabInExplorer.title})`;
    currentScreenCount = context.activeTabInExplorer.rows.length;
  } else {
    currentScreenCount = data.tabs.reduce((acc, t) => acc + t.rows.length, 0);
  }

  const completeRowTotal = data.tabs.reduce((sum, t) => sum + t.rows.length, 0);

  return [
    {
      scope: ExportScope.CURRENT_SCREEN,
      labelGu: currentScreenLabel,
      descriptionGu: 'તમે અત્યારે જે સ્ક્રીન જોઈ રહ્યા છો તેનો સંપૂર્ણ રિપોર્ટ',
      count: currentScreenCount,
      available: currentScreenCount > 0,
    },
    {
      scope: ExportScope.COMPLETE_SCHOOL,
      labelGu: 'સંપૂર્ણ શાળા ડેટા (Complete School Data)',
      descriptionGu: 'શાળાની માહિતી, સારાંશ અને Google Sheets ની બધી જ ટેબ્સ',
      count: completeRowTotal > 0 ? completeRowTotal : buildSchoolInfoSection(data).rows.length,
      available: data.tabs.length > 0 || data.schoolInfo.hasAnyData,
    },
    {
      scope: ExportScope.ALL_STUDENTS,
      labelGu: 'બધા વિદ્યાર્થીઓની માહિતી',
      descriptionGu: 'સ્પ્રેડશીટમાં રહેલા તમામ વિદ્યાર્થી રેકોર્ડ્સ',
      count: students.length,
      available: students.length > 0,
    },
    {
      scope: ExportScope.FILTERED_RESULTS,
      labelGu: 'ફિલ્ટર / શોધ મુજબ પરિણામ',
      descriptionGu: 'હાલમાં પસંદ કરેલા શોધ અને ફિલ્ટર મુજબની યાદી',
      count: filtered.length,
      available: filtered.length > 0,
    },
    {
      scope: ExportScope.KUMAR,
      labelGu: 'કુમાર વિદ્યાર્થી યાદી',
      descriptionGu: 'ફક્ત કુમાર (Boys) વિદ્યાર્થીઓની વિગતવાર યાદી',
      count: boys.length,
      available: boys.length > 0,
    },
    {
      scope: ExportScope.KANYA,
      labelGu: 'કન્યા વિદ્યાર્થી યાદી',
      descriptionGu: 'ફક્ત કન્યા (Girls) વિદ્યાર્થિનીઓની વિગતવાર યાદી',
      count: girls.length,
      available: girls.length > 0,
    },
    {
      scope: ExportScope.BIRTH_DATE,
      labelGu: 'જન્મ તારીખ મુજબ રેકોર્ડ્સ',
      descriptionGu: 'જન્મ તારીખ ધરાવતા વિદ્યાર્થીઓની માહિતી',
      count: dobList.length,
      available: dobList.length > 0,
    },
    {
      scope: ExportScope.COMPLETED,
      labelGu: 'માહિતી ભરાવેલ વિદ્યાર્થીઓ',
      descriptionGu: 'પૂર્ણ વિગતો ભરાયેલ વિદ્યાર્થીઓની યાદી',
      count: completed.length,
      available: completed.length > 0,
    },
    {
      scope: ExportScope.INCOMPLETE,
      labelGu: 'માહિતી ન ભરાવેલ વિદ્યાર્થીઓ',
      descriptionGu: 'અપૂર્ણ કે બાકી માહિતી ધરાવતા વિદ્યાર્થીઓની યાદી',
      count: incomplete.length,
      available: incomplete.length > 0,
    },
  ];
}

export function buildExportDataset(
  data: MappedSpreadsheetData,
  scope: ExportScope,
  context: ExportContext
): ExportDataset {
  const dateStamp = getDateStamp();
  const schoolName = data.schoolInfo.schoolName;
  const academicYear = data.schoolInfo.academicYear;
  const generatedAtGu = formatNowGu();

  const sections: ExportTableSection[] = [];
  let reportTitleGu = '';
  let fileNameBase = `Shala_Mahiti_${dateStamp}`;
  let totalRecordCount = 0;

  if (scope === ExportScope.COMPLETE_SCHOOL) {
    reportTitleGu = 'સંપૂર્ણ શાળા અને વિદ્યાર્થી ડેટા રિપોર્ટ';
    fileNameBase = `Shala_Sampurna_Data_${dateStamp}`;

    const schoolSec = buildSchoolInfoSection(data);
    if (schoolSec.rows.length > 0) sections.push(schoolSec);

    const summarySec = buildSummarySection(data);
    if (summarySec.rows.length > 0) sections.push(summarySec);

    for (const tab of data.tabs) {
      if (tab.isEmpty || tab.rows.length === 0) continue;
      sections.push({
        sheetName: tab.title,
        titleGu: tab.title,
        headers: ['ક્રમ', ...tab.headers],
        rows: tab.rows.map((r, i) => [String(i + 1), ...tab.headers.map((h) => r[h] || '')]),
      });
    }
    totalRecordCount = data.students.length || sections.reduce((acc, s) => acc + s.rows.length, 0);
  } else if (scope === ExportScope.CURRENT_SCREEN) {
    if (context.activeScreen === AppScreen.SCHOOL_INFO) {
      reportTitleGu = 'શાળાની માહિતી રિપોર્ટ';
      fileNameBase = `Shala_Profile_${dateStamp}`;
      const sec = buildSchoolInfoSection(data);
      sections.push(sec);
      totalRecordCount = sec.rows.length;
    } else if (context.activeScreen === AppScreen.STUDENT_SUMMARY) {
      reportTitleGu = 'વિદ્યાર્થી સારાંશ રિપોર્ટ';
      fileNameBase = `Vidyarthi_Saransh_${dateStamp}`;
      const sec = buildSummarySection(data);
      sections.push(sec);
      if (data.students.length > 0) {
        sections.push(
          studentsToSection(
            'વિદ્યાર્થી યાદી',
            'વિદ્યાર્થીઓની વિગતવાર યાદી',
            data.students,
            data.studentHeaders
          )
        );
      }
      totalRecordCount = data.studentSummary.totalStudents ?? sec.rows.length;
    } else if (context.activeScreen === AppScreen.ALL_TABS && context.activeTabInExplorer) {
      const tab = context.activeTabInExplorer;
      reportTitleGu = `${tab.title} — વર્કશીટ રિપોર્ટ`;
      fileNameBase = `Sheet_Tab_${dateStamp}`;
      sections.push({
        sheetName: tab.title,
        titleGu: tab.title,
        headers: ['ક્રમ', ...tab.headers],
        rows: tab.rows.map((r, i) => [String(i + 1), ...tab.headers.map((h) => r[h] || '')]),
      });
      totalRecordCount = tab.rows.length;
    } else {
      const filtered = filterAndSortStudents(data.students, context.filterCriteria);
      reportTitleGu = getCategoryTitleGu(
        context.filterCriteria.category,
        context.filterCriteria.selectedClass
      );
      fileNameBase = `Vidyarthi_Report_${dateStamp}`;
      sections.push(
        studentsToSection('વિદ્યાર્થી માહિતી', reportTitleGu, filtered, data.studentHeaders)
      );
      totalRecordCount = filtered.length;
    }
  } else {
    let subset: StudentRecord[] = [];
    switch (scope) {
      case ExportScope.ALL_STUDENTS:
        subset = data.students;
        reportTitleGu = 'બધા વિદ્યાર્થીઓની માહિતી';
        fileNameBase = `All_Students_${dateStamp}`;
        break;
      case ExportScope.KUMAR:
        subset = data.students.filter((s) => s.gender === GenderValue.KUMAR);
        reportTitleGu = 'કુમાર વિદ્યાર્થી યાદી';
        fileNameBase = `Kumar_Students_${dateStamp}`;
        break;
      case ExportScope.KANYA:
        subset = data.students.filter((s) => s.gender === GenderValue.KANYA);
        reportTitleGu = 'કન્યા વિદ્યાર્થી યાદી';
        fileNameBase = `Kanya_Students_${dateStamp}`;
        break;
      case ExportScope.BIRTH_DATE:
        subset = data.students.filter((s) => s.dob.trim().length > 0);
        reportTitleGu = 'જન્મ તારીખ મુજબ વિદ્યાર્થી માહિતી';
        fileNameBase = `Birth_Date_Records_${dateStamp}`;
        break;
      case ExportScope.COMPLETED:
        subset = data.students.filter((s) => s.completion === CompletionState.COMPLETED);
        reportTitleGu = 'માહિતી ભરાવેલ વિદ્યાર્થીઓની યાદી';
        fileNameBase = `Completed_Students_${dateStamp}`;
        break;
      case ExportScope.INCOMPLETE:
        subset = data.students.filter((s) => s.completion === CompletionState.INCOMPLETE);
        reportTitleGu = 'માહિતી ન ભરાવેલ વિદ્યાર્થીઓની યાદી';
        fileNameBase = `Incomplete_Students_${dateStamp}`;
        break;
      case ExportScope.FILTERED_RESULTS:
        subset = filterAndSortStudents(data.students, context.filterCriteria);
        reportTitleGu = `ફિલ્ટર મુજબ વિદ્યાર્થી યાદી (${getCategoryTitleGu(
          context.filterCriteria.category,
          context.filterCriteria.selectedClass
        )})`;
        fileNameBase = `Filtered_Students_${dateStamp}`;
        break;
    }

    sections.push(studentsToSection('વિદ્યાર્થી યાદી', reportTitleGu, subset, data.studentHeaders));
    totalRecordCount = subset.length;
  }

  const nonEmptySections = sections.filter((s) => s.rows.length > 0);
  if (nonEmptySections.length === 0) {
    throw new Error('પસંદ કરેલી શ્રેણી માટે કોઈ વાસ્તવિક ડેટા ઉપલબ્ધ નથી.');
  }

  return {
    fileNameBase,
    reportTitleGu,
    schoolName,
    academicYear,
    totalRecordCount,
    generatedAtGu,
    sections: nonEmptySections,
  };
}

function triggerFileDownload(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.rel = 'noopener noreferrer';
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();

  window.setTimeout(() => {
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, 1500);
}

export async function runExport(
  dataset: ExportDataset,
  format: ExportFormat,
  onProgress?: (percent: number, statusGu: string) => void
): Promise<string> {
  if (format === ExportFormat.EXCEL) {
    return exportExcel(dataset, onProgress);
  }
  if (format === ExportFormat.CSV) {
    return exportCsv(dataset, onProgress);
  }
  return exportPdf(dataset, onProgress);
}

async function exportExcel(
  dataset: ExportDataset,
  onProgress?: (percent: number, statusGu: string) => void
): Promise<string> {
  onProgress?.(25, 'Excel વર્કબુક તૈયાર થઈ રહી છે...');
  const workbook = XLSX.utils.book_new();
  const usedNames = new Set<string>();

  dataset.sections.forEach((sec, idx) => {
    const metaRows: string[][] = [];
    if (dataset.schoolName) metaRows.push(['શાળાનું નામ', dataset.schoolName]);
    if (dataset.academicYear) metaRows.push(['શૈક્ષણિક વર્ષ', dataset.academicYear]);
    metaRows.push(['રિપોર્ટ', sec.titleGu]);
    metaRows.push(['કુલ રેકોર્ડ', String(sec.rows.length)]);
    metaRows.push([]);

    const aoa = [...metaRows, sec.headers, ...sec.rows];
    const worksheet = XLSX.utils.aoa_to_sheet(aoa);

    // Auto-calculate generous column widths for Gujarati text
    const colWidths = sec.headers.map((h, colIdx) => {
      let maxLen = h.length;
      for (const row of sec.rows) {
        const cellLen = (row[colIdx] || '').length;
        if (cellLen > maxLen) maxLen = cellLen;
      }
      return { wch: Math.min(Math.max(maxLen + 5, 12), 42) };
    });
    worksheet['!cols'] = colWidths;

    const sheetName = sanitizeSheetName(sec.sheetName, usedNames);
    XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);

    const pct = 30 + Math.round(((idx + 1) / dataset.sections.length) * 55);
    onProgress?.(pct, 'વર્કશીટ ડેટા લખાઈ રહ્યો છે...');
  });

  onProgress?.(90, 'Excel (.xlsx) ફાઇલ ડાઉનલોડ થઈ રહી છે...');
  const arrayBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
  const blob = new Blob([arrayBuffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const fileName = `${dataset.fileNameBase}.xlsx`;
  triggerFileDownload(blob, fileName);
  onProgress?.(100, 'પૂર્ણ થયું!');
  return fileName;
}

function escapeCsvCell(value: string): string {
  const safe = value ?? '';
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

async function exportCsv(
  dataset: ExportDataset,
  onProgress?: (percent: number, statusGu: string) => void
): Promise<string> {
  onProgress?.(30, 'CSV ડેટા તૈયાર થઈ રહ્યો છે...');
  const lines: string[] = [];

  if (dataset.schoolName) lines.push(`${escapeCsvCell('શાળાનું નામ')},${escapeCsvCell(dataset.schoolName)}`);
  if (dataset.academicYear) {
    lines.push(`${escapeCsvCell('શૈક્ષણિક વર્ષ')},${escapeCsvCell(dataset.academicYear)}`);
  }
  lines.push(`${escapeCsvCell('રિપોર્ટ')},${escapeCsvCell(dataset.reportTitleGu)}`);
  lines.push(`${escapeCsvCell('કુલ રેકોર્ડ')},${escapeCsvCell(String(dataset.totalRecordCount))}`);
  lines.push('');

  dataset.sections.forEach((sec, index) => {
    if (dataset.sections.length > 1) {
      if (index > 0) lines.push('');
      lines.push(escapeCsvCell(`--- ${sec.titleGu} (${sec.rows.length}) ---`));
    }
    lines.push(sec.headers.map(escapeCsvCell).join(','));
    for (const row of sec.rows) {
      lines.push(row.map(escapeCsvCell).join(','));
    }
  });

  onProgress?.(85, 'Gujarati UTF-8 CSV ફાઇલ બનાવાઈ રહી છે...');
  // UTF-8 BOM ensures Microsoft Excel and Android viewers render Gujarati Unicode cleanly
  const csvContent = '\uFEFF' + lines.join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const fileName = `${dataset.fileNameBase}.csv`;
  triggerFileDownload(blob, fileName);
  onProgress?.(100, 'પૂર્ણ થયું!');
  return fileName;
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 3
): string[] {
  const clean = (text || '—').replace(/\s+/g, ' ').trim();
  if (!clean) return ['—'];
  if (ctx.measureText(clean).width <= maxWidth) return [clean];

  const words = clean.split(' ');
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      if (current) {
        lines.push(current);
        current = word;
      } else {
        // Hard break long word/ID
        let chunk = '';
        for (const ch of word) {
          if (ctx.measureText(chunk + ch).width > maxWidth && chunk) {
            lines.push(chunk);
            chunk = ch;
          } else {
            chunk += ch;
          }
        }
        current = chunk;
      }
    }
    if (lines.length >= maxLines) break;
  }

  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  if (lines.length === maxLines) {
    let last = lines[maxLines - 1];
    while (ctx.measureText(last + '…').width > maxWidth && last.length > 1) {
      last = last.slice(0, -1);
    }
    if (clean.length > lines.join(' ').length) {
      lines[maxLines - 1] = `${last}…`;
    }
  }
  return lines;
}

async function exportPdf(
  dataset: ExportDataset,
  onProgress?: (percent: number, statusGu: string) => void
): Promise<string> {
  onProgress?.(15, 'ગુજરાતી ફોન્ટ લોડ થઈ રહ્યા છે...');
  if (typeof document !== 'undefined' && 'fonts' in document) {
    await document.fonts.ready;
  }

  const maxCols = Math.max(...dataset.sections.map((s) => s.headers.length), 2);
  const isLandscape = maxCols >= 6;
  const orientation: 'landscape' | 'portrait' = isLandscape ? 'landscape' : 'portrait';

  // High-DPI A4 Canvas dimensions (~150 DPI for crisp Gujarati typography & fast mobile memory)
  const pageWidthPx = isLandscape ? 1754 : 1240;
  const pageHeightPx = isLandscape ? 1240 : 1754;
  const marginX = 56;
  const marginTop = 52;
  const marginBottom = 60;
  const contentWidth = pageWidthPx - marginX * 2;
  const fontFamily = '"Noto Sans Gujarati", "Plus Jakarta Sans", sans-serif';

  const pages: HTMLCanvasElement[] = [];

  const createNewPage = (isFirstPage: boolean): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; y: number } => {
    const canvas = document.createElement('canvas');
    canvas.width = pageWidthPx;
    canvas.height = pageHeightPx;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('PDF Canvas બનાવી શકાયું નથી.');

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, pageWidthPx, pageHeightPx);

    let y = marginTop;

    if (isFirstPage) {
      // Blue gradient header banner
      const bannerHeight = dataset.schoolName || dataset.academicYear ? 136 : 104;
      const grad = ctx.createLinearGradient(marginX, y, marginX + contentWidth, y + bannerHeight);
      grad.addColorStop(0, '#173B65');
      grad.addColorStop(1, '#2563EB');

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.roundRect(marginX, y, contentWidth, bannerHeight, 16);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = `700 30px ${fontFamily}`;
      ctx.fillText(dataset.reportTitleGu, marginX + 28, y + 48);

      const metaParts: string[] = [];
      if (dataset.schoolName) metaParts.push(`શાળા: ${dataset.schoolName}`);
      if (dataset.academicYear) metaParts.push(`શૈક્ષણિક વર્ષ: ${dataset.academicYear}`);
      metaParts.push(`કુલ રેકોર્ડ: ${dataset.totalRecordCount}`);

      ctx.fillStyle = '#DBEAFE';
      ctx.font = `500 20px ${fontFamily}`;
      ctx.fillText(metaParts.join('   ·   '), marginX + 28, y + 86);

      if (dataset.schoolName || dataset.academicYear) {
        ctx.fillStyle = '#BFDBFE';
        ctx.font = `400 16px ${fontFamily}`;
        ctx.fillText(`તૈયાર કર્યા તારીખ: ${dataset.generatedAtGu}`, marginX + 28, y + 116);
      }

      y += bannerHeight + 24;
    } else {
      ctx.fillStyle = '#173B65';
      ctx.font = `700 20px ${fontFamily}`;
      ctx.fillText(dataset.reportTitleGu, marginX, y + 22);
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(marginX, y + 34);
      ctx.lineTo(marginX + contentWidth, y + 34);
      ctx.stroke();
      y += 50;
    }

    pages.push(canvas);
    return { canvas, ctx, y };
  };

  let current = createNewPage(true);

  const computeColWidths = (headers: string[], rows: string[][]): number[] => {
    const weights = headers.map((h, colIdx) => {
      if (colIdx === 0 && h === 'ક્રમ') return 4;
      let maxChars = h.length;
      for (let r = 0; r < Math.min(rows.length, 25); r++) {
        maxChars = Math.max(maxChars, (rows[r][colIdx] || '').length);
      }
      return Math.min(Math.max(maxChars, 8), 28);
    });
    const totalWeight = weights.reduce((a, b) => a + b, 0);
    return weights.map((w) => (w / totalWeight) * contentWidth);
  };

  const drawTableHeader = (
    ctx: CanvasRenderingContext2D,
    headers: string[],
    colWidths: number[],
    startY: number
  ): number => {
    ctx.font = `700 17px ${fontFamily}`;
    const wrappedHeaders = headers.map((h, i) => wrapCanvasText(ctx, h, colWidths[i] - 16, 2));
    const maxLines = Math.max(...wrappedHeaders.map((l) => l.length), 1);
    const headerHeight = Math.max(44, maxLines * 24 + 18);

    ctx.fillStyle = '#EFF6FF';
    ctx.fillRect(marginX, startY, contentWidth, headerHeight);

    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(marginX, startY, contentWidth, headerHeight);

    ctx.fillStyle = '#173B65';
    let x = marginX;
    headers.forEach((_, colIdx) => {
      const lines = wrappedHeaders[colIdx];
      lines.forEach((line, lineIdx) => {
        ctx.fillText(line, x + 8, startY + 26 + lineIdx * 22);
      });
      if (colIdx > 0) {
        ctx.beginPath();
        ctx.moveTo(x, startY);
        ctx.lineTo(x, startY + headerHeight);
        ctx.stroke();
      }
      x += colWidths[colIdx];
    });

    return startY + headerHeight;
  };

  dataset.sections.forEach((sec, secIdx) => {
    onProgress?.(
      25 + Math.round((secIdx / dataset.sections.length) * 50),
      `PDF પાનાં તૈયાર થઈ રહ્યા છે (${sec.titleGu})...`
    );

    // Ensure enough room for section heading + table header + at least 1 row
    if (current.y + 130 > pageHeightPx - marginBottom) {
      current = createNewPage(false);
    }

    if (dataset.sections.length > 1) {
      current.ctx.fillStyle = '#173B65';
      current.ctx.font = `700 22px ${fontFamily}`;
      current.ctx.fillText(`${sec.titleGu} (${sec.rows.length})`, marginX, current.y + 24);
      current.y += 38;
    }

    const colWidths = computeColWidths(sec.headers, sec.rows);
    current.y = drawTableHeader(current.ctx, sec.headers, colWidths, current.y);

    sec.rows.forEach((row, rowIdx) => {
      current.ctx.font = `400 16px ${fontFamily}`;
      const wrappedCells = sec.headers.map((_, colIdx) =>
        wrapCanvasText(current.ctx, row[colIdx] || '—', colWidths[colIdx] - 16, 3)
      );
      const maxLines = Math.max(...wrappedCells.map((l) => l.length), 1);
      const rowHeight = Math.max(38, maxLines * 22 + 16);

      if (current.y + rowHeight > pageHeightPx - marginBottom) {
        current = createNewPage(false);
        current.y = drawTableHeader(current.ctx, sec.headers, colWidths, current.y);
      }

      if (rowIdx % 2 === 1) {
        current.ctx.fillStyle = '#F8FAFC';
        current.ctx.fillRect(marginX, current.y, contentWidth, rowHeight);
      }

      current.ctx.strokeStyle = '#E2E8F0';
      current.ctx.lineWidth = 1;
      current.ctx.strokeRect(marginX, current.y, contentWidth, rowHeight);

      current.ctx.fillStyle = '#172B4D';
      current.ctx.font = `400 16px ${fontFamily}`;
      let x = marginX;
      sec.headers.forEach((_, colIdx) => {
        const lines = wrappedCells[colIdx];
        lines.forEach((line, lineIdx) => {
          current.ctx.fillText(line, x + 8, current.y + 24 + lineIdx * 21);
        });
        if (colIdx > 0) {
          current.ctx.beginPath();
          current.ctx.moveTo(x, current.y);
          current.ctx.lineTo(x, current.y + rowHeight);
          current.ctx.stroke();
        }
        x += colWidths[colIdx];
      });

      current.y += rowHeight;
    });

    current.y += 28;
  });

  onProgress?.(82, 'PDF દસ્તાવેજ સંકલિત થઈ રહ્યો છે...');

  // Add page numbers & build jsPDF document
  const pdf = new jsPDF({
    orientation,
    unit: 'pt',
    format: 'a4',
    compress: true,
  });

  const pdfWidth = pdf.internal.pageSize.getWidth();
  const pdfHeight = pdf.internal.pageSize.getHeight();

  pages.forEach((canvas, idx) => {
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#64748B';
      ctx.font = `500 15px ${fontFamily}`;
      const footerLeft = 'School Information App — Google Sheets Read-Only Report';
      const footerRight = `પાનું ${idx + 1} / ${pages.length}`;
      ctx.fillText(footerLeft, marginX, pageHeightPx - 24);
      const rightWidth = ctx.measureText(footerRight).width;
      ctx.fillText(footerRight, pageWidthPx - marginX - rightWidth, pageHeightPx - 24);
    }

    if (idx > 0) pdf.addPage('a4', orientation);
    const imgData = canvas.toDataURL('image/jpeg', 0.92);
    pdf.addImage(imgData, 'JPEG', 0, 0, pdfWidth, pdfHeight, undefined, 'FAST');
  });

  onProgress?.(95, 'PDF ફાઇલ ડાઉનલોડ થઈ રહી છે...');
  const pdfBlob = pdf.output('blob');
  const fileName = `${dataset.fileNameBase}.pdf`;
  triggerFileDownload(pdfBlob, fileName);
  onProgress?.(100, 'પૂર્ણ થયું!');
  return fileName;
}
