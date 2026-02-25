import {
    Document,
    Packer,
    Paragraph,
    TextRun,
    Table,
    TableRow,
    TableCell,
    WidthType,
    AlignmentType,
    BorderStyle,
    TabStopType,
    ImageRun,
    ExternalHyperlink,
    UnderlineType,
    VerticalAlign,
    TableLayoutType,
    LevelFormat,
    convertInchesToTwip,
} from 'docx';

import type { ResumeData } from '@/lib/types';

const BLUE = '0563C1';
const CAMBRIA = 'Cambria';
const CALIBRI = 'Calibri';

// Invisible border for table cells
const CELL_NO_BORDER = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };
const CELL_NO_BORDERS = {
    top: CELL_NO_BORDER,
    bottom: CELL_NO_BORDER,
    left: CELL_NO_BORDER,
    right: CELL_NO_BORDER,
};

// Table-level invisible borders (docx v9 shape)
const TABLE_NO_BORDERS = {
    top: CELL_NO_BORDER,
    bottom: CELL_NO_BORDER,
    left: CELL_NO_BORDER,
    right: CELL_NO_BORDER,
    // Note: insideH / insideV are NOT valid in ITableBordersOptions in docx@9
};

function sectionHeading(text: string): Paragraph {
    return new Paragraph({
        children: [
            new TextRun({ text, bold: true, size: 24, font: CAMBRIA }),
        ],
        border: {
            bottom: { color: '000000', space: 1, style: BorderStyle.SINGLE, size: 6 },
        },
        spacing: { before: 160, after: 60 },
    });
}

function hyperlink(text: string, url: string, size = 20, bold = false): ExternalHyperlink {
    return new ExternalHyperlink({
        link: url,
        children: [
            new TextRun({
                text,
                color: BLUE,
                underline: { type: UnderlineType.SINGLE, color: BLUE },
                size,
                font: CAMBRIA,
                bold,
            }),
        ],
    });
}

