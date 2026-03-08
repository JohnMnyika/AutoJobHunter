export type User = {
  id: string;
  email: string;
  fullName: string;
  location?: string;
  desiredSalary?: number;
};

export type JobMatch = {
  id: string;
  matchScore: number;
  job: {
    id: string;
    jobTitle: string;
    company: string;
    location?: string;
    salary?: string;
    applicationLink: string;
    source: string;
  };
};

export type Application = {
  id: string;
  status: string;
  appliedAt?: string;
  interviewAt?: string;
  rejectionReason?: string;
  job: {
    jobTitle: string;
    company: string;
    location?: string;
  };
};
