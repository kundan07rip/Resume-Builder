import type { ResumeData } from '@/lib/types';

export async function generatePdf(data: ResumeData): Promise<void> {
    const html2pdf = (await import('html2pdf.js')).default;
    const { personalInfo, summary, education, skills, projects, certifications, achievements } = data;

    const element = document.createElement('div');
    element.innerHTML = `
        <div style="font-family: Calibri, sans-serif; padding: 40px; color: #000; width: 800px; margin: 0 auto; line-height: 1.5; background: white;">
            <!-- Header -->
            <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 20px;">
                <div>
                    <h1 style="font-family: Cambria, serif; font-size: 32px; font-weight: bold; margin: 0 0 10px 0; color: #000;">${personalInfo.name || 'Your Name'}</h1>
                    <div style="font-size: 13px; color: #333;">
                        ${personalInfo.location ? `<span>${personalInfo.location}</span>` : ''}
                        ${personalInfo.email ? `${personalInfo.location ? ' | ' : ''}<a href="mailto:${personalInfo.email}" style="color: #0563C1; text-decoration: none;">${personalInfo.email}</a>` : ''}
                        ${personalInfo.phone ? ` | <span>${personalInfo.phone}</span>` : ''}
                    </div>
                    ${(personalInfo.linkedin || personalInfo.github) ? `
                    <div style="font-size: 14px; margin-top: 5px;">
                        ${personalInfo.linkedin ? `<a href="${personalInfo.linkedin}" style="color: #0563C1; text-decoration: none;">LinkedIn</a>` : ''}
                        ${personalInfo.linkedin && personalInfo.github ? ' | ' : ''}
                        ${personalInfo.github ? `<a href="${personalInfo.github}" style="color: #0563C1; text-decoration: none;">GitHub</a>` : ''}
                    </div>` : ''}
                </div>
                ${personalInfo.photoBuffer ? `<img id="profile-img" src="" style="width: 85px; height: 110px; border-radius: 4px; object-fit: cover; display: none;" />` : ''}
            </div>

            <!-- Summary -->
            ${summary ? `
            <div style="margin-bottom: 15px;">
                <h2 style="font-family: Cambria, serif; font-size: 18px; font-weight: bold; border-bottom: 1px solid #000; text-transform: uppercase; margin-bottom: 8px; padding-bottom: 2px;">Summary</h2>
                <p style="font-size: 13px; margin: 0;">${summary}</p>
            </div>
            ` : ''}

            <!-- Education -->
            ${education.some(e => e.institution || e.degree) ? `
            <div style="margin-bottom: 15px;">
                <h2 style="font-family: Cambria, serif; font-size: 18px; font-weight: bold; border-bottom: 1px solid #000; text-transform: uppercase; margin-bottom: 8px; padding-bottom: 2px;">Education</h2>
                ${education.map(edu => (edu.institution || edu.degree) ? `
                <div style="margin-bottom: 8px;">
                    <div style="display: flex; justify-content: space-between; font-size: 13px;">
                        <strong><span style="font-family: Cambria, serif; font-size: 14px;">${edu.institution || ''}</span>${edu.degree ? `, ${edu.degree}` : ''}</strong>
                        <span>${edu.year || ''}</span>
                    </div>
                    ${edu.score ? `<div style="font-size: 13px; margin-top: 1px;">CGPA/Percentage: ${edu.score}</div>` : ''}
                </div>
                ` : '').join('')}
            </div>
            ` : ''}

            <!-- Skills -->
            ${skills.some(s => s.category || s.items) ? `
            <div style="margin-bottom: 15px;">
                <h2 style="font-family: Cambria, serif; font-size: 18px; font-weight: bold; border-bottom: 1px solid #000; text-transform: uppercase; margin-bottom: 8px; padding-bottom: 2px;">Skills</h2>
                <div style="font-size: 13px;">
                    ${skills.map(skill => (skill.category || skill.items) ? `
                    <div style="margin-bottom: 4px;"><strong style="font-family: Cambria, serif; font-size: 14px;">${skill.category}:</strong> ${skill.items}</div>
                    ` : '').join('')}
                </div>
            </div>
            ` : ''}

            <!-- Projects -->
            ${projects.some(p => p.title) ? `
            <div style="margin-bottom: 15px;">
                <h2 style="font-family: Cambria, serif; font-size: 18px; font-weight: bold; border-bottom: 1px solid #000; text-transform: uppercase; margin-bottom: 8px; padding-bottom: 2px;">Projects</h2>
                ${projects.map(proj => proj.title ? `
                <div style="margin-bottom: 12px;">
                    <div style="display: flex; justify-content: space-between; font-size: 13px; margin-bottom: 4px;">
                        <strong style="font-family: Cambria, serif; font-size: 14px;">${proj.title}</strong>
                        ${proj.link ? `<a href="${proj.link}" style="color: #0563C1; text-decoration: none;">LINK</a>` : ''}
                    </div>
                    <ul style="margin: 0; padding-left: 18px; font-size: 13px;">
                        ${proj.bullets.map(b => b.trim() ? `<li style="margin-bottom: 2px;">${b}</li>` : '').join('')}
                    </ul>
                </div>
                ` : '').join('')}
            </div>
            ` : ''}

            <!-- Certifications -->
            ${certifications.some(c => c.trim()) ? `
            <div style="margin-bottom: 15px;">
                <h2 style="font-family: Cambria, serif; font-size: 18px; font-weight: bold; border-bottom: 1px solid #000; text-transform: uppercase; margin-bottom: 8px; padding-bottom: 2px;">Certifications</h2>
                <ul style="margin: 0; padding-left: 18px; font-size: 13px;">
                    ${certifications.map(c => c.trim() ? `<li style="margin-bottom: 2px;">${c}</li>` : '').join('')}
                </ul>
            </div>
            ` : ''}

            <!-- Achievements -->
            ${achievements.some(a => a.trim()) ? `
            <div style="margin-bottom: 15px;">
                <h2 style="font-family: Cambria, serif; font-size: 18px; font-weight: bold; border-bottom: 1px solid #000; text-transform: uppercase; margin-bottom: 8px; padding-bottom: 2px;">Achievements</h2>
                <ul style="margin: 0; padding-left: 18px; font-size: 13px;">
                    ${achievements.map(a => a.trim() ? `<li style="margin-bottom: 2px;">${a}</li>` : '').join('')}
                </ul>
            </div>
            ` : ''}
        </div>
    `;

    // Process image if present
    if (personalInfo.photoBuffer) {
        try {
            const blob = new Blob([personalInfo.photoBuffer]);
            const photoUrl = URL.createObjectURL(blob);
            const imgEl = element.querySelector('#profile-img') as HTMLImageElement;
            if (imgEl) {
                imgEl.src = photoUrl;
                imgEl.style.display = 'block';

                // Need to wait for image to load to ensure it renders in PDF
                await new Promise<void>((resolve) => {
                    imgEl.onload = () => resolve();
                    imgEl.onerror = () => resolve();
                });
            }
        } catch (err) {
            console.error('Failed to process image', err);
        }
    }

    const container = document.createElement('div');
    container.style.position = 'absolute';
    container.style.left = '-9999px';
    container.appendChild(element);
    document.body.appendChild(container);

    const opt = {
        margin: [5, 5, 5, 5] as [number, number, number, number],
        filename: `${(personalInfo.name || 'Resume').replace(/\s+/g, '_')}_Resume.pdf`,
        image: { type: 'jpeg' as const, quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' as const }
    };

    try {
        await html2pdf().from(element).set(opt).save();
    } finally {
        if (document.body.contains(container)) {
            document.body.removeChild(container);
        }

        // Cleanup object URL
        const imgEl = element.querySelector('#profile-img') as HTMLImageElement;
        if (imgEl && imgEl.src.startsWith('blob:')) {
            URL.revokeObjectURL(imgEl.src);
        }
    }
}