export async function generateDocx(data: ResumeData): Promise<void> {
    const { personalInfo, summary, education, skills, projects, certifications, achievements } = data;

    // ── HEADER TABLE ──────────────────────────────────────────────────────────
    const leftChildren: Paragraph[] = [
        new Paragraph({
            children: [
                new TextRun({ text: personalInfo.name || 'Your Name', bold: true, size: 34, font: CAMBRIA }),
            ],
            spacing: { after: 40 },
        }),
        new Paragraph({
            children: [
                new TextRun({ text: personalInfo.location || '', size: 20, font: CAMBRIA }),
                ...(personalInfo.email ? [
                    new TextRun({ text: '  ', size: 20 }),
                    new ExternalHyperlink({
                        link: `mailto:${personalInfo.email}`,
                        children: [new TextRun({ text: personalInfo.email, color: BLUE, underline: { type: UnderlineType.SINGLE, color: BLUE }, size: 20, font: CAMBRIA })],
                    }),
                ] : []),
                ...(personalInfo.phone ? [new TextRun({ text: `  ${personalInfo.phone}`, size: 20, font: CAMBRIA })] : []),
            ],
            spacing: { after: 40 },
        }),
        new Paragraph({
            children: [
                ...(personalInfo.linkedin ? [hyperlink('LinkedIn', personalInfo.linkedin, 20, true)] : []),
                ...(personalInfo.linkedin && personalInfo.github ? [new TextRun({ text: '  |  ', size: 20, font: CAMBRIA, bold: true })] : []),
                ...(personalInfo.github ? [hyperlink('GitHub', personalInfo.github, 20, true)] : []),
            ],
            spacing: { after: 0 },
        }),
    ];

    // Detect photo dimensions to prevent stretching
    let photoWidth = 99;
    let photoHeight = 127; // Default fallback ratio
    if (personalInfo.photoBuffer) {
        try {
            const blob = new Blob([personalInfo.photoBuffer]);
            const url = URL.createObjectURL(blob);
            const dimensions = await new Promise<{ w: number, h: number }>((resolve) => {
                const img = new Image();
                img.onload = () => resolve({ w: img.width, h: img.height });
                img.onerror = () => resolve({ w: 99, h: 127 });
                img.src = url;
            });
            URL.revokeObjectURL(url);

            // We want fixed width of 99, so we calculate proportional height
            if (dimensions.w > 0) {
                photoHeight = Math.round((dimensions.h / dimensions.w) * photoWidth);
            }
        } catch (e) {
            console.error("Failed to read image dimensions", e);
        }
    }

    const rightChildren: Paragraph[] = [
        personalInfo.photoBuffer
            ? new Paragraph({
                children: [
                    new ImageRun({
                        data: personalInfo.photoBuffer,
                        transformation: { width: photoWidth, height: photoHeight },
                        type: 'jpg',
                    }),
                ],
                alignment: AlignmentType.RIGHT,
            })
            : new Paragraph({ children: [] }),
    ];

    const headerTable = new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        layout: TableLayoutType.FIXED,
        borders: TABLE_NO_BORDERS,
        rows: [
            new TableRow({
                children: [
                    new TableCell({
                        width: { size: 78, type: WidthType.PERCENTAGE },
                        verticalAlign: VerticalAlign.TOP,
                        borders: CELL_NO_BORDERS,
                        children: leftChildren,
                    }),
                    new TableCell({
                        width: { size: 22, type: WidthType.PERCENTAGE },
                        verticalAlign: VerticalAlign.TOP,
                        borders: CELL_NO_BORDERS,
                        children: rightChildren,
                    }),
                ],
            }),
        ],
    });

    // ── SUMMARY ──────────────────────────────────────────────────────────────
    const summarySection: Paragraph[] = [
        sectionHeading('Summary'),
        new Paragraph({
            children: [new TextRun({ text: summary || '', size: 20, font: CALIBRI })],
            spacing: { after: 97 },
            indent: { left: 10, right: 63 },
        }),
    ];

    // ── EDUCATION ────────────────────────────────────────────────────────────
    const educationSection: Paragraph[] = [sectionHeading('Education')];
    for (const edu of education) {
        if (!edu.institution && !edu.degree) continue;
        educationSection.push(
            new Paragraph({
                tabStops: [{ type: TabStopType.RIGHT, position: convertInchesToTwip(6.5) }],
                children: [
                    new TextRun({ text: edu.institution || '', bold: true, size: 20, font: CAMBRIA }),
                    ...(edu.degree ? [new TextRun({ text: `, ${edu.degree}`, size: 20, font: CAMBRIA })] : []),
                    new TextRun({ text: '\t', size: 20 }),
                    ...(edu.year ? [new TextRun({ text: edu.year, size: 20, font: CAMBRIA })] : []),
                ],
                spacing: { before: 40, after: 39 },
            })
        );
        if (edu.score) {
            educationSection.push(
                new Paragraph({
                    children: [new TextRun({ text: `CGPA/Percentage: ${edu.score}`, size: 20, font: CALIBRI })],
                    spacing: { after: 80 },
                    indent: { left: 19 },
                })
            );
        }
    }

    // ── SKILLS ───────────────────────────────────────────────────────────────
    const skillsSection: Paragraph[] = [sectionHeading('Skills')];
    for (const skill of skills) {
        if (!skill.category && !skill.items) continue;
        skillsSection.push(
            new Paragraph({
                children: [
                    new TextRun({ text: `${skill.category}: `, bold: true, size: 20, font: CAMBRIA }),
                    new TextRun({ text: skill.items || '', size: 20, font: CALIBRI }),
                ],
                spacing: { after: 39 },
            })
        );
    }

    // ── PROJECTS ─────────────────────────────────────────────────────────────
    const projectsSection: Paragraph[] = [sectionHeading('Projects')];
    projects.forEach((proj, idx) => {
        if (!proj.title) return;
        // Spaces to push LINK to the right
        const spaces = ' '.repeat(97);
        projectsSection.push(
            new Paragraph({
                children: [
                    new TextRun({ text: `${idx + 1}. ${proj.title}`, size: 24, font: CALIBRI }),
                    new TextRun({ text: spaces, size: 24, font: CALIBRI }),
                    ...(proj.link ? [hyperlink('LINK', proj.link, 24)] : []),
                ],
                spacing: { before: 80, after: 40 },
                indent: { left: 14, firstLine: 0 },
            })
        );
        for (const bullet of proj.bullets) {
            if (!bullet.trim()) continue;
            projectsSection.push(
                new Paragraph({
                    bullet: { level: 0 },
                    children: [new TextRun({ text: bullet, size: 20, font: CALIBRI })],
                    spacing: { after: 60 },
                    indent: { left: 719, hanging: 360 },
                })
            );
        }
        projectsSection.push(new Paragraph({ children: [], spacing: { after: 80 } }));
    });

    // ── CERTIFICATIONS ───────────────────────────────────────────────────────
    const certSection: Paragraph[] = [sectionHeading('Certifications')];
    for (const cert of certifications) {
        if (!cert.trim()) continue;
        certSection.push(
            new Paragraph({
                bullet: { level: 0 },
                children: [new TextRun({ text: cert, size: 20, font: CALIBRI })],
                spacing: { after: 40 },
            })
        );
    }

    // ── ACHIEVEMENTS ─────────────────────────────────────────────────────────
    const achievementSection: Paragraph[] = [sectionHeading('Achievements')];
    for (const ach of achievements) {
        if (!ach.trim()) continue;
        achievementSection.push(
            new Paragraph({
                bullet: { level: 0 },
                children: [new TextRun({ text: ach, size: 20, font: CALIBRI })],
                spacing: { after: 40 },
            })
        );
    }

    // ── DOCUMENT ─────────────────────────────────────────────────────────────
    const doc = new Document({
        numbering: {
            config: [
                {
                    reference: 'bullet-list',
                    levels: [
                        {
                            level: 0,
                            format: LevelFormat.BULLET,
                            text: '\u2022',
                            alignment: AlignmentType.LEFT,
                            style: {
                                paragraph: { indent: { left: 719, hanging: 360 } },
                                run: { font: 'Symbol', size: 20 },
                            },
                        },
                    ],
                },
            ],
        },
        sections: [
            {
                properties: {
                    page: {
                        margin: { top: 1440, right: 497, bottom: 1777, left: 706 },
                    },
                },
                children: [
                    headerTable,
                    new Paragraph({ children: [], spacing: { after: 80 } }),
                    ...summarySection,
                    ...educationSection,
                    ...skillsSection,
                    ...projectsSection,
                    ...certSection,
                    ...achievementSection,
                ],
            },
        ],
    });

    // Use base64 data URI — works identically in Chrome, Brave, Edge, Firefox
    // (blob URLs can behave differently per browser security settings)
    const base64 = await Packer.toBase64String(doc);
    const filename = `${(personalInfo.name || 'Resume').replace(/\s+/g, '_')}_Resume.docx`;
    const dataUri = `data:application/vnd.openxmlformats-officedocument.wordprocessingml.document;base64,${base64}`;

    const a = document.createElement('a');
    a.href = dataUri;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
}
