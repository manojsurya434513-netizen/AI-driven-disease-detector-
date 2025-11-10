
import React, { useState, useCallback } from 'react';
import { getDiagnosis, findNearbySpecialists } from './services/geminiService';
import type { Diagnosis, Specialist, GeolocationCoordinates } from './types';
import LoadingSpinner from './components/LoadingSpinner';
import Disclaimer from './components/Disclaimer';

// --- Helper Components (defined outside App to prevent re-creation on re-renders) ---

const StethoscopeIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}><path d="M4.8 2.3A.3.3 0 1 0 5 2a.3.3 0 0 0-.2.3"/><path d="M18 3.5c0-1.7-1.3-3-3-3-1.6 0-3 1.3-3 3c0 1.3 1.1 2.5 2.5 2.8V14h-2.5c-1.4 0-2.5 1.1-2.5 2.5v0c0 1.4 1.1 2.5 2.5 2.5H12c1.4 0 2.5-1.1 2.5-2.5v0c0-1.4-1.1-2.5-2.5-2.5H10V6.3c1.4-.3 2.5-1.5 2.5-2.8Z"/><path d="M8 14H6a2 2 0 0 0-2 2v2a2 2 0 0 0 2 2h2a2 2 0 0 0 2-2v-2a2 2 0 0 0-2-2Z"/><circle cx="18" cy="18" r="4"/></svg>
);

const LocationIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>
);

const SymptomInput: React.FC<{ onSubmit: (symptoms: string) => void; loading: boolean }> = ({ onSubmit, loading }) => {
    const [symptoms, setSymptoms] = useState('');
    
    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (symptoms.trim()) {
            onSubmit(symptoms);
        }
    };

    return (
        <div className="w-full">
            <h2 className="text-2xl font-bold text-gray-800 dark:text-white mb-4">Describe Your Symptoms</h2>
            <p className="text-gray-600 dark:text-gray-300 mb-6">Please provide a detailed description of your symptoms, their duration, and any other relevant information. The more detail you provide, the better the AI can assist you.</p>
            <form onSubmit={handleSubmit}>
                <textarea
                    value={symptoms}
                    onChange={(e) => setSymptoms(e.target.value)}
                    className="w-full h-40 p-4 border border-gray-300 rounded-lg shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white dark:placeholder-gray-400 transition"
                    placeholder="e.g., 'I have a persistent dry cough, a slight fever, and feel very tired. It started 3 days ago...'"
                    disabled={loading}
                />
                <button
                    type="submit"
                    disabled={loading || !symptoms.trim()}
                    className="mt-4 w-full flex items-center justify-center gap-2 bg-blue-600 text-white font-bold py-3 px-4 rounded-lg hover:bg-blue-700 disabled:bg-blue-300 dark:disabled:bg-blue-800 disabled:cursor-not-allowed transition-colors duration-300"
                >
                    <StethoscopeIcon/>
                    {loading ? 'Analyzing...' : 'Analyze Symptoms'}
                </button>
            </form>
        </div>
    );
};

const DiagnosisResult: React.FC<{ diagnosis: Diagnosis; onFindSpecialists: () => void; loadingLocation: boolean }> = ({ diagnosis, onFindSpecialists, loadingLocation }) => {
    const getSeverityColor = (severity: string) => {
        switch (severity.toLowerCase()) {
            case 'critical': return 'bg-red-500';
            case 'high': return 'bg-orange-500';
            case 'medium': return 'bg-yellow-400';
            default: return 'bg-green-500';
        }
    };
    
    return (
        <div className="w-full animate-fade-in">
            <h2 className="text-2xl font-bold text-gray-800 dark:text-white mb-4">AI Analysis Result</h2>
            <Disclaimer text={diagnosis.disclaimer} />
            
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 mb-6">
                <h3 className="text-xl font-semibold text-gray-700 dark:text-gray-200 mb-4">Recommended Specialist</h3>
                <p className="text-blue-600 dark:text-blue-400 text-2xl font-bold">{diagnosis.recommendedSpecialist}</p>
            </div>

            <div className="space-y-4">
                <h3 className="text-xl font-semibold text-gray-700 dark:text-gray-200 mb-2">Possible Conditions</h3>
                {diagnosis.possibleConditions.map((condition, index) => (
                    <div key={index} className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-5 border-l-4 border-blue-500">
                        <div className="flex justify-between items-start">
                             <h4 className="text-lg font-bold text-gray-900 dark:text-white">{condition.name}</h4>
                             <span className={`px-3 py-1 text-xs font-semibold text-white rounded-full ${getSeverityColor(condition.severity)}`}>
                                {condition.severity}
                            </span>
                        </div>
                        <p className="text-gray-600 dark:text-gray-300 mt-2">{condition.description}</p>
                    </div>
                ))}
            </div>

            <button
                onClick={onFindSpecialists}
                disabled={loadingLocation}
                className="mt-8 w-full flex items-center justify-center gap-2 bg-green-600 text-white font-bold py-3 px-4 rounded-lg hover:bg-green-700 disabled:bg-green-300 dark:disabled:bg-green-800 transition-colors duration-300"
            >
                <LocationIcon/>
                {loadingLocation ? 'Getting Location...' : `Find Nearby ${diagnosis.recommendedSpecialist}s`}
            </button>
        </div>
    );
};


