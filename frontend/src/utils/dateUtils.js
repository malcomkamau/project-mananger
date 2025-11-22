import { addDays, isWeekend, isSameDay, format, parseISO } from 'date-fns';

// Kenyan Holidays (Fixed dates)
const FIXED_HOLIDAYS = [
  { month: 0, day: 1, name: 'New Year\'s Day' },
  { month: 4, day: 1, name: 'Labour Day' },
  { month: 5, day: 1, name: 'Madaraka Day' },
  { month: 9, day: 10, name: 'Huduma Day' },
  { month: 9, day: 20, name: 'Mashujaa Day' },
  { month: 11, day: 12, name: 'Jamhuri Day' },
  { month: 11, day: 25, name: 'Christmas Day' },
  { month: 11, day: 26, name: 'Boxing Day' },
];

// Helper to check if a date is a holiday
export const isHoliday = (date) => {
  const d = new Date(date);
  const month = d.getMonth();
  const day = d.getDate();

  return FIXED_HOLIDAYS.some(h => h.month === month && h.day === day);
};

// Helper to check if a date is a non-working day (Weekend or Holiday)
export const isNonWorkingDay = (date) => {
  return isWeekend(date) || isHoliday(date);
};

// Get list of non-working days in a range
export const getNonWorkingDaysInRange = (startDate, endDate) => {
  const start = new Date(startDate);
  const end = new Date(endDate);
  const nonWorkingDays = [];

  let current = start;
  while (current <= end) {
    if (isNonWorkingDay(current)) {
      nonWorkingDays.push(new Date(current));
    }
    current = addDays(current, 1);
  }

  return nonWorkingDays;
};

// Calculate end date based on working days
export const addWorkingDays = (startDate, days) => {
  let current = new Date(startDate);
  let daysAdded = 0;

  while (daysAdded < days) {
    current = addDays(current, 1);
    if (!isNonWorkingDay(current)) {
      daysAdded++;
    }
  }

  return current;
};

// Adjust end date to skip non-working days (preserving duration)
export const adjustEndDateForNonWorkingDays = (startDate, endDate) => {
  const start = new Date(startDate);
  const end = new Date(endDate);
  
  // Calculate duration in calendar days
  const durationInMs = end.getTime() - start.getTime();
  const durationInDays = Math.ceil(durationInMs / (1000 * 60 * 60 * 24));
  
  // If duration is 0 (same day), just check that day
  if (durationInDays === 0) {
    let current = start;
    while (isNonWorkingDay(current)) {
      current = addDays(current, 1);
    }
    return current;
  }

  // Calculate working days in the original range
  let workingDays = 0;
  let current = start;
  // We count the start day if it's a working day
  if (!isNonWorkingDay(current)) workingDays++;

  // Loop through to end date
  while (current < end) {
    current = addDays(current, 1);
    if (!isNonWorkingDay(current)) {
      workingDays++;
    }
  }

  // Now find the new end date that gives us the same number of working days
  // Reset current to start
  current = start;
  let count = !isNonWorkingDay(current) ? 1 : 0;
  
  // If we start on a non-working day, we need to find the first working day
  while (isNonWorkingDay(current)) {
    current = addDays(current, 1);
    count = 1; // First working day counts as 1
  }

  // If we needed 0 working days (weird case), return current
  if (workingDays === 0) return current;

  // Add remaining working days
  while (count < workingDays) {
    current = addDays(current, 1);
    if (!isNonWorkingDay(current)) {
      count++;
    }
  }

  return current;
};
