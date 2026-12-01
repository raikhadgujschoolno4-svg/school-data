import {
  CompletionState,
  GenderValue,
  type ClassBreakdownItem,
  type DetectedColumns,
  type MappedSpreadsheetData,
  type ParsedSheetTab,
  type SchoolFieldItem,
  type SchoolInfoData,
  type StudentRecord,
  type StudentSummaryData,
} from '../types/school';
import type { RawSpreadsheetResponse, RawSpreadsheetTab } from './googleSheets';

function normalizeText(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, ' ');
}

function matchesAny(text: string, keywords: string[]): boolean {
  const norm = normalizeText(text);
  if (!norm) return false;
  return keywords.some((kw) => norm.includes(kw.toLowerCase()));
}

function trimGrid(raw: string[][]): string[][] {
  return raw
    .map((row) => row.map((cell) => (cell ?? '').trim()))
    .filter((row) => row.some((cell) => cell.length > 0));
}

function detectHeaderRowIndex(grid: string[][]): number {
  if (grid.length === 0) return -1;
  // Scan up to 25 rows so title/school-info blocks above a student table are skipped accurately
  const scanLimit = Math.min(grid.length, 25);
  const studentHeaderKeywords = [
    'નામ',
    'વિદ્યાર્થી',
    'ક્રમ',
    'રોલ',
    'ધોરણ',
    'વર્ગ',
    'જાતિ',
    'લિંગ',
    'જન્મ',
    'તારીખ',
    'માહિતી',
    'name',
    'roll',
    'class',
    'std',
    'gender',
    'dob',
    'birth',
    'status',
    'id',
    'uid',
    'gr',
    'pen',
    'dise',
  ];

  let bestIndex = 0;
  let bestScore = -1;

  for (let i = 0; i < scanLimit; i++) {
    const row = grid[i];
    const nonEmpty = row.filter((c) => c.length > 0);
    if (nonEmpty.length < 2) continue;

    // Penalize rows that look like pure numbers or data values rather than headers
    const numericCells = nonEmpty.filter((c) => /^\d+$/.test(c)).length;
    if (numericCells >= Math.ceil(nonEmpty.length / 2)) continue;

    let score = nonEmpty.length;
    if (nonEmpty.length >= 3) score += 4;

    for (const cell of nonEmpty) {
      if (matchesAny(cell, studentHeaderKeywords)) {
        score += 6;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestIndex = i;
    }
  }

  return bestIndex;
}

function parseTab(rawTab: RawSpreadsheetTab): ParsedSheetTab {
  const grid = trimGrid(rawTab.values);
  if (grid.length === 0) {
    return {
      sheetId: rawTab.sheetId,
      title: rawTab.title,
      headers: [],
      rows: [],
      rawGrid: [],
      isEmpty: true,
      detectedRole: 'other',
    };
  }

  const headerIdx = detectHeaderRowIndex(grid);
  const rawHeaders = headerIdx >= 0 ? grid[headerIdx] : grid[0];

  const maxCols = Math.max(rawHeaders.length, ...grid.map((r) => r.length));
  const headers: string[] = [];
  const usedHeaders = new Set<string>();

  for (let c = 0; c < maxCols; c++) {
    let h = (rawHeaders[c] || '').trim();
    if (!h) {
      h = `કૉલમ ${c + 1}`;
    }
    let uniqueH = h;
    let suffix = 2;
    while (usedHeaders.has(uniqueH)) {
      uniqueH = `${h} (${suffix++})`;
    }
    usedHeaders.add(uniqueH);
    headers.push(uniqueH);
  }

  const dataRows: Record<string, string>[] = [];
  for (let r = headerIdx + 1; r < grid.length; r++) {
    const rowArr = grid[r];
    if (!rowArr.some((c) => c.length > 0)) continue;
    const obj: Record<string, string> = {};
    headers.forEach((h, idx) => {
      obj[h] = (rowArr[idx] || '').trim();
    });
    dataRows.push(obj);
  }

  const titleNorm = normalizeText(rawTab.title);
  const headerJoined = headers.join(' ').toLowerCase();

  let detectedRole: ParsedSheetTab['detectedRole'] = 'other';

  const isExplicitSummaryTab =
    matchesAny(titleNorm, ['સારાંશ', 'summary', 'dashboard', 'count', 'આંકડા', 'અહેવાલ', 'report']) &&
    dataRows.length <= 20;

  const hasStudentHeaders =
    matchesAny(headerJoined, [
      'વિદ્યાર્થીનું નામ',
      'વિદ્યાર્થી',
      'student',
      'જન્મ',
      'dob',
      'જાતિ',
      'gender',
      'કુમાર',
      'કન્યા',
      'uid',
      'gr',
    ]) ||
    (matchesAny(headerJoined, ['નામ', 'name']) && dataRows.length >= 2 && headers.length >= 3);

  const isSchoolInfoTab =
    matchesAny(titleNorm, ['શાળા', 'school', 'info', 'profile', 'માહિતી', 'home']) &&
    !hasStudentHeaders;

  if (isExplicitSummaryTab && !matchesAny(headerJoined, ['વિદ્યાર્થીનું નામ', 'student name'])) {
    detectedRole = 'summary';
  } else if (hasStudentHeaders) {
    detectedRole = 'students';
  } else if (isSchoolInfoTab) {
    detectedRole = 'school_info';
  } else if (dataRows.length >= 3 && matchesAny(headerJoined, ['નામ', 'name'])) {
    detectedRole = 'students';
  }

  return {
    sheetId: rawTab.sheetId,
    title: rawTab.title,
    headers,
    rows: dataRows,
    rawGrid: grid,
    isEmpty: false,
    detectedRole,
  };
}

function extractKeyValuePairsFromGrid(grid: string[][]): Array<{ label: string; value: string }> {
  const pairs: Array<{ label: string; value: string }> = [];
  for (const row of grid) {
    const nonEmpty = row.filter((c) => c.length > 0);
    if (nonEmpty.length === 2) {
      pairs.push({ label: nonEmpty[0].replace(/:$/, '').trim(), value: nonEmpty[1].trim() });
    } else if (nonEmpty.length >= 4 && nonEmpty.length % 2 === 0) {
      for (let i = 0; i < nonEmpty.length; i += 2) {
        pairs.push({
          label: nonEmpty[i].replace(/:$/, '').trim(),
          value: nonEmpty[i + 1].trim(),
        });
      }
    } else if (nonEmpty.length === 1 && nonEmpty[0].includes(':')) {
      const idx = nonEmpty[0].indexOf(':');
      const label = nonEmpty[0].slice(0, idx).trim();
      const val = nonEmpty[0].slice(idx + 1).trim();
      if (label && val) {
        pairs.push({ label, value: val });
      }
    }
  }
  return pairs;
}

function detectSchoolInfo(tabs: ParsedSheetTab[]): SchoolInfoData {
  const schoolInfo: SchoolInfoData = {
    extraFields: [],
    hasAnyData: false,
  };

  const orderedTabs = [
    ...tabs.filter((t) => t.detectedRole === 'school_info'),
    ...tabs.filter((t) => t.detectedRole === 'summary'),
    ...tabs.filter((t) => t.detectedRole === 'other'),
    ...tabs.filter((t) => t.detectedRole === 'students'),
  ];

  const seenExtraLabels = new Set<string>();

  const tryAssignField = (label: string, value: string): boolean => {
    if (!value || value === '-' || value === 'N/A') return false;
    const norm = normalizeText(label);

    if (!schoolInfo.schoolName && matchesAny(norm, ['શાળાનું નામ', 'શાળા નામ', 'school name', 'શાળા', 'school'])) {
      if (!matchesAny(norm, ['કોડ', 'code', 'પ્રકાર', 'type', 'ઈમેલ', 'email'])) {
        schoolInfo.schoolName = value;
        schoolInfo.hasAnyData = true;
        return true;
      }
    }
    if (!schoolInfo.academicYear && matchesAny(norm, ['શૈક્ષણિક વર્ષ', 'academic year', 'વર્ષ', 'સત્ર', 'session', 'year'])) {
      if (!matchesAny(norm, ['જન્મ', 'birth'])) {
        schoolInfo.academicYear = value;
        schoolInfo.hasAnyData = true;
        return true;
      }
    }
    if (
      !schoolInfo.standardAndClass &&
      matchesAny(norm, ['ધોરણ અને વર્ગ', 'ધોરણ', 'વર્ગ', 'standard', 'class', 'std', 'division'])
    ) {
      if (!matchesAny(norm, ['શિક્ષક', 'teacher', 'વિદ્યાર્થી', 'student', 'સંખ્યા', 'count'])) {
        schoolInfo.standardAndClass = value;
        schoolInfo.hasAnyData = true;
        return true;
      }
    }
    if (!schoolInfo.village && matchesAny(norm, ['ગામ', 'ગ્રામ', 'village'])) {
      schoolInfo.village = value;
      schoolInfo.hasAnyData = true;
      return true;
    }
    if (!schoolInfo.taluka && matchesAny(norm, ['તાલુકો', 'તાલુકા', 'taluka', 'block'])) {
      schoolInfo.taluka = value;
      schoolInfo.hasAnyData = true;
      return true;
    }
    if (
      !schoolInfo.classTeacher &&
      matchesAny(norm, ['વર્ગ શિક્ષક', 'શિક્ષક', 'class teacher', 'teacher', 'આચાર્ય', 'principal'])
    ) {
      schoolInfo.classTeacher = value;
      schoolInfo.hasAnyData = true;
      return true;
    }
    return false;
  };

  for (const tab of orderedTabs) {
    if (tab.isEmpty) continue;

    // Also scan the top rows BEFORE the student table header if a tab contains school info above the student list
    const gridToScan = tab.detectedRole === 'students' ? tab.rawGrid.slice(0, 15) : tab.rawGrid;
    const pairs = extractKeyValuePairsFromGrid(gridToScan);
    for (const pair of pairs) {
      const matchedCore = tryAssignField(pair.label, pair.value);
      if (
        !matchedCore &&
        tab.detectedRole === 'school_info' &&
        pair.label.length <= 40 &&
        pair.value.length <= 120
      ) {
        const cleanLabel = pair.label;
        if (!seenExtraLabels.has(cleanLabel) && !matchesAny(cleanLabel, ['કુલ', 'total', 'કુમાર', 'કન્યા'])) {
          seenExtraLabels.add(cleanLabel);
          schoolInfo.extraFields.push({
            key: cleanLabel,
            label: cleanLabel,
            value: pair.value,
            iconKey: 'info',
          });
          schoolInfo.hasAnyData = true;
        }
      }
    }

    if (tab.rows.length > 0) {
      for (const header of tab.headers) {
        const firstNonEmpty = tab.rows.find((r) => r[header]?.trim().length > 0)?.[header] || '';
        if (firstNonEmpty) {
          tryAssignField(header, firstNonEmpty);
        }
      }
    }
  }

  return schoolInfo;
}

function detectStudentColumns(headers: string[]): DetectedColumns {
  const findHeader = (keywords: string[], exclude: string[] = []): string | undefined => {
    for (const kw of keywords) {
      const found = headers.find((h) => {
        const norm = normalizeText(h);
        if (exclude.some((ex) => norm.includes(ex))) return false;
        return norm.includes(kw.toLowerCase());
      });
      if (found) return found;
    }
    return undefined;
  };

  return {
    nameHeader: findHeader(
      ['વિદ્યાર્થીનું નામ', 'વિદ્યાર્થી નામ', 'પૂરું નામ', 'student name', 'full name', 'નામ', 'name'],
      [
        'શાળા',
        'school',
        'ગામ',
        'village',
        'તાલુકો',
        'શિક્ષક',
        'teacher',
        'પિતા',
        'માતા',
        'વાલી',
        'guardian',
        'parent',
        'father',
        'mother',
      ]
    ),
    rollNoHeader: findHeader(['રોલ', 'અનુક્રમ', 'ક્રમાંક', 'ક્રમ', 'roll', 'sr no', 'sr.no', 'serial']),
    studentIdHeader: findHeader([
      'uid',
      'child id',
      'student id',
      'gr no',
      'g.r.',
      'જનરલ રજી',
      'આઈડી',
      'id',
      'ડાયસ',
      'dise',
      'pen',
      'આધાર',
      'aadhar',
    ]),
    genderHeader: findHeader(['જાતિ', 'લિંગ', 'gender', 'sex', 'કુમાર/કન્યા', 'કુમાર / કન્યા', 'boy/girl']),
    dobHeader: findHeader(['જન્મ તારીખ', 'જન્મતારીખ', 'dob', 'birth date', 'date of birth', 'birth', 'જન્મ']),
    classHeader: findHeader(['ધોરણ', 'વર્ગ', 'standard', 'class', 'std', 'division', 'div'], ['શિક્ષક', 'teacher']),
    completionHeader: findHeader([
      'માહિતી ભરાવેલ',
      'માહિતી સ્ટેટસ',
      'સ્ટેટસ',
      'સ્થિતિ',
      'status',
      'completion',
      'completed',
      'પૂર્ણ',
      'ભરાવેલ',
      'એન્ટ્રી',
      'verified',
    ]),
  };
}

function classifyGender(raw: string): GenderValue {
  const v = normalizeText(raw);
  if (!v) return GenderValue.UNKNOWN;
  if (v === 'm' || v === 'b' || matchesAny(v, ['કુમાર', 'છોકરો', 'પુરુષ', 'boy', 'male', 'kumar'])) {
    return GenderValue.KUMAR;
  }
  if (v === 'f' || v === 'g' || matchesAny(v, ['કન્યા', 'છોકરી', 'સ્ત્રી', 'girl', 'female', 'kanya'])) {
    return GenderValue.KANYA;
  }
  return GenderValue.OTHER;
}

function classifyCompletion(
  rawStatus: string,
  hasCompletionCol: boolean,
  rowValues: Record<string, string>,
  cols: DetectedColumns
): CompletionState {
  if (hasCompletionCol) {
    const v = normalizeText(rawStatus);
    if (!v) return CompletionState.INCOMPLETE;
    if (
      matchesAny(v, [
        'ન ભરાવેલ',
        'નથી',
        'બાકી',
        'અપૂર્ણ',
        'pending',
        'incomplete',
        'no',
        'ના',
        'false',
        '0',
        'not done',
        'missing',
      ])
    ) {
      return CompletionState.INCOMPLETE;
    }
    if (
      matchesAny(v, [
        'ભરાવેલ',
        'પૂર્ણ',
        'હા',
        'yes',
        'complete',
        'completed',
        'done',
        'ok',
        'true',
        '1',
        'verified',
        '✓',
        '✔',
      ])
    ) {
      return CompletionState.COMPLETED;
    }
    return CompletionState.COMPLETED;
  }

  const nonEmptyCount = Object.values(rowValues).filter((v) => v.trim().length > 0).length;
  const totalCols = Object.keys(rowValues).length;
  const hasName = cols.nameHeader ? Boolean(rowValues[cols.nameHeader]?.trim()) : true;
  if (!hasName) return CompletionState.INCOMPLETE;

  if (cols.dobHeader && !rowValues[cols.dobHeader]?.trim() && nonEmptyCount <= Math.ceil(totalCols / 2)) {
    return CompletionState.INCOMPLETE;
  }

  return CompletionState.UNKNOWN;
}

function isNonStudentMetaOrEmptyRow(
  row: Record<string, string>,
  headers: string[],
  cols: DetectedColumns
): boolean {
  const firstCell = (row[headers[0]] || '').trim();
  const nameVal = cols.nameHeader ? (row[cols.nameHeader] || '').trim() : '';

  // 1. If a Name column exists, a valid student row MUST have a real non-empty name
  if (cols.nameHeader) {
    if (!nameVal) return true;
    // Skip pure numbers, booleans, or placeholder dashes in the Name cell
    if (/^\d+$/.test(nameVal) || /^(true|false|-|—|n\/a)$/i.test(nameVal)) return true;
    // Skip repeated header rows or summary total rows
    if (
      matchesAny(nameVal, [
        'કુલ',
        'total',
        'સરેરાશ',
        'સરવાળો',
        'grand total',
        'વિદ્યાર્થીનું નામ',
        'student name',
        'નોંધ',
        'સહી',
      ])
    ) {
      return true;
    }
  } else {
    // No explicit Name column: require at least 2 meaningful non-empty cells (ignoring pure serial # & booleans)
    const meaningfulCells = headers.filter((h) => {
      const val = (row[h] || '').trim();
      if (!val) return false;
      if (h === cols.rollNoHeader && /^\d+$/.test(val)) return false;
      if (/^(true|false|-|—)$/i.test(val)) return false;
      return true;
    });
    if (meaningfulCells.length < 2) return true;
  }

  // 2. Skip summary / total rows detected in first column
  if (
    matchesAny(firstCell, [
      'કુલ',
      'total',
      'સરેરાશ',
      'સરવાળો',
      'grand total',
      'કુમાર સંખ્યા',
      'કન્યા સંખ્યા',
    ])
  ) {
    return true;
  }

  return false;
}

function isDerivedSubsetTabTitle(title: string): boolean {
  return matchesAny(title, [
    'સારાંશ',
    'summary',
    'dashboard',
    'કુમાર',
    'કન્યા',
    'boys',
    'girls',
    'જન્મ તારીખ',
    'birth',
    'dob',
    'ભરાવેલ',
    'completed',
    'incomplete',
    'pending',
    'report',
    'અહેવાલ',
    'backup',
  ]);
}

function scoreStudentTabPriority(tab: ParsedSheetTab, cols: DetectedColumns): number {
  let score = 0;
  const title = normalizeText(tab.title);
  if (matchesAny(title, ['વિદ્યાર્થી', 'student', 'master', 'main', 'યાદી', 'રજીસ્ટર', 'data'])) {
    score += 50;
  }
  if (isDerivedSubsetTabTitle(title)) {
    score -= 40;
  }
  if (cols.nameHeader) score += 20;
  if (cols.genderHeader) score += 10;
  if (cols.dobHeader) score += 10;
  if (cols.completionHeader) score += 10;
  if (cols.studentIdHeader) score += 10;
  score += Math.min(tab.headers.length * 2, 20);
  return score;
}

function extractStudentsFromTabs(tabs: ParsedSheetTab[]): {
  students: StudentRecord[];
  headers: string[];
  detectedColumns: DetectedColumns;
} {
  const studentTabs = tabs.filter((t) => t.detectedRole === 'students' && !t.isEmpty);
  const candidateTabs =
    studentTabs.length > 0
      ? studentTabs
      : tabs.filter((t) => !t.isEmpty && t.rows.length >= 2 && t.headers.length >= 3);

  if (candidateTabs.length === 0) {
    return { students: [], headers: [], detectedColumns: {} };
  }

  // Sort tabs so master/primary student sheets are processed before any secondary/derived tabs
  const sortedTabs = [...candidateTabs].sort((a, b) => {
    const scoreA = scoreStudentTabPriority(a, detectStudentColumns(a.headers));
    const scoreB = scoreStudentTabPriority(b, detectStudentColumns(b.headers));
    return scoreB - scoreA;
  });

  const primaryTab = sortedTabs[0];
  const primaryNormHeaders = new Set(primaryTab.headers.map((h) => normalizeText(h)));
  const isPeerClassTab = (tab: ParsedSheetTab): boolean => {
    if (tab === primaryTab) return true;
    if (isDerivedSubsetTabTitle(tab.title)) return false;

    const tabIsClassNamed = matchesAny(tab.title, ['ધોરણ', 'std', 'class', 'વર્ગ']);
    const primaryIsClassNamed = matchesAny(primaryTab.title, ['ધોરણ', 'std', 'class', 'વર્ગ']);
    if (!tabIsClassNamed || !primaryIsClassNamed) {
      return false;
    }

    // Also verify structural header similarity (>= 50% shared headers)
    const shared = tab.headers.filter((h) => primaryNormHeaders.has(normalizeText(h))).length;
    return shared >= Math.ceil(Math.min(tab.headers.length, primaryTab.headers.length) * 0.5);
  };

  const tabsToRead = sortedTabs.filter(isPeerClassTab);

  const allStudents: StudentRecord[] = [];
  const mergedHeadersSet = new Set<string>();
  let primaryDetectedCols: DetectedColumns = {};

  // Indexes for deduplication across tabs
  const seenById = new Map<string, number>();
  const seenByName = new Map<string, number>();

  for (let tabIdx = 0; tabIdx < tabsToRead.length; tabIdx++) {
    const tab = tabsToRead[tabIdx];
    const cols = detectStudentColumns(tab.headers);

    // Filter down to only valid non-empty student rows first
    const validRows = tab.rows.filter((row) => !isNonStudentMetaOrEmptyRow(row, tab.headers, cols));
    if (validRows.length === 0) continue;

    // If we already have students from a primary tab, check if this secondary tab overlaps
    if (allStudents.length > 0) {
      let overlapCount = 0;
      for (const row of validRows) {
        const idVal = cols.studentIdHeader ? normalizeText(row[cols.studentIdHeader] || '') : '';
        const nameVal = cols.nameHeader
          ? normalizeText(row[cols.nameHeader] || '')
          : normalizeText(row[tab.headers[0]] || '');
        if ((idVal && seenById.has(idVal)) || (nameVal && seenByName.has(nameVal))) {
          overlapCount++;
        }
      }

      if (overlapCount > 0) {
        continue;
      }
    }

    primaryDetectedCols = { ...cols, ...primaryDetectedCols };
    tab.headers.forEach((h) => mergedHeadersSet.add(h));

    validRows.forEach((row, idx) => {
      const firstCell = (row[tab.headers[0]] || '').trim();
      const nameVal = cols.nameHeader ? (row[cols.nameHeader] || '').trim() : firstCell;
      const rollVal = cols.rollNoHeader ? (row[cols.rollNoHeader] || '').trim() : '';
      const idVal = cols.studentIdHeader ? (row[cols.studentIdHeader] || '').trim() : '';
      const genderRaw = cols.genderHeader ? (row[cols.genderHeader] || '').trim() : '';
      const dobVal = cols.dobHeader ? (row[cols.dobHeader] || '').trim() : '';
      let classVal = cols.classHeader ? (row[cols.classHeader] || '').trim() : '';

      if (!classVal && matchesAny(tab.title, ['ધોરણ', 'std', 'class', 'વર્ગ'])) {
        classVal = tab.title;
      }

      const normId = normalizeText(idVal);
      const normName = normalizeText(nameVal);

      // Deduplicate identical student inside the same sheet (e.g. duplicate entry or secondary table below)
      const existingByNameIdx = normName ? seenByName.get(normName) : undefined;
      const existingStudent = existingByNameIdx !== undefined ? allStudents[existingByNameIdx] : undefined;
      const isSamePersonByName =
        existingStudent !== undefined &&
        (!normId || !existingStudent.studentId || normalizeText(existingStudent.studentId) === normId) &&
        (!classVal || !existingStudent.className || normalizeText(existingStudent.className) === normalizeText(classVal)) &&
        (!dobVal || !existingStudent.dob || normalizeText(existingStudent.dob) === normalizeText(dobVal));

      if ((normId && seenById.has(normId)) || isSamePersonByName) {
        return;
      }

      const completionRaw = cols.completionHeader ? (row[cols.completionHeader] || '').trim() : '';
      const gender = classifyGender(genderRaw);
      const completion = classifyCompletion(completionRaw, Boolean(cols.completionHeader), row, cols);

      const genderLabel =
        gender === GenderValue.KUMAR
          ? 'કુમાર'
          : gender === GenderValue.KANYA
          ? 'કન્યા'
          : genderRaw || 'અન્ય';

      const completionLabel =
        completion === CompletionState.COMPLETED
          ? completionRaw || 'માહિતી ભરાવેલ'
          : completion === CompletionState.INCOMPLETE
          ? completionRaw || 'માહિતી ન ભરાવેલ'
          : 'ઉપલબ્ધ';

      const recordIndex = allStudents.length;
      if (normId) seenById.set(normId, recordIndex);
      if (normName) {
        seenByName.set(normName, recordIndex);
        seenByName.set(`${normName}|${normalizeText(classVal)}|${normalizeText(dobVal)}`, recordIndex);
      }

      allStudents.push({
        id: `${tab.title}-${idx + 1}`,
        sourceTab: tab.title,
        rowIndex: idx + 1,
        rawValues: row,
        orderedHeaders: tab.headers,
        name: nameVal,
        rollNo: rollVal,
        studentId: idVal,
        gender,
        genderLabel,
        dob: dobVal,
        className: classVal,
        completion,
        completionLabel,
      });
    });
  }

  return {
    students: allStudents,
    headers: Array.from(mergedHeadersSet),
    detectedColumns: primaryDetectedCols,
  };
}

function buildStudentSummary(
  students: StudentRecord[],
  detectedColumns: DetectedColumns,
  tabs: ParsedSheetTab[]
): StudentSummaryData {
  if (students.length > 0) {
    const hasGenderData =
      Boolean(detectedColumns.genderHeader) || students.some((s) => s.gender !== GenderValue.UNKNOWN);
    const hasBirthDateData = Boolean(detectedColumns.dobHeader) || students.some((s) => s.dob.length > 0);
    const hasCompletionData =
      Boolean(detectedColumns.completionHeader) ||
      students.some((s) => s.completion !== CompletionState.UNKNOWN);
    const hasClassData = students.some((s) => s.className.length > 0);

    const boysCount = hasGenderData ? students.filter((s) => s.gender === GenderValue.KUMAR).length : null;
    const girlsCount = hasGenderData ? students.filter((s) => s.gender === GenderValue.KANYA).length : null;

    const completedCount = hasCompletionData
      ? students.filter((s) => s.completion === CompletionState.COMPLETED).length
      : null;
    const incompleteCount = hasCompletionData
      ? students.filter((s) => s.completion === CompletionState.INCOMPLETE).length
      : null;

    const birthDateCount = hasBirthDateData ? students.filter((s) => s.dob.trim().length > 0).length : null;

    const classMap = new Map<string, ClassBreakdownItem>();
    if (hasClassData) {
      for (const st of students) {
        const key = st.className || 'અન્ય';
        const existing = classMap.get(key) || {
          className: key,
          total: 0,
          boys: 0,
          girls: 0,
          completed: 0,
          incomplete: 0,
        };
        existing.total += 1;
        if (st.gender === GenderValue.KUMAR) existing.boys += 1;
        if (st.gender === GenderValue.KANYA) existing.girls += 1;
        if (st.completion === CompletionState.COMPLETED) existing.completed += 1;
        if (st.completion === CompletionState.INCOMPLETE) existing.incomplete += 1;
        classMap.set(key, existing);
      }
    }

    return {
      totalStudents: students.length,
      completedCount,
      incompleteCount,
      birthDateCount,
      boysCount,
      girlsCount,
      classBreakdown: Array.from(classMap.values()),
      hasStudentRows: true,
      hasCompletionData,
      hasGenderData,
      hasBirthDateData,
      hasClassData,
    };
  }

  let totalStudents: number | null = null;
  let completedCount: number | null = null;
  let incompleteCount: number | null = null;
  let boysCount: number | null = null;
  let girlsCount: number | null = null;

  for (const tab of tabs) {
    if (tab.isEmpty) continue;
    const pairs = extractKeyValuePairsFromGrid(tab.rawGrid);
    for (const pair of pairs) {
      const num = parseInt(pair.value.replace(/[^\d]/g, ''), 10);
      if (Number.isNaN(num)) continue;
      if (totalStudents === null && matchesAny(pair.label, ['કુલ વિદ્યાર્થી', 'total student'])) {
        totalStudents = num;
      } else if (completedCount === null && matchesAny(pair.label, ['માહિતી ભરાવેલ', 'completed'])) {
        completedCount = num;
      } else if (incompleteCount === null && matchesAny(pair.label, ['માહિતી ન ભરાવેલ', 'incomplete', 'pending'])) {
        incompleteCount = num;
      } else if (boysCount === null && matchesAny(pair.label, ['કુમાર', 'boys', 'male'])) {
        boysCount = num;
      } else if (girlsCount === null && matchesAny(pair.label, ['કન્યા', 'girls', 'female'])) {
        girlsCount = num;
      }
    }
  }

  return {
    totalStudents,
    completedCount,
    incompleteCount,
    birthDateCount: null,
    boysCount,
    girlsCount,
    classBreakdown: [],
    hasStudentRows: false,
    hasCompletionData: completedCount !== null || incompleteCount !== null,
    hasGenderData: boysCount !== null || girlsCount !== null,
    hasBirthDateData: false,
    hasClassData: false,
  };
}

export function mapSpreadsheetResponse(raw: RawSpreadsheetResponse): MappedSpreadsheetData {
  const parsedTabs = raw.tabs.map(parseTab);
  const schoolInfo = detectSchoolInfo(parsedTabs);
  const { students, headers, detectedColumns } = extractStudentsFromTabs(parsedTabs);
  const studentSummary = buildStudentSummary(students, detectedColumns, parsedTabs);

  return {
    spreadsheetId: raw.spreadsheetId,
    spreadsheetTitle: raw.spreadsheetTitle,
    fetchedAt: raw.fetchedAt,
    sourceMode: raw.sourceMode,
    tabs: parsedTabs,
    schoolInfo,
    studentSummary,
    students,
    studentHeaders: headers,
    detectedColumns,
  };
}
