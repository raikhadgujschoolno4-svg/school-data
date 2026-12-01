export enum ExportFormat {
  EXCEL = 'xlsx',
  PDF = 'pdf',
  CSV = 'csv',
}

export enum ExportScope {
  CURRENT_SCREEN = 'current_screen',
  COMPLETE_SCHOOL = 'complete_school',
  ALL_STUDENTS = 'all_students',
  KUMAR = 'kumar',
  KANYA = 'kanya',
  BIRTH_DATE = 'birth_date',
  COMPLETED = 'completed',
  INCOMPLETE = 'incomplete',
  FILTERED_RESULTS = 'filtered_results',
}

export interface ExportTableSection {
  sheetName: string;
  titleGu: string;
  headers: string[];
  rows: string[][];
}

export interface ExportDataset {
  fileNameBase: string;
  reportTitleGu: string;
  schoolName?: string;
  academicYear?: string;
  totalRecordCount: number;
  generatedAtGu: string;
  sections: ExportTableSection[];
}

export interface ExportOptionInfo {
  scope: ExportScope;
  labelGu: string;
  descriptionGu: string;
  count: number;
  available: boolean;
}
