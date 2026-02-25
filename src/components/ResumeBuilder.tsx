'use client';
import { useState, useRef, useEffect, useCallback } from 'react';
import {
    Plus, Trash2, Download, Sparkles, User, BookOpen, Wrench,
    FolderKanban, Award, Trophy, FileText, Camera, ChevronDown, ChevronUp,
} from 'lucide-react';
import ApiKeyModal from './ApiKeyModal';
import { enhanceText, hasStoredApiKey } from '@/lib/aiEnhance';
import { generateDocx } from '@/lib/docxGenerator';
import { generatePdf } from '@/lib/pdfGenerator';
import type { PersonalInfo, Education, SkillCategory, Project, ResumeData } from '@/lib/types';

export type { PersonalInfo, Education, SkillCategory, Project, ResumeData };

// ─── Scroll reveal ────────────────────────────────────────────────────────────
function useReveal() {
    useEffect(() => {
        const els = document.querySelectorAll('.reveal');
        const io = new IntersectionObserver(
            entries => entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('visible'); }),
            { threshold: 0.1 }
        );
        els.forEach(el => io.observe(el));
        return () => io.disconnect();
    }, []);
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
const initEdu = (): Education => ({ id: crypto.randomUUID(), institution: '', degree: '', year: '', score: '' });
const initSkill = (): SkillCategory => ({ id: crypto.randomUUID(), category: '', items: '' });
const initProject = (): Project => ({ id: crypto.randomUUID(), title: '', link: '', bullets: [''] });

const INITIAL: ResumeData = {
    personalInfo: { name: '', location: '', email: '', phone: '', linkedin: '', github: '', photo: null, photoBuffer: null },
    summary: '',
    education: [initEdu()],
    skills: [
        { id: crypto.randomUUID(), category: 'Languages', items: '' },
        { id: crypto.randomUUID(), category: 'Frameworks', items: '' },
        { id: crypto.randomUUID(), category: 'Tools', items: '' },
    ],
    projects: [initProject()],
    certifications: [''],
    achievements: [''],
};

