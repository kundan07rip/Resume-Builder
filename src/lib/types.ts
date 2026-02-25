// Shared types for the resume builder
export interface PersonalInfo {
    name: string;
    location: string;
    email: string;
    phone: string;
    linkedin: string;
    github: string;
    photo: File | null;
    photoBuffer: ArrayBuffer | null;
}

export interface Education {
    id: string;
    institution: string;
    degree: string;
    year: string;
    score: string;
}

export interface SkillCategory {
    id: string;
    category: string;
    items: string;
}

export interface Project {
    id: string;
    title: string;
    link: string;
    bullets: string[];
}

export interface ResumeData {
    personalInfo: PersonalInfo;
    summary: string;
    education: Education[];
    skills: SkillCategory[];
    projects: Project[];
    certifications: string[];
    achievements: string[];
}
