// Core data model for EvenWeek.
// Students are never stored one by one. A "group" is an anonymous set of
// students who take exactly the same courses, so they share the same load.

export type AssessmentType = 'exam' | 'project' | 'essay' | 'quiz';

/** ISO date string, YYYY-MM-DD. */
export type IsoDate = string;

export interface Course {
  id: string;
  name: string;
  /** Days the class meets: 1 = Monday ... 5 = Friday. */
  meetingDays: number[];
}

export interface Group {
  id: string;
  /** Short anonymous label, e.g. "HL Math + Physics + CS". */
  label: string;
  /** Number of students in this course combination. */
  size: number;
  courseIds: string[];
}

export interface Assessment {
  id: string;
  courseId: string;
  type: AssessmentType;
  date: IsoDate;
  title?: string;
}

export interface Settings {
  /** Load points per assessment type. */
  weights: Record<AssessmentType, number>;
  /**
   * How preparation spreads over the days before an assessment.
   * kernel[0] is the assessment day, kernel[1] the day before, and so on.
   */
  kernel: number[];
  /** A week is overloaded when it carries more than this many exams' worth of load. */
  overloadAtExams: number;
  /** School rule: the most exams one student may sit on a single day. */
  maxExamsPerDay: number;
}

export interface Dataset {
  courses: Course[];
  groups: Group[];
  assessments: Assessment[];
  settings: Settings;
}

export const DEFAULT_SETTINGS: Settings = {
  weights: { exam: 3, project: 2, essay: 2, quiz: 1 },
  kernel: [1, 0.6, 0.3],
  overloadAtExams: 2,
  maxExamsPerDay: 2,
};
