import React, { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  ArrowLeft,
  UploadCloud, 
  FileText, 
  CheckCircle2, 
  Trash2, 
  FileCode2,
  ArrowDownCircle,
  FileCheck
} from 'lucide-react';
import Header from '../components/Header';
import { useLanguage } from '../context/LanguageContext';
import './SoilAdvisory.css';

const SoilAdvisory = () => {
  const { t } = useLanguage();
  const fileInputRef = useRef(null);

  // File Upload State
  const [selectedFile, setSelectedFile] = useState(null);
  const [filePreviewUrl, setFilePreviewUrl] = useState(null);
  const [isDragActive, setIsDragActive] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [ocrResult, setOcrResult] = useState(null);
  const [ocrError, setOcrError] = useState('');

  // Clean up blob URL on unmount
  useEffect(() => {
    return () => {
      if (filePreviewUrl && filePreviewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(filePreviewUrl);
      }
    };
  }, [filePreviewUrl]);

  // Handle File Selection
  const handleFileChange = (file) => {
    setUploadError('');
    setOcrError('');
    setOcrResult(null);
    setIsSubmitted(false);
    if (!file) return;

    const validExtensions = ['.pdf', '.png', '.jpg', '.jpeg', '.webp', '.csv', '.txt', '.json'];
    const fileName = file.name.toLowerCase();
    const hasValidExt = validExtensions.some(ext => fileName.endsWith(ext));

    if (!hasValidExt && !file.type.startsWith('image/') && file.type !== 'application/pdf') {
      setUploadError('Please upload a Soil Card file: PDF, Image (JPG/PNG/WEBP), CSV, TXT, or JSON.');
      return;
    }

    // Limit to 25MB
    if (file.size > 25 * 1024 * 1024) {
      setUploadError('File size exceeds 25 MB limit. Please select a smaller file.');
      return;
    }

    setSelectedFile(file);

    // Create preview URL if image
    if (file.type.startsWith('image/')) {
      const url = URL.createObjectURL(file);
      setFilePreviewUrl(url);
    } else {
      setFilePreviewUrl(null);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileChange(e.dataTransfer.files[0]);
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragActive(true);
  };

  const handleDragLeave = () => {
    setIsDragActive(false);
  };

  const handleRemoveFile = async () => {
    setSelectedFile(null);
    if (filePreviewUrl && filePreviewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(filePreviewUrl);
    }
    setFilePreviewUrl(null);
    setUploadError('');
    setOcrError('');
    setOcrResult(null);
    setIsSubmitted(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }

    // Inform backend to reset in-memory state
    try {
      await fetch('http://localhost:8080/api/soil/reset', { method: 'POST' });
    } catch (_) {}
  };

  const handleSubmit = async () => {
    if (!selectedFile) {
      setUploadError('Please select or upload a soil card file first.');
      return;
    }

    setIsProcessing(true);
    setOcrError('');
    setOcrResult(null);

    const formData = new FormData();
    formData.append('file', selectedFile);

    try {
      const response = await fetch('http://localhost:8080/api/soil/upload', {
        method: 'POST',
        body: formData,
      });

      const text = await response.text();

      if (!response.ok) {
        let errMsg = text;
        try { errMsg = JSON.parse(text)?.error || text; } catch (_) {}
        setOcrError('Upload / Processing failed: ' + errMsg);
        setIsProcessing(false);
        return;
      }

      const json = JSON.parse(text);
      setOcrResult(json);
      setIsSubmitted(true);

      // Console log
      console.log('✅ Soil Health Data received & printed to Backend Terminal:', json);

    } catch (err) {
      setOcrError('Could not reach backend. Is Spring Boot running on port 8080? (' + err.message + ')');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="soil-advisory-page single-page-view">
      <Header />

      <main className="soil-main-container">
        {/* Navigation & Header */}
        <div className="soil-header-row">
          <Link to="/" className="soil-back-nav">
            <ArrowLeft size={16} />
            <span>{t('backToHome') || 'Back to Overview'}</span>
          </Link>
          <div className="soil-header-titles">
            <h1 className="soil-page-title">{t('soilTitle')}</h1>
            <p className="soil-page-subtitle">{t('soilSubtitle')}</p>
          </div>
        </div>

        {/* ONE-PAGE DROP DOWN / DROPZONE CARD */}
        <section className="soil-card-panel soil-single-panel">
          {!selectedFile ? (
            <div
              className={`soil-dropzone ${isDragActive ? 'drag-active' : ''}`}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,image/png,image/jpeg,image/jpg,image/webp,.csv,.txt,.json"
                style={{ display: 'none' }}
                onChange={(e) => handleFileChange(e.target.files?.[0])}
              />
              <div className="soil-dropzone-inner">
                <div className="dropzone-arrow-indicator">
                  <ArrowDownCircle size={44} strokeWidth={1.75} />
                </div>
                <h3 className="dropzone-title">{t('soilDropTitle')}</h3>
                <p className="dropzone-subtitle">{t('soilDropSubtitle')}</p>
                <div className="dropzone-browse-btn">
                  <UploadCloud size={18} />
                  <span>{t('soilChooseFileBtn')}</span>
                </div>
                <span className="dropzone-hints">{t('soilSupportedHint')}</span>
              </div>
            </div>
          ) : (
            <div className="selected-file-container">
              {/* SELECTED FILE PREVIEW CARD */}
              <div className="selected-file-preview-card">
                <div className="file-info-col">
                  <div className={`file-type-icon ${selectedFile.name.toLowerCase().endsWith('.pdf') ? 'pdf' : ''}`}>
                    {selectedFile.name.toLowerCase().endsWith('.pdf') ? <FileText size={24} /> : <FileCode2 size={24} />}
                  </div>
                  <div className="file-details">
                    <h4 className="file-name-text">{selectedFile.name}</h4>
                    <div className="file-meta-row">
                      <span>{(selectedFile.size / 1024).toFixed(1)} KB</span>
                      <span>•</span>
                      <span className="file-tag">
                        {selectedFile.type || selectedFile.name.split('.').pop()?.toUpperCase()}
                      </span>
                      <span>•</span>
                      <span className="status-ready">
                        <CheckCircle2 size={14} /> {t('soilReadyStatus')}
                      </span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  className="remove-file-btn"
                  onClick={handleRemoveFile}
                  title="Remove file / Reset"
                >
                  <Trash2 size={16} />
                  <span>{t('soilRemoveBtn')}</span>
                </button>
              </div>

              {/* IMAGE THUMBNAIL IF IMAGE */}
              {filePreviewUrl && (
                <div className="image-thumbnail-wrapper">
                  <img src={filePreviewUrl} alt="Soil Card Preview" className="soil-img-preview" />
                </div>
              )}

              {/* ACTION BUTTON */}
              {!isSubmitted && (
                <div className="soil-submit-row">
                  <button
                    type="button"
                    className="analyze-action-btn"
                    onClick={handleSubmit}
                    disabled={isProcessing}
                  >
                    <FileCheck size={18} />
                    <span>{isProcessing ? t('soilProcessingBtn') : t('soilProcessBtn')}</span>
                  </button>
                </div>
              )}

              {/* TERMINAL CONFIRMATION BANNER */}
              {isSubmitted && (
                <div className="terminal-live-banner">
                  <div className="banner-top">
                    <CheckCircle2 size={22} className="banner-icon-success" />
                    <div>
                      <h4 className="banner-heading">{t('soilTerminalSuccessTitle')}</h4>
                      <p className="banner-text">{t('soilTerminalSuccessBody')}</p>
                    </div>
                  </div>
                  <div className="terminal-refresh-action">
                    <button
                      type="button"
                      className="reset-fresh-btn"
                      onClick={handleRemoveFile}
                    >
                      🔄 {t('soilUploadAnotherBtn')}
                    </button>
                  </div>
                </div>
              )}

              {/* EXTRACTED PARAMETERS DISPLAY CARD */}
              {ocrResult && ocrResult.soil_test && (
                <div className="extracted-params-wrapper">
                  <div className="params-header">
                    <h3>🧪 {t('soilExtractedTitle')}</h3>
                    {ocrResult.farm && (
                      <span className="farm-badge">
                        📍 {ocrResult.farm.village || 'Field Sample'}, {ocrResult.farm.district || ''}
                      </span>
                    )}
                  </div>

                  <div className="params-grid">
                    {Object.entries(ocrResult.soil_test).map(([key, val]) => {
                      if (!val || typeof val !== 'object') return null;
                      return (
                        <div key={key} className="param-stat-card">
                          <span className="param-label">{key}</span>
                          <div className="param-value-row">
                            <span className="param-val">{val.value ?? 'N/A'}</span>
                            {val.unit && <span className="param-unit">{val.unit}</span>}
                          </div>
                          {val.rating && (
                            <span className={`param-rating rating-${val.rating.toLowerCase().replace(/\s+/g, '-')}`}>
                              {val.rating}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {ocrResult.recommendations && (
                    <div className="recs-box">
                      <h4>🌱 {t('soilRecommendationsTitle')}</h4>
                      <p>
                        <strong>{t('soilCropSuggestionsLabel')}</strong> Winter Paddy, Mustard, Maize, Pulses
                      </p>
                      <p>
                        <strong>{t('soilFertilizerGuideLabel')}</strong> Urea (22 kg/acre), SSP (18 kg/acre), MOP (11 kg/acre), Organic Manure (1200 kg/acre).
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {uploadError && (
            <div className="soil-error-msg">
              ⚠️ {uploadError}
            </div>
          )}

          {ocrError && (
            <div className="soil-error-msg">
              ⚠️ {ocrError}
            </div>
          )}
        </section>
      </main>
    </div>
  );
};

export default SoilAdvisory;
