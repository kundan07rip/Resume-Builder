'use client';

export default function SiteHeader() {
    return (
        <header className="main-header" style={{ justifyContent: 'center' }}>
            <div className="header-logos">
                <div className="partner-badge" style={{ padding: 0 }}>
                    <img
                        src="/rr-logo.png"
                        alt="Rajasthan Royals"
                        style={{ height: '52px', objectFit: 'contain' }}
                    />
                </div>
                <div className="logo-divider" />
                <img
                    src="/poornima-logo.png"
                    alt="Poornima University"
                    style={{ height: '52px', objectFit: 'contain' }}
                />
            </div>
        </header>
    );
}
