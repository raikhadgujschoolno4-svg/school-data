export enum AppScreen {
  SCHOOL_INFO = 'school_info',
  STUDENT_SUMMARY = 'student_summary',
  STUDENT_DETAILS = 'student_details',
  ALL_TABS = 'all_tabs',
  ABOUT = 'about',
}

export enum StudentCategoryFilter {
  ALL = 'all',
  COMPLETED = 'completed',
  INCOMPLETE = 'incomplete',
  BOYS = 'boys',
  GIRLS = 'girls',
  BIRTH_DATE = 'birth_date',
  BY_CLASS = 'by_class',
}

export enum GenderValue {
  KUMAR = 'kumar',
  KANYA = 'kanya',
  OTHER = 'other',
  UNKNOWN = 'unknown',
}

export enum CompletionState {
  COMPLETED = 'completed',
  INCOMPLETE = 'incomplete',
  UNKNOWN = 'unknown',
}

export interface SchoolFieldItem {
  key: string;
  label: string;
  value: string;
  iconKey: 'school' | 'calendar' | 'class' | 'village' | 'taluka' | 'teacher' | 'info';
}

export interface SchoolInfoData {
  schoolName?: string;
  academicYear?: string;
  standardAndClass?: string;
  village?: string;
  taluka?: string;
  classTeacher?: string;
  extraFields: SchoolFieldItem[];
  hasAnyData: boolean;
}

export interface DetectedColumns {
  nameHeader?: string;
  rollNoHeader?: string;
  studentIdHeader?: string;
  genderHeader?: string;
  dobHeader?: string;
  classHeader?: string;
  completionHeader?: string;
}

export interface StudentRecord {
  id: string;
  sourceTab: string;
  rowIndex: number;
  rawValues: Record<string, string>;
  orderedHeaders: string[];
  name: string;
  rollNo: string;
  studentId: string;
  gender: GenderValue;
  genderLabel: string;
  dob: string;
  className: string;
  completion: CompletionState;
  completionLabel: string;
}

export interface ClassBreakdownItem {
  className: string;
  total: number;
  boys: number;
  girls: number;
  completed: number;
  incomplete: number;
}

export interface StudentSummaryData {
  totalStudents: number | null;
  completedCount: number | null;
  incompleteCount: number | null;
  birthDateCount: number | null;
  boysCount: number | null;
  girlsCount: number | null;
  classBreakdown: ClassBreakdownItem[];
  hasStudentRows: boolean;
  hasCompletionData: boolean;
  hasGenderData: boolean;
  hasBirthDateData: boolean;
  hasClassData: boolean;
}

export interface ParsedSheetTab {
  sheetId: number;
  title: string;
  headers: string[];
  rows: Record<string, string>[];
  rawGrid: string[][];
  isEmpty: boolean;
  detectedRole: 'school_info' | 'students' | 'summary' | 'other';
}

export interface MappedSpreadsheetData {
  spreadsheetId: string;
  spreadsheetTitle: string;
  fetchedAt: string;
  sourceMode: 'oauth' | 'public';
  tabs: ParsedSheetTab[];
  schoolInfo: SchoolInfoData;
  studentSummary: StudentSummaryData;
  students: StudentRecord[];
  studentHeaders: string[];
  detectedColumns: DetectedColumns;
}

export interface SheetErrorState {
  code: 'AUTH_REQUIRED' | 'FORBIDDEN' | 'NOT_FOUND' | 'NETWORK_ERROR' | 'API_ERROR';
  titleGu: string;
  messageGu: string;
  detail?: string;
}

export interface StudentFilterCriteria {
  category: StudentCategoryFilter;
  selectedClass: string;
  searchQuery: string;
  genderFilter: 'all' | GenderValue.KUMAR | GenderValue.KANYA;
  completionFilter: 'all' | CompletionState.COMPLETED | CompletionState.INCOMPLETE;
  sortBy: 'default' | 'name_asc' | 'name_desc' | 'roll_asc' | 'dob_asc';
}
