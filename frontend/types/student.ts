export type Gender = 'MALE' | 'FEMALE' | 'OTHER';

export type Objective = 'HYPERTROPHY' | 'WEIGHT_LOSS' | 'HEALTH' | 'ENDURANCE' | 'STRENGTH';

export type InjuryType = 'JOINT' | 'MUSCLE' | 'TENDON' | 'LIGAMENT' | 'BONE' | 'OTHER';

export type Severity = 'MILD' | 'MODERATE' | 'SEVERE';

export interface StudentProfile {
  id: string;
  userId: string;
  personalTrainerId?: string;
  birthDate?: string;
  height?: number;
  gender?: Gender;
  objective?: Objective;
  injuries?: string[];
  dietaryRestrictions?: string[];
  preferences?: string[];
  createdAt: string;
  updatedAt: string;
  user?: {
    id: string;
    email: string;
    name: string;
    avatar?: string;
  };
  personalTrainer?: {
    id: string;
    user: {
      id: string;
      name: string;
      email: string;
    };
  };
  studentInjuries?: StudentInjury[];
}

export interface StudentInjury {
  id: string;
  studentId: string;
  injuryType: InjuryType;
  bodyPart: string;
  description?: string;
  severity: Severity;
  restrictions?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

export interface UpdateStudentProfileData {
  birthDate?: string;
  height?: number;
  gender?: Gender;
  objective?: Objective;
  dietaryRestrictions?: string[];
  preferences?: string[];
}








