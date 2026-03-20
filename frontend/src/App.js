import React, { useState, useRef } from 'react';
import FileUpload from './components/FileUpload';
import CanvasEditor from './components/CanvasEditor';
import PDFViewer from './components/PDFViewer';
import { editorAPI, organizationAPI, ocrAPI, conversionAPI, compressionAPI } from './services/api';
import './App.css';

function App() {
  const [selectedFile, setSelectedFile] = useState(null);
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [pdfUrl, setPdfUrl] = useState(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [activeTab, setActiveTab] = useState('canvas');
  const [textInput, setTextInput] = useState('Sample Text');
  const [watermarkInput, setWatermarkInput] = useState('CONFIDENTIAL');
  const [progress, setProgress] = useState(0);
  const [operationInProgress, setOperationInProgress] = useState(false);
  const fileInputRef = useRef(null);

  const handleFileSelect = (file) => {
    setSelectedFile(file);
    const url = URL.createObjectURL(file);
    setPdfUrl(url);
    setMessage(`Selected: ${file.name}`);
    setSelectedFiles([file]); // Reset multi-file selection
  };

  const handleMultiFileSelect = (files) => {
    setSelectedFiles(files);
    if (files.length > 0) {
      setSelectedFile(files[0]); // Set first file as primary
      const url = URL.createObjectURL(files[0]);
      setPdfUrl(url);
      setMessage(`Selected ${files.length} files`);
    }
  };

  const downloadBlob = (blob, filename) => {
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
  };

  const showProgress = (message, duration = 0) => {
    setOperationInProgress(true);
    setMessage(message);
    setProgress(0);
    
    if (duration > 0) {
      const interval = setInterval(() => {
        setProgress(prev => {
          if (prev >= 90) {
            clearInterval(interval);
            return 90;
          }
          return prev + 10;
        });
      }, duration / 10);
    }
  };

  const hideProgress = (finalMessage = '') => {
    setProgress(100);
    setTimeout(() => {
      setOperationInProgress(false);
      setProgress(0);
      if (finalMessage) setMessage(finalMessage);
    }, 500);
  };

  const handleCanvasElement = async (element) => {
    if (!selectedFile) return;
    
    showProgress('Adding element to PDF...', 2000);
    
    try {
      const formData = new FormData();
      formData.append('file', selectedFile);
      formData.append('type', element.type);
      formData.append('x', element.x);
      formData.append('y', element.y);
      
      if (element.type === 'text') {
        formData.append('text', element.text);
        formData.append('fontSize', element.fontSize || 16);
      } else if (element.type === 'rectangle' || element.type === 'circle') {
        formData.append('width', element.width);
        formData.append('height', element.height);
      } else if (element.type === 'image' && element.file) {
        formData.append('image', element.file);
        formData.append('width', element.width);
        formData.append('height', element.height);
      }
      
      const response = await fetch('http://localhost:5001/api/canvas/add-element', {
        method: 'POST',
        body: formData
      });
      
      if (response.ok) {
        const blob = await response.blob();
        downloadBlob(blob, 'edited.pdf');
        hideProgress(`${element.type} added and PDF downloaded!`);
      } else {
        const error = await response.json();
        hideProgress(`Error: ${error.error}`);
      }
    } catch (error) {
      hideProgress(`Error: ${error.message}`);
    }
  };

  const handleOperation = async (operation, params = {}) => {
    if (!selectedFile && !selectedFiles.length) {
      setMessage('Please select a file first');
      return;
    }
    
    const operationMessages = {
      'addText': 'Adding text to PDF...',
      'addWatermark': 'Adding watermark...',
      'addPageNumbers': 'Adding page numbers...',
      'rotatePage': 'Rotating page...',
      'compress': 'Compressing PDF...',
      'ocr': 'Extracting text with OCR...',
      'pdfToText': 'Extracting text...',
      'merge': 'Merging PDFs...',
      'split': 'Splitting PDF...',
      'imageToPdf': 'Converting images to PDF...',
      'pdfToImages': 'Converting PDF to images...',
      'docxToPdf': 'Converting DOCX to PDF...'
    };

    showProgress(operationMessages[operation] || 'Processing...', 3000);
    
    try {
      let response;
      
      switch (operation) {
        case 'addText':
          response = await editorAPI.addText(selectedFile, textInput, 100, 100, 0, 16);
          downloadBlob(response.data, 'text-added.pdf');
          hideProgress('Text added successfully!');
          break;
          
        case 'addWatermark':
          response = await editorAPI.addWatermark(selectedFile, watermarkInput);
          downloadBlob(response.data, 'watermarked.pdf');
          hideProgress('Watermark added successfully!');
          break;
          
        case 'addPageNumbers':
          response = await editorAPI.addPageNumbers(selectedFile);
          downloadBlob(response.data, 'numbered.pdf');
          hideProgress('Page numbers added successfully!');
          break;
          
        case 'rotatePage':
          response = await editorAPI.rotatePage(selectedFile, 0, 90);
          downloadBlob(response.data, 'rotated.pdf');
          hideProgress('Page rotated successfully!');
          break;

        case 'removeWatermark':
          response = await editorAPI.removeWatermark(selectedFile);
          downloadBlob(response.data, 'no_watermark.pdf');
          hideProgress('Watermark removed successfully!');
          break;
          
        case 'compress':
          response = await compressionAPI.compress(selectedFile, 'medium');
          downloadBlob(response.data, 'compressed.pdf');
          hideProgress('PDF compressed successfully!');
          break;
          
        case 'ocr':
          response = await ocrAPI.extractFromPDF(selectedFile, true);
          console.log('OCR Results:', response.data);
          hideProgress('OCR completed! Check console for results.');
          break;
          
        case 'pdfToText':
          response = await conversionAPI.pdfToText(selectedFile);
          console.log('Extracted Text:', response.data);
          hideProgress('Text extracted! Check console for results.');
          break;

        case 'merge':
          if (selectedFiles.length < 2) {
            hideProgress('Please select at least 2 files to merge');
            return;
          }
          response = await organizationAPI.mergePDFs(selectedFiles);
          downloadBlob(response.data, 'merged.pdf');
          hideProgress('PDFs merged successfully!');
          break;

        case 'split':
          response = await organizationAPI.splitPDF(selectedFile);
          downloadBlob(response.data, 'split_pages.zip');
          hideProgress('PDF split successfully!');
          break;

        case 'imageToPdf':
          const imageFiles = selectedFiles.filter(f => 
            f.type.startsWith('image/'));
          if (imageFiles.length === 0) {
            hideProgress('Please select image files');
            return;
          }
          response = await conversionAPI.imageToPDF(imageFiles);
          downloadBlob(response.data, 'images_to_pdf.pdf');
          hideProgress('Images converted to PDF!');
          break;

        case 'pdfToImages':
          response = await conversionAPI.pdfToImages(selectedFile, 'png', 200);
          downloadBlob(response.data, 'pdf_images.zip');
          hideProgress('PDF converted to images!');
          break;

        case 'docxToPdf':
          if (!selectedFile.name.toLowerCase().endsWith('.docx')) {
            hideProgress('Please select a DOCX file');
            return;
          }
          response = await conversionAPI.docxToPDF(selectedFile);
          downloadBlob(response.data, 'docx_to_pdf.pdf');
          hideProgress('DOCX converted to PDF!');
          break;
          
        default:
          hideProgress('Operation not implemented yet');
      }
    } catch (error) {
      console.error('Error:', error);
      hideProgress(`Error: ${error.response?.data?.error || error.message}`);
    }
  };

  const handleNewFile = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="app">
      <header className="app-header">
        <div className="header-content">
          <h1>PDF Editor Pro</h1>
          <p>Professional PDF editing with advanced features</p>
        </div>
      </header>

      <div className="app-body">
        <div className="sidebar">
          <div className="file-section">
            <h3>Document</h3>
            {!selectedFile ? (
              <FileUpload 
                onFileSelect={handleFileSelect}
                onMultiFileSelect={handleMultiFileSelect}
                accept=".pdf,.png,.jpg,.jpeg,.docx"
                multiple={activeTab === 'organize' || activeTab === 'convert'}
                maxFiles={10}
              />
            ) : (
              <div className="file-info">
                <div className="file-details">
                  <strong>{selectedFile.name}</strong>
                  <span>{(selectedFile.size / 1024 / 1024).toFixed(2)} MB</span>
                  {selectedFiles.length > 1 && (
                    <span>+ {selectedFiles.length - 1} more files</span>
                  )}
                </div>
                <button onClick={handleNewFile} className="btn-secondary">
                  Change Files
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg,.docx"
                  multiple={activeTab === 'organize' || activeTab === 'convert'}
                  onChange={(e) => {
                    const files = Array.from(e.target.files);
                    if (files.length > 1) {
                      handleMultiFileSelect(files);
                    } else if (files.length === 1) {
                      handleFileSelect(files[0]);
                    }
                  }}
                  style={{ display: 'none' }}
                />
              </div>
            )}
          </div>

          <div className="tabs">
            <button 
              className={`tab ${activeTab === 'canvas' ? 'active' : ''}`}
              onClick={() => setActiveTab('canvas')}
            >
              Canvas
            </button>
            <button 
              className={`tab ${activeTab === 'edit' ? 'active' : ''}`}
              onClick={() => setActiveTab('edit')}
            >
              Edit
            </button>
            <button 
              className={`tab ${activeTab === 'organize' ? 'active' : ''}`}
              onClick={() => setActiveTab('organize')}
            >
              Organize
            </button>
            <button 
              className={`tab ${activeTab === 'convert' ? 'active' : ''}`}
              onClick={() => setActiveTab('convert')}
            >
              Convert
            </button>
          </div>

          <div className="tools">
            {activeTab === 'canvas' && (
              <div className="tool-group">
                <h4>Canvas Mode</h4>
                <p style={{ fontSize: '12px', color: '#666', marginBottom: '15px' }}>
                  Interactive PDF editing with visual canvas
                </p>
              </div>
            )}

            {activeTab === 'edit' && (
              <div className="tool-group">
                <h4>Text Tools</h4>
                <div className="input-group">
                  <input
                    type="text"
                    value={textInput}
                    onChange={(e) => setTextInput(e.target.value)}
                    placeholder="Enter text to add"
                  />
                  <button onClick={() => handleOperation('addText')} disabled={operationInProgress}>
                    Add Text
                  </button>
                </div>
                
                <h4>Watermark</h4>
                <div className="input-group">
                  <input
                    type="text"
                    value={watermarkInput}
                    onChange={(e) => setWatermarkInput(e.target.value)}
                    placeholder="Watermark text"
                  />
                  <button onClick={() => handleOperation('addWatermark')} disabled={operationInProgress}>
                    Add Watermark
                  </button>
                </div>
                
                <h4>Page Tools</h4>
                <button onClick={() => handleOperation('addPageNumbers')} disabled={operationInProgress}>
                  Add Page Numbers
                </button>
                <button onClick={() => handleOperation('rotatePage')} disabled={operationInProgress}>
                  Rotate Page
                </button>
                <button onClick={() => handleOperation('removeWatermark')} disabled={operationInProgress}>
                  Remove Watermark
                </button>
              </div>
            )}

            {activeTab === 'organize' && (
              <div className="tool-group">
                <h4>PDF Organization</h4>
                <button onClick={() => handleOperation('merge')} disabled={operationInProgress}>
                  Merge PDFs
                </button>
                <button onClick={() => handleOperation('split')} disabled={operationInProgress}>
                  Split PDF
                </button>
                
                <h4>Compression</h4>
                <button onClick={() => handleOperation('compress')} disabled={operationInProgress}>
                  Compress PDF
                </button>
              </div>
            )}

            {activeTab === 'convert' && (
              <div className="tool-group">
                <h4>Conversion</h4>
                <button onClick={() => handleOperation('imageToPdf')} disabled={operationInProgress}>
                  Images to PDF
                </button>
                <button onClick={() => handleOperation('pdfToImages')} disabled={operationInProgress}>
                  PDF to Images
                </button>
                <button onClick={() => handleOperation('docxToPdf')} disabled={operationInProgress}>
                  DOCX to PDF
                </button>
                
                <h4>Text Extraction</h4>
                <button onClick={() => handleOperation('ocr')} disabled={operationInProgress}>
                  OCR Extract
                </button>
                <button onClick={() => handleOperation('pdfToText')} disabled={operationInProgress}>
                  Extract Text
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="main-content">
          {activeTab === 'canvas' && selectedFile ? (
            <CanvasEditor 
              pdfUrl={pdfUrl} 
              selectedFile={selectedFile}
              onAddElement={handleCanvasElement}
            />
          ) : activeTab === 'edit' && pdfUrl ? (
            <PDFViewer 
              pdfUrl={pdfUrl}
              selectedFile={selectedFile}
            />
          ) : pdfUrl ? (
            <div className="pdf-viewer">
              <div className="pdf-container">
                <iframe
                  src={pdfUrl}
                  width="100%"
                  height="100%"
                  title="PDF Viewer"
                  style={{ border: 'none' }}
                />
              </div>
            </div>
          ) : (
            <div className="empty-state">
              <h3>No Files Selected</h3>
              <p>Upload files to start editing</p>
            </div>
          )}
        </div>
      </div>

      {/* Progress indicator */}
      {operationInProgress && (
        <div className="progress-overlay">
          <div className="progress-modal">
            <div className="progress-content">
              <div className="spinner"></div>
              <p>{message}</p>
              <div className="progress-bar">
                <div 
                  className="progress-fill" 
                  style={{ width: `${progress}%` }}
                ></div>
              </div>
              <span>{progress}%</span>
            </div>
          </div>
        </div>
      )}

      {/* Status bar */}
      {message && !operationInProgress && (
        <div className="status-bar">
          <span>{message}</span>
        </div>
      )}
    </div>
  );
}

export default App;