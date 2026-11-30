import './App.css';
import { useEffect, useState } from 'react';
import SMACCertificateForm from './components/SMACCertificateForm';
import WushuJudgesCertificateForm from './components/WushuJudgesCertificateForm';

const MODES = [
    { id: 'SMAC', label: 'SMAC Ranks' },
    { id: 'Wushu Judges', label: 'Wushu Judges' },
];

function App() {
    const [mode, setMode] = useState('SMAC');

    useEffect(() => {
        document.title = `${mode} Certificates`;
    }, [mode]);

    return (
        <div className="App">
            <header className="App-header">
                <div className="App-header-inner">
                    <div className="brand">
                        <span className="brand-mark" aria-hidden="true">S</span>
                        <div>
                            <div className="brand-name">SMAC Certificates</div>
                            <div className="brand-sub">Certificate generator</div>
                        </div>
                    </div>
                    <nav className="mode-switch" role="tablist" aria-label="Certificate type">
                        {MODES.map((m) => (
                            <button
                                key={m.id}
                                type="button"
                                role="tab"
                                aria-selected={mode === m.id}
                                className={mode === m.id ? 'active' : ''}
                                onClick={() => setMode(m.id)}
                            >
                                {m.label}
                            </button>
                        ))}
                    </nav>
                </div>
            </header>

            <main className="App-body">
                <h1 className="page-title">{mode === 'SMAC' ? 'Rank certificates' : 'Wushu judge certificates'}</h1>
                {mode === 'SMAC' ? <SMACCertificateForm /> : <WushuJudgesCertificateForm />}
            </main>
        </div>
    );
}

export default App;
