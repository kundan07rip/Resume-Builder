'use client';
import { useState } from 'react';
import { X, Key, ExternalLink, Zap } from 'lucide-react';

interface ApiKeyModalProps {
    onClose: () => void;
    onSave: (key: string) => void;
    onUseLocal: () => void;
}

export default function ApiKeyModal({ onClose, onSave, onUseLocal }: ApiKeyModalProps) {
    const [key, setKey] = useState(
        typeof window !== 'undefined' ? localStorage.getItem('ai_api_key') || '' : ''
    );
    const [error, setError] = useState('');

    function handleSave() {
        if (!key.trim()) { setError('Please enter a key'); return; }
        localStorage.setItem('ai_api_key', key.trim());
        onSave(key.trim());
    }

    return (
        <div className="modal-backdrop" onClick={(e) => e.target === e.currentTarget && onClose()}>
            <div className="modal-box">

                {/* Header */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.1rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                        <div style={{
                            width: '2rem', height: '2rem', borderRadius: '8px',
                            background: 'var(--pu-accent)', border: '1px solid var(--pu-border)',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                        }}>
                            <Key size={13} color="var(--pu-navy)" />
                        </div>
                        <div>
                            <div style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--pu-navy)', fontFamily: 'Poppins, sans-serif' }}>
                                Text Enhancement
                            </div>
                            <div style={{ fontSize: '0.68rem', color: 'var(--pu-text-3)', marginTop: '1px' }}>
                                Connect a free API key for smarter suggestions
                            </div>
                        </div>
                    </div>
                    <button onClick={onClose} className="pu-remove-btn"><X size={12} /></button>
                </div>

                {/* Instructions */}
                <div style={{
                    background: 'var(--pu-accent)', borderRadius: 'var(--radius-sm)',
                    border: '1px solid var(--pu-border)', padding: '0.7rem',
                    marginBottom: '0.85rem', fontSize: '0.7rem', color: 'var(--pu-text-2)', lineHeight: 1.7,
                }}>
                    <div style={{ fontWeight: 600, color: 'var(--pu-navy)', marginBottom: '0.25rem', fontFamily: 'Poppins, sans-serif' }}>
                        Get a free key in 30 seconds
                    </div>
                    <div>1. Click the link below → Sign in with Google</div>
                    <div>2. Click <strong style={{ color: 'var(--pu-navy)' }}>&quot;Create API key&quot;</strong> → Copy</div>
                    <div>3. Paste below and save</div>
                </div>

                {/* Key input */}
                <div style={{ marginBottom: '0.45rem' }}>
                    <label className="pu-label">API Key</label>
                    <input
                        className="pu-input"
                        type="password"
                        placeholder="AIzaSy..."
                        value={key}
                        onChange={(e) => { setKey(e.target.value); setError(''); }}
                        onKeyDown={(e) => e.key === 'Enter' && handleSave()}
                        autoFocus
                    />
                    {error && <p style={{ color: '#ef4444', fontSize: '0.68rem', marginTop: '0.3rem' }}>{error}</p>}
                </div>

                <a
                    href="https://aistudio.google.com/app/apikey"
                    target="_blank" rel="noopener noreferrer"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.72rem', color: 'var(--pu-navy-light)', textDecoration: 'none', fontWeight: 600, marginBottom: '0.9rem' }}
                >
                    <ExternalLink size={11} /> Get free key at Google AI Studio →
                </a>

                {/* Actions */}
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button
                        onClick={onUseLocal}
                        style={{
                            flex: 1, padding: '0.5rem', borderRadius: 'var(--radius-sm)', fontSize: '0.72rem', fontWeight: 500,
                            background: 'var(--pu-accent)', border: '1px solid var(--pu-border)',
                            color: 'var(--pu-text-2)', cursor: 'pointer',
                            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.3rem',
                        }}
                    >
                        <Zap size={11} /> Quick Improve (offline)
                    </button>
                    <button
                        onClick={handleSave}
                        style={{
                            flex: 2, padding: '0.5rem 1rem', borderRadius: 'var(--radius-sm)', fontSize: '0.8rem', fontWeight: 700,
                            background: 'var(--pu-navy)',
                            border: 'none', color: 'white', cursor: 'pointer', fontFamily: 'Poppins, sans-serif',
                        }}
                    >
                        Save &amp; Apply
                    </button>
                </div>

                <p style={{ fontSize: '0.6rem', color: 'var(--pu-text-3)', marginTop: '0.6rem', textAlign: 'center' }}>
                    Key stored only in your browser. Never sent to servers.
                </p>
            </div>
        </div>
    );
}
