import { courseFormats, type CourseFormat } from './model';

export function CourseTags({ values }: { values: CourseFormat[] }) {
  return <span className="course-tags">{values.map(value => <span key={value} className="level">{courseFormats[value]}</span>)}</span>;
}