const SpecialistList: React.FC<{ specialists: Specialist[], specialistType: string }> = ({ specialists, specialistType }) => {
    return (
        <div className="w-full animate-fade-in">
            <h2 className="text-2xl font-bold text-gray-800 dark:text-white mb-4">Nearby {specialistType}s</h2>
            {specialists.length > 0 ? (
                 <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {specialists.map((specialist, index) => (
                        <a 
                            key={specialist.placeId || index}
                            href={specialist.uri} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="block bg-white dark:bg-gray-800 rounded-lg shadow-lg hover:shadow-xl hover:-translate-y-1 transition-all duration-300 p-6 border border-gray-200 dark:border-gray-700"
                        >
                            <h3 className="text-lg font-bold text-blue-600 dark:text-blue-400">{specialist.title}</h3>
                            <p className="text-sm text-green-600 dark:text-green-400 mt-2">View on Google Maps</p>
                        </a>
                    ))}
                </div>
            ) : (
                <div className="text-center py-12 px-6 bg-gray-50 dark:bg-gray-800 rounded-lg">
                    <LocationIcon className="mx-auto h-12 w-12 text-gray-400" />
                    <h3 className="mt-2 text-lg font-medium text-gray-900 dark:text-white">No Specialists Found</h3>
                    <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">We couldn't find any {specialistType}s nearby based on your current location. You may want to try a broader search on Google Maps.</p>
                </div>
            )}
        </div>
    );
};

// --- Main App Component ---

export default function App() {
    const [step, setStep] = useState<'input' | 'diagnosis' | 'specialists'>('input');
    const [symptoms, setSymptoms] = useState('');
    const [diagnosis, setDiagnosis] = useState<Diagnosis | null>(null);
    const [specialists, setSpecialists] = useState<Specialist[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleSymptomSubmit = useCallback(async (symptomText: string) => {
        setLoading(true);
        setError(null);
        setSymptoms(symptomText);
        try {
            const result = await getDiagnosis(symptomText);
            setDiagnosis(result);
            setStep('diagnosis');
        } catch (e: any) {
            setError(e.message || 'An unknown error occurred.');
        } finally {
            setLoading(false);
        }
    }, []);

    const handleFindSpecialists = useCallback(() => {
        if (!diagnosis) return;

        setLoading(true);
        setError(null);

        navigator.geolocation.getCurrentPosition(
            async (position) => {
                const location: GeolocationCoordinates = {
                    latitude: position.coords.latitude,
                    longitude: position.coords.longitude
                };
                try {
                    const results = await findNearbySpecialists(diagnosis.recommendedSpecialist, location);
                    setSpecialists(results);
                    setStep('specialists');
                } catch (e: any) {
                    setError(e.message || 'An unknown error occurred while finding specialists.');
                } finally {
                    setLoading(false);
                }
            },
            (err) => {
                setError(`Geolocation error: ${err.message}. Please enable location permissions in your browser.`);
                setLoading(false);
            },
            { timeout: 10000 }
        );
    }, [diagnosis]);

    const handleReset = () => {
        setStep('input');
        setSymptoms('');
        setDiagnosis(null);
        setSpecialists([]);
        setError(null);
        setLoading(false);
    };

    const renderContent = () => {
        if (loading && step === 'input') {
            return <LoadingSpinner message="Analyzing your symptoms with AI..." />;
        }
        if (loading && step === 'diagnosis') {
            return <LoadingSpinner message="Finding nearby specialists..." />;
        }
        
        switch (step) {
            case 'input':
                return <SymptomInput onSubmit={handleSymptomSubmit} loading={loading} />;
            case 'diagnosis':
                return diagnosis && <DiagnosisResult diagnosis={diagnosis} onFindSpecialists={handleFindSpecialists} loadingLocation={loading} />;
            case 'specialists':
                return diagnosis && <SpecialistList specialists={specialists} specialistType={diagnosis.recommendedSpecialist} />;
            default:
                return null;
        }
    };

    return (
        <div className="bg-gray-50 dark:bg-gray-900 min-h-screen font-sans">
            <header className="bg-white dark:bg-gray-800 shadow-md">
                <div className="container mx-auto px-6 py-4 flex justify-between items-center">
                    <div className="flex items-center gap-3">
                        <StethoscopeIcon className="h-8 w-8 text-blue-600 dark:text-blue-400" />
                        <h1 className="text-2xl font-bold text-gray-800 dark:text-white">AI Symptom Analyzer</h1>
                    </div>
                    {step !== 'input' && (
                         <button onClick={handleReset} className="text-sm font-medium text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 transition">
                            Start Over
                        </button>
                    )}
                </div>
            </header>
            <main className="container mx-auto p-4 md:p-8">
                 <div className="max-w-4xl mx-auto bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 md:p-10">
                    {error && (
                        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg relative mb-6" role="alert">
                            <strong className="font-bold">Error: </strong>
                            <span className="block sm:inline">{error}</span>
                        </div>
                    )}
                    {renderContent()}
                </div>
            </main>
            <footer className="text-center py-6 px-4">
                 <p className="text-xs text-gray-500 dark:text-gray-400">
                    This tool is for informational purposes only and is not a substitute for professional medical advice, diagnosis, or treatment. Always seek the advice of your physician or other qualified health provider with any questions you may have regarding a medical condition.
                </p>
            </footer>
        </div>
    );
}
