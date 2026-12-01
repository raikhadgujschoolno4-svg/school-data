import {
  CompletionState,
  GenderValue,
  StudentCategoryFilter,
  type StudentFilterCriteria,
  type StudentRecord,
} from '../types/school';

export function filterAndSortStudents(
  students: StudentRecord[],
  criteria: StudentFilterCriteria
): StudentRecord[] {
  const query = criteria.searchQuery.trim().toLowerCase();

  const filtered = students.filter((student) => {
    // 1. Primary Category Filter from Screen 2 card selection
    switch (criteria.category) {
      case StudentCategoryFilter.BOYS:
        if (student.gender !== GenderValue.KUMAR) return false;
        break;
      case StudentCategoryFilter.GIRLS:
        if (student.gender !== GenderValue.KANYA) return false;
        break;
      case StudentCategoryFilter.COMPLETED:
        if (student.completion !== CompletionState.COMPLETED) return false;
        break;
      case StudentCategoryFilter.INCOMPLETE:
        if (student.completion !== CompletionState.INCOMPLETE) return false;
        break;
      case StudentCategoryFilter.BIRTH_DATE:
        if (!student.dob.trim()) return false;
        break;
      case StudentCategoryFilter.BY_CLASS:
        if (criteria.selectedClass && student.className !== criteria.selectedClass) return false;
        break;
      case StudentCategoryFilter.ALL:
      default:
        break;
    }

    // 2. Secondary Class Filter
    if (criteria.selectedClass && criteria.category !== StudentCategoryFilter.BY_CLASS) {
      if (student.className !== criteria.selectedClass) return false;
    }

    // 3. Secondary Gender Filter
    if (criteria.genderFilter !== 'all' && student.gender !== criteria.genderFilter) {
      return false;
    }

    // 4. Secondary Completion Filter
    if (criteria.completionFilter !== 'all' && student.completion !== criteria.completionFilter) {
      return false;
    }

    // 5. Search Query across all non-empty spreadsheet values
    if (query) {
      const searchableText = [
        student.name,
        student.rollNo,
        student.studentId,
        student.className,
        student.dob,
        ...Object.values(student.rawValues),
      ]
        .join(' ')
        .toLowerCase();

      if (!searchableText.includes(query)) return false;
    }

    return true;
  });

  // 6. Sorting
  const sorted = [...filtered];
  if (criteria.sortBy === 'name_asc') {
    sorted.sort((a, b) => a.name.localeCompare(b.name, 'gu'));
  } else if (criteria.sortBy === 'name_desc') {
    sorted.sort((a, b) => b.name.localeCompare(a.name, 'gu'));
  } else if (criteria.sortBy === 'roll_asc') {
    sorted.sort((a, b) => {
      const numA = parseInt(a.rollNo.replace(/[^\d]/g, ''), 10);
      const numB = parseInt(b.rollNo.replace(/[^\d]/g, ''), 10);
      if (!Number.isNaN(numA) && !Number.isNaN(numB)) return numA - numB;
      return a.rollNo.localeCompare(b.rollNo, 'gu');
    });
  } else if (criteria.sortBy === 'dob_asc') {
    sorted.sort((a, b) => a.dob.localeCompare(b.dob));
  }

  return sorted;
}

export function getCategoryTitleGu(
  category: StudentCategoryFilter,
  selectedClass?: string
): string {
  switch (category) {
    case StudentCategoryFilter.BOYS:
      return 'કુમાર (વિદ્યાર્થીઓ)';
    case StudentCategoryFilter.GIRLS:
      return 'કન્યા (વિદ્યાર્થિનીઓ)';
    case StudentCategoryFilter.COMPLETED:
      return 'માહિતી ભરાવેલ વિદ્યાર્થીઓ';
    case StudentCategoryFilter.INCOMPLETE:
      return 'માહિતી ન ભરાવેલ વિદ્યાર્થીઓ';
    case StudentCategoryFilter.BIRTH_DATE:
      return 'જન્મ તારીખ મુજબ માહિતી';
    case StudentCategoryFilter.BY_CLASS:
      return selectedClass ? `${selectedClass} ના વિદ્યાર્થીઓ` : 'વર્ગ પ્રમાણે વિદ્યાર્થીઓ';
    case StudentCategoryFilter.ALL:
    default:
      return 'કુલ વિદ્યાર્થીઓની વિગત';
  }
}
