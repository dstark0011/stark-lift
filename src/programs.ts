// Built-in starter programs. Exercises are matched by name against the library.
// Each exercise: [name, sets, reps or seconds]
export interface ProgramDay {
  title: string;
  exercises: [string, number, number][];
}
export interface Program {
  id: string;
  name: string;
  level: string;
  daysPerWeek: number;
  goal: string;
  description: string;
  days: ProgramDay[];
}

export const PROGRAMS: Program[] = [
  {
    id: 'ppl',
    name: 'Push Pull Legs',
    level: 'Intermediate',
    daysPerWeek: 6,
    goal: 'Hypertrophy',
    description: 'Classic 3-day split run twice a week. Each muscle trained twice weekly with plenty of volume.',
    days: [
      {
        title: 'Push',
        exercises: [
          ['Barbell Bench Press - Medium Grip', 4, 6],
          ['Standing Overhead Press (Barbell)', 3, 8],
          ['Incline Bench Press (Dumbbell)', 3, 10],
          ['Lateral Raise (Cable)', 3, 15],
          ['Triceps Pushdown (Rope)', 3, 12],
          ['Overhead Triceps Extension (Cable)', 3, 12],
        ],
      },
      {
        title: 'Pull',
        exercises: [
          ['Barbell Deadlift', 3, 5],
          ['Pull Up', 3, 8],
          ['Seated Cable Rows', 3, 10],
          ['Face Pull (Cable)', 3, 15],
          ['Barbell Curl', 3, 10],
          ['Hammer Curls', 3, 12],
        ],
      },
      {
        title: 'Legs',
        exercises: [
          ['Barbell Squat', 4, 6],
          ['Romanian Deadlift', 3, 8],
          ['Leg Press', 3, 12],
          ['Seated Leg Curl (Machine)', 3, 12],
          ['Leg Extension (Machine)', 3, 15],
          ['Standing Calf Raise (Machine)', 4, 12],
        ],
      },
    ],
  },
  {
    id: 'ul',
    name: 'Upper / Lower',
    level: 'Beginner–Intermediate',
    daysPerWeek: 4,
    goal: 'Strength & size',
    description: 'Four days a week alternating upper and lower body, mixing heavy compounds with accessories.',
    days: [
      {
        title: 'Upper A',
        exercises: [
          ['Barbell Bench Press - Medium Grip', 4, 6],
          ['Bent Over Barbell Row', 4, 6],
          ['Seated Overhead Press (Dumbbell)', 3, 10],
          ['Lat Pulldown (Cable)', 3, 10],
          ['Triceps Pushdown (Rope)', 3, 12],
          ['Dumbbell Bicep Curl', 3, 12],
        ],
      },
      {
        title: 'Lower A',
        exercises: [
          ['Barbell Squat', 4, 5],
          ['Romanian Deadlift', 3, 8],
          ['Walking Lunge (Dumbbell)', 3, 10],
          ['Seated Leg Curl (Machine)', 3, 12],
          ['Standing Calf Raise (Machine)', 4, 12],
          ['Hanging Leg Raise', 3, 12],
        ],
      },
      {
        title: 'Upper B',
        exercises: [
          ['Standing Overhead Press (Barbell)', 4, 6],
          ['Pull Up', 4, 8],
          ['Incline Bench Press (Dumbbell)', 3, 10],
          ['Chest Supported Row (Dumbbell)', 3, 10],
          ['Lateral Raise (Dumbbell)', 3, 15],
          ['Face Pull (Cable)', 3, 15],
        ],
      },
      {
        title: 'Lower B',
        exercises: [
          ['Barbell Deadlift', 3, 5],
          ['Front Barbell Squat', 3, 8],
          ['Barbell Hip Thrust', 3, 10],
          ['Leg Extension (Machine)', 3, 15],
          ['Seated Calf Raise (Machine)', 4, 15],
          ['Cable Crunch', 3, 15],
        ],
      },
    ],
  },
  {
    id: 'fb',
    name: 'Full Body 3×',
    level: 'Beginner',
    daysPerWeek: 3,
    goal: 'General strength',
    description: 'Three full-body sessions a week. Simple, efficient and ideal around a busy schedule.',
    days: [
      {
        title: 'Full Body A',
        exercises: [
          ['Barbell Squat', 3, 8],
          ['Barbell Bench Press - Medium Grip', 3, 8],
          ['Bent Over Barbell Row', 3, 8],
          ['Lateral Raise (Dumbbell)', 2, 15],
          ['Plank', 3, 45],
        ],
      },
      {
        title: 'Full Body B',
        exercises: [
          ['Romanian Deadlift', 3, 8],
          ['Seated Overhead Press (Dumbbell)', 3, 10],
          ['Lat Pulldown (Cable)', 3, 10],
          ['Leg Press', 3, 12],
          ['Hanging Knee Raise', 3, 12],
        ],
      },
      {
        title: 'Full Body C',
        exercises: [
          ['Front Barbell Squat', 3, 8],
          ['Incline Bench Press (Dumbbell)', 3, 10],
          ['Seated Row (Machine)', 3, 10],
          ['Barbell Hip Thrust', 3, 10],
          ['Dumbbell Bicep Curl', 2, 12],
          ['Triceps Pushdown (Rope)', 2, 12],
        ],
      },
    ],
  },
  {
    id: '5x5',
    name: 'Strength 5×5',
    level: 'Beginner',
    daysPerWeek: 3,
    goal: 'Strength',
    description: 'Alternate workouts A and B, three times a week. Add weight every session you complete all reps.',
    days: [
      {
        title: '5×5 Workout A',
        exercises: [
          ['Barbell Squat', 5, 5],
          ['Barbell Bench Press - Medium Grip', 5, 5],
          ['Bent Over Barbell Row', 5, 5],
        ],
      },
      {
        title: '5×5 Workout B',
        exercises: [
          ['Barbell Squat', 5, 5],
          ['Standing Overhead Press (Barbell)', 5, 5],
          ['Barbell Deadlift', 1, 5],
        ],
      },
    ],
  },
  {
    id: 'home',
    name: 'Dumbbell Home Workout',
    level: 'Beginner',
    daysPerWeek: 3,
    goal: 'Fitness',
    description: 'Just a pair of dumbbells and a bench. Great for travel or a garden gym.',
    days: [
      {
        title: 'DB Upper',
        exercises: [
          ['Dumbbell Bench Press', 4, 10],
          ['One-Arm Dumbbell Row', 4, 10],
          ['Seated Overhead Press (Dumbbell)', 3, 10],
          ['Lateral Raise (Dumbbell)', 3, 15],
          ['Hammer Curls', 3, 12],
          ['Overhead Triceps Extension (Dumbbell)', 3, 12],
        ],
      },
      {
        title: 'DB Lower',
        exercises: [
          ['Goblet Squat', 4, 12],
          ['Romanian Deadlift (Dumbbell)', 4, 10],
          ['Bulgarian Split Squat (Dumbbell)', 3, 10],
          ['Calf Raise (Dumbbell)', 4, 15],
          ['Dead Bug', 3, 12],
        ],
      },
      {
        title: 'DB Full Body',
        exercises: [
          ['Thruster (Dumbbell)', 3, 12],
          ['Push Up', 3, 15],
          ['Chest Supported Row (Dumbbell)', 3, 12],
          ['Walking Lunge (Dumbbell)', 3, 12],
          ['Plank', 3, 60],
        ],
      },
    ],
  },
];