// ─── Section Card ─────────────────────────────────────────────────────────────
function SectionCard({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
    const [open, setOpen] = useState(true);
    return (
        <div className="pu-card reveal">
            <button className="card-header-btn" onClick={() => setOpen(v => !v)}>
                <span className="card-section-title">
                    <span className="icon-wrap">{icon}</span>
                    {title}
                </span>
                <span style={{ color: '#718096' }}>{open ? <ChevronUp size={14} /> : <ChevronDown size={14} />}</span>
            </button>
            {open && <div className="card-divider" />}
            {open && children}
        </div>
    );
}

// ─── Polish (enhance) button ──────────────────────────────────────────────────
function PolishBtn({ text, onEnhance, onNeedKey, onLocalEnhance }: {
    text: string;
    onEnhance: (r: string) => void;
    onNeedKey: (cb: (key: string) => void, local: () => void) => void;
    onLocalEnhance: () => void;
}) {
    const [loading, setLoading] = useState(false);

    async function handleClick() {
        if (!text.trim() || loading) return;
        setLoading(true);
        try {
            const r = await enhanceText(text);
            onEnhance(r);
        } catch (err) {
            const msg = err instanceof Error ? err.message : '';
            if (msg === 'NO_API_KEY') {
                onNeedKey(
                    async (key) => { try { onEnhance(await enhanceText(text, key)); } catch (e2) { alert(e2 instanceof Error ? e2.message : 'Failed'); } },
                    onLocalEnhance
                );
            } else { alert(msg || 'Enhancement failed'); }
        } finally { setLoading(false); }
    }

    return (
        <button
            className={`polish-btn${loading ? ' loading' : ''}`}
            onClick={handleClick}
            disabled={loading || !text.trim()}
            title="Polish this text"
        >
            {loading ? <span style={{ fontSize: '9px' }}>…</span> : <Sparkles size={12} />}
        </button>
    );
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function ResumeBuilder() {
    const [data, setData] = useState<ResumeData>(INITIAL);
    const [showApiModal, setShowApiModal] = useState(false);
    const [apiKeyCb, setApiKeyCb] = useState<((k: string) => void) | null>(null);
    const [localCb, setLocalCb] = useState<(() => void) | null>(null);
    const [generating, setGenerating] = useState<'docx' | 'pdf' | null>(null);
    const photoInputRef = useRef<HTMLInputElement>(null);

    useReveal();

    // Personal info
    const setPI = (k: keyof PersonalInfo, v: string) =>
        setData(d => ({ ...d, personalInfo: { ...d.personalInfo, [k]: v } }));
    const setSummary = (v: string) => setData(d => ({ ...d, summary: v }));

    // Education
    const addEdu = () => setData(d => ({ ...d, education: [...d.education, initEdu()] }));
    const removeEdu = (id: string) => setData(d => ({ ...d, education: d.education.filter(e => e.id !== id) }));
    const updateEdu = (id: string, k: keyof Education, v: string) =>
        setData(d => ({ ...d, education: d.education.map(e => e.id === id ? { ...e, [k]: v } : e) }));

    // Skills
    const addSkill = () => setData(d => ({ ...d, skills: [...d.skills, initSkill()] }));
    const removeSkill = (id: string) => setData(d => ({ ...d, skills: d.skills.filter(s => s.id !== id) }));
    const updateSkill = (id: string, k: keyof SkillCategory, v: string) =>
        setData(d => ({ ...d, skills: d.skills.map(s => s.id === id ? { ...s, [k]: v } : s) }));

    // Projects
    const addProject = () => setData(d => ({ ...d, projects: [...d.projects, initProject()] }));
    const removeProject = (id: string) => setData(d => ({ ...d, projects: d.projects.filter(p => p.id !== id) }));
    const updateProject = (id: string, k: keyof Project, v: string) =>
        setData(d => ({ ...d, projects: d.projects.map(p => p.id === id ? { ...p, [k]: v } : p) }));
    const addBullet = (id: string) =>
        setData(d => ({ ...d, projects: d.projects.map(p => p.id === id ? { ...p, bullets: [...p.bullets, ''] } : p) }));
    const removeBullet = (id: string, bi: number) =>
        setData(d => ({ ...d, projects: d.projects.map(p => p.id === id ? { ...p, bullets: p.bullets.filter((_, i) => i !== bi) } : p) }));
    const updateBullet = (id: string, bi: number, v: string) =>
        setData(d => ({ ...d, projects: d.projects.map(p => p.id === id ? { ...p, bullets: p.bullets.map((b, i) => i === bi ? v : b) } : p) }));
    const enhanceBullet = useCallback((id: string, bi: number, v: string) =>
        setData(d => ({ ...d, projects: d.projects.map(p => p.id === id ? { ...p, bullets: p.bullets.map((b, i) => i === bi ? v : b) } : p) })), []);

    // Certs / Achievements
    const addCert = () => setData(d => ({ ...d, certifications: [...d.certifications, ''] }));
    const removeCert = (i: number) => setData(d => ({ ...d, certifications: d.certifications.filter((_, idx) => idx !== i) }));
    const updateCert = (i: number, v: string) => setData(d => ({ ...d, certifications: d.certifications.map((c, idx) => idx === i ? v : c) }));
    const addAch = () => setData(d => ({ ...d, achievements: [...d.achievements, ''] }));
    const removeAch = (i: number) => setData(d => ({ ...d, achievements: d.achievements.filter((_, idx) => idx !== i) }));
    const updateAch = (i: number, v: string) => setData(d => ({ ...d, achievements: d.achievements.map((a, idx) => idx === i ? v : a) }));

    // Photo
    async function onPhotoChange(e: React.ChangeEvent<HTMLInputElement>) {
        const file = e.target.files?.[0];
        if (!file) return;
        const buf = await file.arrayBuffer();
        setData(d => ({ ...d, personalInfo: { ...d.personalInfo, photo: file, photoBuffer: buf } }));
    }
    function removePhoto() {
        setData(d => ({ ...d, personalInfo: { ...d.personalInfo, photo: null, photoBuffer: null } }));
        if (photoInputRef.current) photoInputRef.current.value = '';
    }

    // API key modal
    function requestApiKey(keyCb: (k: string) => void, localFn: () => void) {
        setApiKeyCb(() => keyCb); setLocalCb(() => localFn); setShowApiModal(true);
    }
    function onApiKeySaved(k: string) { setShowApiModal(false); apiKeyCb?.(k); setApiKeyCb(null); setLocalCb(null); }
    function onUseLocal() { setShowApiModal(false); localCb?.(); setApiKeyCb(null); setLocalCb(null); }

    // Download Word
    async function handleDownloadDocx() {
        setGenerating('docx');
        try { await generateDocx(data); }
        catch (e) { alert('Could not generate Word file: ' + (e instanceof Error ? e.message : e)); }
        finally { setGenerating(null); }
    }

    // Download PDF
    async function handleDownloadPdf() {
        setGenerating('pdf');
        try { await generatePdf(data); }
        catch (e) { alert('Could not generate PDF file: ' + (e instanceof Error ? e.message : e)); }
        finally { setGenerating(null); }
    }

    return (
        <>
            {showApiModal && (
                <ApiKeyModal
                    onClose={() => { setShowApiModal(false); setApiKeyCb(null); setLocalCb(null); }}
                    onSave={onApiKeySaved}
                    onUseLocal={onUseLocal}
                />
            )}

            {/* Page heading */}
            <div style={{ marginBottom: '1.5rem' }}>
                <h1 className="page-title">Resume Builder</h1>
                <span className="page-subtitle">Fill in your details and download a professional Word document</span>
            </div>

            {/* ── PERSONAL INFO ── */}
            <SectionCard icon={<User size={13} />} title="Personal Information">
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.75rem' }}>
                    <div>
                        <label className="pu-label">Full Name</label>
                        <input className="pu-input" placeholder="John Doe" value={data.personalInfo.name} onChange={e => setPI('name', e.target.value)} />
                    </div>
                    <div>
                        <label className="pu-label">Location</label>
                        <input className="pu-input" placeholder="City, State" value={data.personalInfo.location} onChange={e => setPI('location', e.target.value)} />
                    </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: '0.75rem', marginBottom: '0.75rem', alignItems: 'end' }}>
                    <div>
                        <label className="pu-label">Email</label>
                        <input className="pu-input" placeholder="you@email.com" value={data.personalInfo.email} onChange={e => setPI('email', e.target.value)} />
                    </div>
                    <div>
                        <label className="pu-label">Phone</label>
                        <input className="pu-input" placeholder="+91 98765 43210" value={data.personalInfo.phone} onChange={e => setPI('phone', e.target.value)} />
                    </div>
                    <div>
                        <label className="pu-label">Photo</label>
                        <input ref={photoInputRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={onPhotoChange} />
                        {data.personalInfo.photo ? (
                            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.25rem' }}>
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img src={URL.createObjectURL(data.personalInfo.photo)} alt="photo" className="photo-preview" />
                                <button className="pu-remove-btn" style={{ width: '100%' }} onClick={removePhoto}><Trash2 size={10} /></button>
                            </div>
                        ) : (
                            <div className="pu-upload" onClick={() => photoInputRef.current?.click()}>
                                <Camera size={16} />
                                <span>Upload</span>
                            </div>
                        )}
                    </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                    <div>
                        <label className="pu-label">LinkedIn URL</label>
                        <input className="pu-input" placeholder="https://linkedin.com/in/..." value={data.personalInfo.linkedin} onChange={e => setPI('linkedin', e.target.value)} />
                    </div>
                    <div>
                        <label className="pu-label">GitHub URL</label>
                        <input className="pu-input" placeholder="https://github.com/..." value={data.personalInfo.github} onChange={e => setPI('github', e.target.value)} />
                    </div>
                </div>
            </SectionCard>

            {/* ── SUMMARY ── */}
            <SectionCard icon={<FileText size={13} />} title="Professional Summary">
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'flex-start' }}>
                    <textarea
                        className="pu-input"
                        rows={4}
                        placeholder="Brief overview of your skills, experience, and career objectives..."
                        value={data.summary}
                        onChange={e => setSummary(e.target.value)}
                        style={{ resize: 'vertical', lineHeight: 1.6 }}
                    />
                    <PolishBtn
                        text={data.summary}
                        onEnhance={setSummary}
                        onNeedKey={requestApiKey}
                        onLocalEnhance={async () => { const r = await enhanceText(data.summary, undefined, true).catch(() => data.summary); setSummary(r); }}
                    />
                </div>
            </SectionCard>

            {/* ── EDUCATION ── */}
            <SectionCard icon={<BookOpen size={13} />} title="Education">
                {data.education.map((edu, i) => (
                    <div key={edu.id} className="pu-subcard">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.6rem' }}>
                            <span style={{ fontSize: '0.7rem', color: 'var(--pu-text-3)', fontWeight: 600 }}>Entry #{i + 1}</span>
                            {data.education.length > 1 && <button className="pu-remove-btn" onClick={() => removeEdu(edu.id)}><Trash2 size={11} /></button>}
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: '2fr 2fr 1fr', gap: '0.6rem', marginBottom: '0.5rem' }}>
                            <div>
                                <label className="pu-label">Institution</label>
                                <input className="pu-input" placeholder="Poornima University" value={edu.institution} onChange={e => updateEdu(edu.id, 'institution', e.target.value)} />
                            </div>
                            <div>
                                <label className="pu-label">Degree</label>
                                <input className="pu-input" placeholder="B.Tech CSE" value={edu.degree} onChange={e => updateEdu(edu.id, 'degree', e.target.value)} />
                            </div>
                            <div>
                                <label className="pu-label">Year</label>
                                <input className="pu-input" placeholder="2021–2025" value={edu.year} onChange={e => updateEdu(edu.id, 'year', e.target.value)} />
                            </div>
                        </div>
                        <div>
                            <label className="pu-label">CGPA / Percentage</label>
                            <input className="pu-input" placeholder="8.5 CGPA or 85%" value={edu.score} onChange={e => updateEdu(edu.id, 'score', e.target.value)} />
                        </div>
                    </div>
                ))}
                <button className="pu-add-btn" onClick={addEdu}><Plus size={11} /> Add Education</button>
            </SectionCard>

            {/* ── SKILLS ── */}
            <SectionCard icon={<Wrench size={13} />} title="Skills">
                {data.skills.map(skill => (
                    <div key={skill.id} style={{ display: 'grid', gridTemplateColumns: '160px 1fr auto', gap: '0.6rem', marginBottom: '0.5rem', alignItems: 'end' }}>
                        <div>
                            <label className="pu-label">Category</label>
                            <input className="pu-input" placeholder="Languages" value={skill.category} onChange={e => updateSkill(skill.id, 'category', e.target.value)} />
                        </div>
                        <div>
                            <label className="pu-label">Skills (comma-separated)</label>
                            <input className="pu-input" placeholder="Python, Java, C++" value={skill.items} onChange={e => updateSkill(skill.id, 'items', e.target.value)} />
                        </div>
                        {data.skills.length > 1 && (
                            <button className="pu-remove-btn" onClick={() => removeSkill(skill.id)}><Trash2 size={11} /></button>
                        )}
                    </div>
                ))}
                <button className="pu-add-btn" onClick={addSkill}><Plus size={11} /> Add Category</button>
            </SectionCard>

            {/* ── PROJECTS ── */}
            <SectionCard icon={<FolderKanban size={13} />} title="Projects">
                {data.projects.map((proj, idx) => (
                    <div key={proj.id} className="pu-subcard">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.6rem' }}>
                            <span style={{ fontSize: '0.7rem', color: 'var(--pu-text-3)', fontWeight: 600 }}>Project #{idx + 1}</span>
                            {data.projects.length > 1 && <button className="pu-remove-btn" onClick={() => removeProject(proj.id)}><Trash2 size={11} /></button>}
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.6rem', marginBottom: '0.6rem' }}>
                            <div>
                                <label className="pu-label">Project Title</label>
                                <input className="pu-input" placeholder="My Awesome Project" value={proj.title} onChange={e => updateProject(proj.id, 'title', e.target.value)} />
                            </div>
                            <div>
                                <label className="pu-label">Project Link</label>
                                <input className="pu-input" placeholder="https://github.com/..." value={proj.link} onChange={e => updateProject(proj.id, 'link', e.target.value)} />
                            </div>
                        </div>
                        <label className="pu-label" style={{ marginBottom: '0.4rem' }}>Bullet Points</label>
                        {proj.bullets.map((bullet, bi) => (
                            <div key={bi} style={{ display: 'flex', gap: '0.4rem', alignItems: 'center', marginBottom: '0.35rem' }}>
                                <span style={{ color: 'var(--pu-navy)', fontSize: '0.7rem', minWidth: '12px' }}>•</span>
                                <input
                                    className="pu-input"
                                    placeholder="Built X using Y, resulting in Z% improvement..."
                                    value={bullet}
                                    onChange={e => updateBullet(proj.id, bi, e.target.value)}
                                />
                                <PolishBtn
                                    text={bullet}
                                    onEnhance={(v) => enhanceBullet(proj.id, bi, v)}
                                    onNeedKey={requestApiKey}
                                    onLocalEnhance={async () => { const r = await enhanceText(bullet, undefined, true).catch(() => bullet); enhanceBullet(proj.id, bi, r); }}
                                />
                                {proj.bullets.length > 1 && <button className="pu-remove-btn" onClick={() => removeBullet(proj.id, bi)}><Trash2 size={11} /></button>}
                            </div>
                        ))}
                        <button className="pu-add-btn" onClick={() => addBullet(proj.id)} style={{ marginTop: '0.25rem' }}><Plus size={11} /> Add Bullet</button>
                    </div>
                ))}
                <button className="pu-add-btn" onClick={addProject}><Plus size={11} /> Add Project</button>
            </SectionCard>

            {/* ── CERTIFICATIONS ── */}
            <SectionCard icon={<Award size={13} />} title="Certifications">
                {data.certifications.map((cert, i) => (
                    <div key={i} style={{ display: 'flex', gap: '0.4rem', alignItems: 'center', marginBottom: '0.4rem' }}>
                        <span style={{ color: 'var(--pu-navy)', fontSize: '0.7rem', minWidth: '12px' }}>•</span>
                        <input className="pu-input" placeholder="AWS Certified Solutions Architect" value={cert} onChange={e => updateCert(i, e.target.value)} />
                        {data.certifications.length > 1 && <button className="pu-remove-btn" onClick={() => removeCert(i)}><Trash2 size={11} /></button>}
                    </div>
                ))}
                <button className="pu-add-btn" onClick={addCert}><Plus size={11} /> Add Certification</button>
            </SectionCard>

            {/* ── ACHIEVEMENTS ── */}
            <SectionCard icon={<Trophy size={13} />} title="Achievements">
                {data.achievements.map((ach, i) => (
                    <div key={i} style={{ display: 'flex', gap: '0.4rem', alignItems: 'center', marginBottom: '0.4rem' }}>
                        <span style={{ color: 'var(--pu-navy)', fontSize: '0.7rem', minWidth: '12px' }}>•</span>
                        <input className="pu-input" placeholder="Won 1st place at National Hackathon 2024..." value={ach} onChange={e => updateAch(i, e.target.value)} />
                        {data.achievements.length > 1 && <button className="pu-remove-btn" onClick={() => removeAch(i)}><Trash2 size={11} /></button>}
                    </div>
                ))}
                <button className="pu-add-btn" onClick={addAch}><Plus size={11} /> Add Achievement</button>
            </SectionCard>

            {/* ── DOWNLOAD ── */}
            <div style={{ textAlign: 'center', paddingTop: '1.5rem', paddingBottom: '1rem' }} className="reveal">
                <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
                    <div style={{ flex: 1, maxWidth: '240px' }}>
                        <button className="pu-download-btn" style={{ width: '100%' }} onClick={handleDownloadDocx} disabled={generating !== null}>
                            <Download size={16} />
                            {generating === 'docx' ? 'Generating…' : 'Download Word'}
                        </button>
                        <p style={{ marginTop: '0.5rem', fontSize: '0.7rem', color: 'var(--pu-text-3)', lineHeight: 1.4 }}>
                            Editable format.<br />
                            <span style={{ color: '#F59E0B' }}>Lower ATS compatibility</span>
                        </p>
                    </div>
                    <div style={{ flex: 1, maxWidth: '240px' }}>
                        <button className="pu-download-btn" onClick={handleDownloadPdf} disabled={generating !== null} style={{ backgroundColor: '#EF4444', width: '100%' }}>
                            <Download size={16} />
                            {generating === 'pdf' ? 'Generating…' : 'Download PDF'}
                        </button>
                        <p style={{ marginTop: '0.5rem', fontSize: '0.7rem', color: 'var(--pu-text-3)', lineHeight: 1.4 }}>
                            Fixed layout.<br />
                            <span style={{ color: '#10B981' }}>Higher ATS compatibility</span>
                        </p>
                    </div>
                </div>
            </div>
        </>
    );
}
