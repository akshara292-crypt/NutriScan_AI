import React, { useState, useRef, useEffect } from 'react';
import { Capacitor } from '@capacitor/core';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import {
  ScanIcon,
  UploadIcon,
  SparklesIcon,
  CheckCircleIcon,
  CloseIcon,
  FlameIcon,
  DumbbellIcon,
  WheatIcon,
  DropletIcon,
} from './Icons';
import { checkBackendHealth, uploadFoodImage, API_BASE_URL } from '../services/api';

export default function FoodScanner() {
  const [selectedImage, setSelectedImage] = useState(null);
  const [rawFile, setRawFile] = useState(null);
  const [imageMeta, setImageMeta] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [backendHealth, setBackendHealth] = useState({ status: 'checking', details: null });
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState(null);
  const [backendResponse, setBackendResponse] = useState(null);
  const fileInputRef = useRef(null);
  const isNative = Capacitor.isNativePlatform();

  // Check backend health on mount (8s timeout)
  const verifyHealth = async () => {
    setBackendHealth({ status: 'checking', details: null });
    const res = await checkBackendHealth(8000);
    if (res.success && res.data?.status === 'ok') {
      setBackendHealth({ status: 'connected', details: res.data });
    } else {
      setBackendHealth({ status: 'disconnected', details: res.error });
    }
  };

  useEffect(() => {
    verifyHealth();
  }, []);

  // Native Android Camera / Gallery capture via Capacitor Camera
  const handleNativeCapture = async (source) => {
    try {
      const photo = await Camera.getPhoto({
        quality: 85,
        allowEditing: false,
        resultType: CameraResultType.Uri,
        source,
        correctOrientation: true,
        width: 1600,
      });

      if (!photo?.webPath) {
        return;
      }

      const response = await fetch(photo.webPath);
      const blob = await response.blob();
      const format = (photo.format || 'jpeg').toLowerCase();
      const mimeType = blob.type || `image/${format === 'jpg' ? 'jpeg' : format}`;
      const file = new File([blob], `nutriscan-meal-${Date.now()}.${format}`, {
        type: mimeType,
      });

      handleFileChange(file);
    } catch (err) {
      const msg = (err?.message || '').toLowerCase();
      if (msg.includes('cancel') || msg.includes('user cancelled')) {
        return;
      }
      setErrorMessage(
        err?.message || 'Unable to access camera or photo gallery. Please allow camera/storage permissions in Android settings.'
      );
    }
  };

  const handleFileChange = (file) => {
    if (!file || !file.type.startsWith('image/')) {
      alert('Please select a valid image file (JPEG, PNG, WEBP).');
      return;
    }

    const previewUrl = URL.createObjectURL(file);
    setSelectedImage(previewUrl);
    setRawFile(file);
    setImageMeta({
      name: file.name,
      size: (file.size / (1024 * 1024)).toFixed(2) + ' MB',
      type: file.type,
    });
    setErrorMessage(null);
    setBackendResponse(null);
  };

  const onDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const onDragLeave = () => {
    setIsDragging(false);
  };

  const onDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileChange(e.dataTransfer.files[0]);
    }
  };

  const handleClear = () => {
    if (selectedImage) {
      URL.revokeObjectURL(selectedImage);
    }
    setSelectedImage(null);
    setRawFile(null);
    setImageMeta(null);
    setErrorMessage(null);
    setBackendResponse(null);
    setIsLoading(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Send uploaded image to POST /analyze-food with 30s timeout & guaranteed loading reset
  const handleScanAction = async () => {
    if (!selectedImage || !rawFile) {
      fileInputRef.current?.click();
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);
    setBackendResponse(null);

    try {
      // 60-second timeout enforced via AbortController in uploadFoodImage
      const data = await uploadFoodImage(rawFile, 60000);
      setBackendResponse(data);

      if (data.status === 'error' && data.error_message) {
        setErrorMessage(data.error_message);
      }

      if (backendHealth.status !== 'connected') {
        setBackendHealth({ status: 'connected', details: { status: 'ok' } });
      }
    } catch (err) {
      setErrorMessage(
        err.message || `Could not connect to FastAPI backend at ${API_BASE_URL}. Please check your internet connection and backend status.`
      );
    } finally {
      // Always stop loading on success, error, or timeout
      setIsLoading(false);
    }
  };

  return (
    <section className="food-scanner-card" id="food-scanner-section">
      <div className="scanner-header">
        <div className="scanner-title-group">
          <div className="scanner-badge-icon">
            <ScanIcon className="icon-emerald" />
          </div>
          <div>
            <h2 className="scanner-title">AI Food Scanner</h2>
            <p className="scanner-desc">
              Snap or upload a photo of your meal. Gemini Vision will identify ingredients and estimate nutritional metrics.
            </p>
          </div>
        </div>

        {/* Backend Health Status Badge */}
        {backendHealth.status === 'connected' && (
          <span
            className="step-tag"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', cursor: 'pointer' }}
            onClick={verifyHealth}
            title={`Connected to ${API_BASE_URL}. Tap to recheck.`}
          >
            <span style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: '#10b981', display: 'inline-block' }} />
            Backend Connected
          </span>
        )}

        {backendHealth.status === 'checking' && (
          <span
            className="step-tag"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
          >
            <span style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: '#f59e0b', display: 'inline-block' }} />
            Checking Backend...
          </span>
        )}

        {backendHealth.status === 'disconnected' && (
          <span
            className="step-tag"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              backgroundColor: '#fef2f2',
              borderColor: '#fca5a5',
              color: '#991b1b',
              cursor: 'pointer',
            }}
            onClick={verifyHealth}
            title={`Cannot reach ${API_BASE_URL}. Tap to retry.`}
          >
            <span style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: '#ef4444', display: 'inline-block' }} />
            Backend Offline (Tap to Retry)
          </span>
        )}
      </div>

      <div className="scanner-body">
        {/* Upload & Dropzone Area */}
        <div
          className={`dropzone ${isDragging ? 'dropzone-active' : ''} ${selectedImage ? 'dropzone-has-image' : ''}`}
          onDragOver={onDragOver}
          onDragLeave={onDragLeave}
          onDrop={onDrop}
          onClick={() => {
            if (selectedImage) return;
            if (isNative) {
              handleNativeCapture(CameraSource.Prompt);
            } else {
              fileInputRef.current?.click();
            }
          }}
        >
          <input
            type="file"
            ref={fileInputRef}
            onChange={(e) => e.target.files?.[0] && handleFileChange(e.target.files[0])}
            accept="image/*"
            className="hidden-file-input"
          />

          {!selectedImage ? (
            <div className="dropzone-empty-state">
              <div className="upload-circle-icon">
                <UploadIcon className="icon-pulse" />
              </div>
              <h3 className="dropzone-prompt">Upload Food Image</h3>
              <p className="dropzone-sub">
                Drag and drop your meal photo here, or <span className="browse-link">browse files</span>
              </p>
              <div className="file-hints">
                <span>PNG, JPG, WEBP up to 15MB (Auto-resized for fast analysis)</span>
              </div>
            </div>
          ) : (
            <div className="preview-container">
              <img src={selectedImage} alt="Food meal preview" className="preview-image" />
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleClear();
                }}
                className="remove-image-btn"
                title="Remove image"
                disabled={isLoading}
              >
                <CloseIcon className="icon-sm" />
              </button>
            </div>
          )}
        </div>

        {/* Action Controls & Readiness */}
        <div className="scanner-actions-panel">
          {selectedImage && imageMeta && (
            <div className="image-info-bar">
              <div className="image-file-details">
                <CheckCircleIcon className="check-icon" />
                <span className="file-name" title={imageMeta.name}>{imageMeta.name}</span>
                <span className="file-size">({imageMeta.size})</span>
              </div>
              <button onClick={handleClear} className="text-btn" disabled={isLoading}>Change Photo</button>
            </div>
          )}

          <div className="cta-button-row">
            {isNative && !selectedImage && (
              <div className="native-capture-actions">
                <button
                  type="button"
                  onClick={() => handleNativeCapture(CameraSource.Camera)}
                  className="primary-scan-button"
                  disabled={isLoading}
                >
                  <ScanIcon className="btn-icon" />
                  <span>Take Food Photo</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleNativeCapture(CameraSource.Photos)}
                  className="secondary-gallery-button"
                  disabled={isLoading}
                >
                  <UploadIcon className="btn-icon" />
                  <span>Choose from Gallery</span>
                </button>
              </div>
            )}

            {(!isNative || selectedImage) && (
              <button
                onClick={handleScanAction}
                className="primary-scan-button"
                disabled={isLoading}
                style={isLoading ? { opacity: 0.85, cursor: 'not-allowed' } : {}}
              >
                <ScanIcon className="btn-icon" />
                <span>
                  {isLoading
                    ? 'Analyzing with Gemini Vision...'
                    : selectedImage
                    ? 'Analyze Food Nutrition'
                    : 'Select Photo to Scan'}
                </span>
              </button>
            )}
          </div>

          {/* Loading Indicator */}
          {isLoading && (
            <div
              className="status-notice-card"
              style={{ backgroundColor: '#eff6ff', borderColor: '#bfdbfe' }}
            >
              <div className="status-notice-header" style={{ color: '#1e40af' }}>
                <SparklesIcon className="icon-amber" />
                <strong>Analyzing Image with Gemini Vision...</strong>
              </div>
              <p style={{ color: '#1d4ed8', marginBottom: '0.25rem' }}>
                Compressing image and extracting nutritional estimates. This usually takes 2–5 seconds...
              </p>
              <div style={{ fontSize: '0.75rem', color: '#6b7280' }}>
                Timeout limit: 60 seconds
              </div>
            </div>
          )}

          {/* Error Message Card */}
          {errorMessage && !isLoading && (
            <div
              className="status-notice-card"
              style={{ backgroundColor: '#fef2f2', borderColor: '#fca5a5' }}
            >
              <div className="status-notice-header" style={{ color: '#991b1b' }}>
                <CloseIcon className="icon-amber" style={{ color: '#dc2626' }} />
                <strong>Analysis Error</strong>
              </div>
              <p style={{ color: '#b91c1c', marginBottom: '0.5rem' }}>
                {errorMessage}
              </p>
              <div style={{ fontSize: '0.8rem', color: '#7f1d1d' }}>
                Please ensure your device has internet access and the NutriScan AI backend service is online.
              </div>
            </div>
          )}

          {/* Warning / Non-Food Notice */}
          {backendResponse && !isLoading && backendResponse.status === 'warning' && (
            <div
              className="status-notice-card"
              style={{ backgroundColor: '#fffbeb', borderColor: '#fde68a' }}
            >
              <div className="status-notice-header" style={{ color: '#92400e' }}>
                <SparklesIcon className="icon-amber" />
                <strong>{backendResponse.food_name || 'Non-Food Item Detected'}</strong>
              </div>
              <p style={{ color: '#78350f', marginBottom: '0.5rem' }}>
                {backendResponse.health_insights || 'The uploaded photo does not appear to contain edible food or beverages.'}
              </p>
              {backendResponse.detected_items && backendResponse.detected_items.length > 0 && (
                <div style={{ fontSize: '0.825rem', color: '#92400e' }}>
                  <strong>Detected objects:</strong> {backendResponse.detected_items.join(', ')}
                </div>
              )}
            </div>
          )}

          {/* Genuine Structured Nutrition Results */}
          {backendResponse && !isLoading && backendResponse.status === 'success' && backendResponse.nutrition_estimates && (
            <div className="status-notice-card">
              <div className="status-notice-header">
                <CheckCircleIcon className="check-icon" style={{ color: '#059669', width: '20px', height: '20px' }} />
                <strong style={{ fontSize: '1.05rem', color: '#065f46' }}>
                  {backendResponse.food_name}
                </strong>
                <span
                  style={{
                    marginLeft: 'auto',
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    backgroundColor: '#d1fae5',
                    color: '#065f46',
                    padding: '0.2rem 0.55rem',
                    borderRadius: '9999px',
                  }}
                >
                  Estimated Values
                </span>
              </div>

              <div style={{ fontSize: '0.875rem', color: '#047857', marginBottom: '0.75rem' }}>
                <strong>Serving Size:</strong> {backendResponse.serving_size || '1 serving'}
              </div>

              {/* Nutrition Estimates Grid */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(100px, 1fr))',
                  gap: '0.65rem',
                  marginBottom: '0.85rem',
                }}
              >
                {/* Calories */}
                <div style={{ backgroundColor: '#fef3c7', borderRadius: '8px', padding: '0.65rem 0.75rem', textAlign: 'center' }}>
                  <div style={{ fontSize: '0.75rem', color: '#92400e', fontWeight: 600, textTransform: 'uppercase' }}>Calories</div>
                  <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#78350f' }}>
                    {Math.round(backendResponse.nutrition_estimates.calories)}
                  </div>
                  <div style={{ fontSize: '0.7rem', color: '#b45309' }}>kcal</div>
                </div>

                {/* Protein */}
                <div style={{ backgroundColor: '#d1fae5', borderRadius: '8px', padding: '0.65rem 0.75rem', textAlign: 'center' }}>
                  <div style={{ fontSize: '0.75rem', color: '#065f46', fontWeight: 600, textTransform: 'uppercase' }}>Protein</div>
                  <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#064e3b' }}>
                    {backendResponse.nutrition_estimates.protein_g}
                  </div>
                  <div style={{ fontSize: '0.7rem', color: '#047857' }}>g</div>
                </div>

                {/* Carbs */}
                <div style={{ backgroundColor: '#e0f2fe', borderRadius: '8px', padding: '0.65rem 0.75rem', textAlign: 'center' }}>
                  <div style={{ fontSize: '0.75rem', color: '#0369a1', fontWeight: 600, textTransform: 'uppercase' }}>Carbs</div>
                  <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0c4a6e' }}>
                    {backendResponse.nutrition_estimates.carbohydrates_g}
                  </div>
                  <div style={{ fontSize: '0.7rem', color: '#0284c7' }}>g</div>
                </div>

                {/* Fat */}
                <div style={{ backgroundColor: '#ede9fe', borderRadius: '8px', padding: '0.65rem 0.75rem', textAlign: 'center' }}>
                  <div style={{ fontSize: '0.75rem', color: '#6d28d9', fontWeight: 600, textTransform: 'uppercase' }}>Fat</div>
                  <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#4c1d95' }}>
                    {backendResponse.nutrition_estimates.fat_g}
                  </div>
                  <div style={{ fontSize: '0.7rem', color: '#7c3aed' }}>g</div>
                </div>

                {/* Fiber */}
                <div style={{ backgroundColor: '#f1f5f9', borderRadius: '8px', padding: '0.65rem 0.75rem', textAlign: 'center' }}>
                  <div style={{ fontSize: '0.75rem', color: '#475569', fontWeight: 600, textTransform: 'uppercase' }}>Fiber</div>
                  <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#1e293b' }}>
                    {backendResponse.nutrition_estimates.fiber_g}
                  </div>
                  <div style={{ fontSize: '0.7rem', color: '#64748b' }}>g</div>
                </div>

                {/* Sugar */}
                <div style={{ backgroundColor: '#fce7f3', borderRadius: '8px', padding: '0.65rem 0.75rem', textAlign: 'center' }}>
                  <div style={{ fontSize: '0.75rem', color: '#be185d', fontWeight: 600, textTransform: 'uppercase' }}>Sugar</div>
                  <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#831843' }}>
                    {backendResponse.nutrition_estimates.sugar_g}
                  </div>
                  <div style={{ fontSize: '0.7rem', color: '#db2777' }}>g</div>
                </div>
              </div>

              {/* Detected Ingredients */}
              {backendResponse.detected_items && backendResponse.detected_items.length > 0 && (
                <div style={{ marginBottom: '0.65rem' }}>
                  <span style={{ fontSize: '0.8rem', fontWeight: 600, color: '#065f46' }}>Detected Ingredients: </span>
                  <div style={{ display: 'inline-flex', flexWrap: 'wrap', gap: '0.35rem', marginTop: '0.25rem' }}>
                    {backendResponse.detected_items.map((item, idx) => (
                      <span
                        key={idx}
                        style={{
                          fontSize: '0.75rem',
                          backgroundColor: '#e8f5e9',
                          color: '#1b5e20',
                          padding: '0.15rem 0.45rem',
                          borderRadius: '4px',
                          border: '1px solid #c8e6c9',
                        }}
                      >
                        {item}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Health Insights */}
              {backendResponse.health_insights && (
                <div style={{ fontSize: '0.825rem', color: '#166534', marginBottom: '0.65rem' }}>
                  💡 <em>{backendResponse.health_insights}</em>
                </div>
              )}

              {/* Estimate Disclaimer */}
              <div
                style={{
                  fontSize: '0.725rem',
                  color: '#6b7280',
                  borderTop: '1px solid #d1fae5',
                  paddingTop: '0.45rem',
                  marginTop: '0.35rem',
                  lineHeight: 1.4,
                }}
              >
                ⚠️ {backendResponse.disclaimer}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
