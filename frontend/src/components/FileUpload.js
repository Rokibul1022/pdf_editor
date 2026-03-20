import React, { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';

const FileUpload = ({ 
  onFileSelect, 
  onMultiFileSelect, 
  accept = '.pdf', 
  multiple = false, 
  maxFiles = 10,
  maxSize = 52428800 // 50MB
}) => {
  const [uploadProgress, setUploadProgress] = useState({});
  const [errors, setErrors] = useState([]);

  const onDrop = useCallback((acceptedFiles, rejectedFiles) => {
    setErrors([]);
    
    // Handle rejected files
    if (rejectedFiles.length > 0) {
      const newErrors = rejectedFiles.map(({ file, errors }) => ({
        file: file.name,
        errors: errors.map(e => e.message)
      }));
      setErrors(newErrors);
    }

    // Handle accepted files
    if (acceptedFiles.length > 0) {
      if (multiple) {
        // Initialize progress for each file
        const initialProgress = {};
        acceptedFiles.forEach(file => {
          initialProgress[file.name] = 0;
        });
        setUploadProgress(initialProgress);
        
        onMultiFileSelect && onMultiFileSelect(acceptedFiles);
      } else {
        const file = acceptedFiles[0];
        setUploadProgress({ [file.name]: 0 });
        onFileSelect && onFileSelect(file);
      }
    }
  }, [multiple, onFileSelect, onMultiFileSelect]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
      'image/*': ['.png', '.jpg', '.jpeg', '.gif', '.bmp'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx']
    },
    multiple,
    maxFiles,
    maxSize
  });

  const updateProgress = (fileName, progress) => {
    setUploadProgress(prev => ({
      ...prev,
      [fileName]: progress
    }));
  };

  const removeFile = (fileName) => {
    setUploadProgress(prev => {
      const newProgress = { ...prev };
      delete newProgress[fileName];
      return newProgress;
    });
  };

  return (
    <div className="file-upload">
      <div 
        {...getRootProps()} 
        className={`dropzone ${isDragActive ? 'active' : ''}`}
        style={{
          border: '2px dashed #ccc',
          borderRadius: '8px',
          padding: '40px 20px',
          textAlign: 'center',
          cursor: 'pointer',
          backgroundColor: isDragActive ? '#f0f8ff' : '#fafafa',
          transition: 'all 0.3s ease'
        }}
      >
        <input {...getInputProps()} />
        <div className="upload-icon" style={{ fontSize: '48px', marginBottom: '16px' }}>
          📁
        </div>
        {isDragActive ? (
          <p style={{ margin: 0, fontSize: '16px', color: '#667eea' }}>
            Drop the files here...
          </p>
        ) : (
          <div>
            <p style={{ margin: '0 0 8px 0', fontSize: '16px', fontWeight: 'bold' }}>
              {multiple ? 'Drop files here or click to select' : 'Drop file here or click to select'}
            </p>
            <p style={{ margin: 0, fontSize: '14px', color: '#666' }}>
              {accept === '.pdf' ? 'PDF files only' : 'PDF, Images, DOCX files'}
              {multiple && ` (max ${maxFiles} files)`}
            </p>
            <p style={{ margin: '8px 0 0 0', fontSize: '12px', color: '#999' }}>
              Max file size: {Math.round(maxSize / 1024 / 1024)}MB
            </p>
          </div>
        )}
      </div>

      {/* Progress indicators */}
      {Object.keys(uploadProgress).length > 0 && (
        <div className="upload-progress" style={{ marginTop: '16px' }}>
          <h4>Upload Progress:</h4>
          {Object.entries(uploadProgress).map(([fileName, progress]) => (
            <div key={fileName} className="progress-item" style={{ marginBottom: '8px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '14px', fontWeight: 'bold' }}>{fileName}</span>
                <button 
                  onClick={() => removeFile(fileName)}
                  style={{ 
                    background: 'none', 
                    border: 'none', 
                    cursor: 'pointer',
                    fontSize: '16px'
                  }}
                >
                  ❌
                </button>
              </div>
              <div 
                style={{
                  width: '100%',
                  height: '8px',
                  backgroundColor: '#e0e0e0',
                  borderRadius: '4px',
                  overflow: 'hidden',
                  marginTop: '4px'
                }}
              >
                <div 
                  style={{
                    width: `${progress}%`,
                    height: '100%',
                    backgroundColor: progress === 100 ? '#4caf50' : '#667eea',
                    transition: 'width 0.3s ease'
                  }}
                />
              </div>
              <span style={{ fontSize: '12px', color: '#666' }}>
                {progress === 100 ? 'Complete' : `${progress}%`}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Error messages */}
      {errors.length > 0 && (
        <div className="upload-errors" style={{ marginTop: '16px' }}>
          <h4 style={{ color: '#f44336' }}>Upload Errors:</h4>
          {errors.map((error, index) => (
            <div key={index} style={{ 
              padding: '8px 12px', 
              backgroundColor: '#ffebee', 
              border: '1px solid #f44336',
              borderRadius: '4px',
              marginBottom: '8px'
            }}>
              <strong>{error.file}:</strong>
              <ul style={{ margin: '4px 0 0 16px' }}>
                {error.errors.map((err, i) => (
                  <li key={i} style={{ color: '#f44336', fontSize: '14px' }}>{err}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default FileUpload;