import type { Selection } from './model';
import { courses, type Level } from './templates';

export const scienceCourses = courses.filter(course => course.group === 4);
export type Track = '' | 'math' | 'english';
export type Choices = { track: Track; higherScience: string; standardScience: string; singleScience: string; singleLevel: '' | Level; society: string; societyLevel: '' | Level };
const isScience = (id: string) => scienceCourses.some(course => course.id === id);

export function initialChoices(saved: Selection = {}): Choices {
  const track = saved.math === 'HL' && saved.englishb === 'SL' ? 'math' : saved.math === 'SL' && saved.englishb === 'HL' ? 'english' : '';
  const sciences = scienceCourses.filter(course => saved[course.id]);
  const social = ['history', 'economics'].filter(id => saved[id]);
  const singleScience = track === 'english' && sciences.length === 1 ? sciences[0].id : '';
  return {
    track,
    higherScience: track === 'math' ? sciences.find(course => saved[course.id] === 'HL')?.id ?? '' : '',
    standardScience: track === 'math' ? sciences.find(course => saved[course.id] === 'SL')?.id ?? '' : '',
    singleScience, singleLevel: saved[singleScience] ?? '',
    society: social.length === 1 ? social[0] : '', societyLevel: social.length === 1 ? saved[social[0]] ?? '' : '',
  };
}

export function enrollment(choices: Choices) {
  const { track, higherScience, standardScience, singleScience, singleLevel, society, societyLevel } = choices;
  const selected: Selection = { langlit: 'HL' };
  let scienceReady = false;
  if (track === 'math') {
    selected.math = 'HL'; selected.englishb = 'SL';
    if (isScience(higherScience)) selected[higherScience] = 'HL';
    if (isScience(standardScience) && standardScience !== higherScience) selected[standardScience] = 'SL';
    scienceReady = !!selected[higherScience] && selected[standardScience] === 'SL';
  } else if (track === 'english') {
    selected.englishb = 'HL'; selected.math = 'SL';
    if (isScience(singleScience) && singleLevel) {
      selected[singleScience] = singleLevel;
      selected.theatre = 'SL';
      scienceReady = true;
    }
  }
  const societyReady = (society === 'history' || society === 'economics') && !!societyLevel;
  if (societyReady && societyLevel) selected[society] = societyLevel;
  const hl = Object.values(selected).filter(level => level === 'HL').length;
  const sl = Object.values(selected).filter(level => level === 'SL').length;
  const complete = !!track && scienceReady && societyReady;
  return { selected, hl, sl, complete, scienceReady, societyReady };
}
