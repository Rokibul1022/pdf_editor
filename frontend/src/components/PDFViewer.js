import React, { useState, useEffect } from 'react';
import { Document, Page, pdfjs } from 'react-pdf';
import axios from 'axios';

// Set up PDF.js worker
pdfjs.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.js`;

const PDFViewer = ({ pdfUrl, selectedFile, onPageSelect }) => {
  const [numPages, setNumPages] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [scale, setScale] = useState(1.0);
  const [thumbnails, setThumbnails] = useState([]);
  const [showThumbnails, setShowThumbnails] = useState(false);
  const [loading, setLoading] = useState(false);

  const onDocumentLoadSuccess = ({ numPages }) => {
    setNumPages(numPages);
    generateThumbnails(numPages);
  };

  const generateThumbnails = async (totalPages) => {
    if (!selectedFile) return;
    
    setLoading(true);
    const thumbnailPromises = [];
    
    for (let i = 0; i < Math.min(totalPages, 10); i++) { // Limit to first 10 pages
      const promise = generateThumbnail(i);
      thumbnailPromises.push(promise);
    }
    
    try {
      const results = await Promise.all(thumbnailPromises);
      setThumbnails(results.filter(Boolean));
    } catch (error) {
      console.error('Error generating thumbnails:', error);
    }
    setLoading(false);
  };

  const generateThumbnail = async (pageNum) => {
    try {
      const formData = new FormData();
      formData.append('file', selectedFile);
      formData.append('page', pageNum);
      formData.append('dpi', 72); // Lower DPI for thumbnails

      const response = await axios.post('http://localhost:5001/api/canvas/render-page', formData, {
        responseType: 'blob'
      });

      const imageUrl = URL.createObjectURL(response.data);
      return {
        page: pageNum + 1,
        imageUrl
      };
    } catch (error) {
      console.error(`Error generating thumbnail for page ${pageNum + 1}:`, error);
      return null;
    }
  };

  const handlePageClick = (pageNum) => {
    setCurrentPage(pageNum);
    onPageSelect && onPageSelect(pageNum - 1);
  };

  const handleZoom = (direction) => {
    setScale(prev => {
      const newScale = direction === 'in' ? prev * 1.2 : prev / 1.2;
      return Math.max(0.5, Math.min(3.0, newScale));
    });
  };

  return (
    <div className="pdf-viewer">
      {/* Toolbar */}
      <div className="pdf-toolbar" style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '10px',
        backgroundColor: '#f5f5f5',
        borderBottom: '1px solid #ddd'
      }}>
        <div className="page-controls">
          <button 
            onClick={() => handlePageClick(Math.max(1, currentPage - 1))}
            disabled={currentPage <= 1}
            style={{ marginRight: '8px' }}
          >
            ← Prev
          </button>
          <span style={{ margin: '0 16px' }}>
            Page {currentPage} of {numPages || '?'}
          </span>
          <button 
            onClick={() => handlePageClick(Math.min(numPages || 1, currentPage + 1))}
            disabled={currentPage >= (numPages || 1)}
            style={{ marginLeft: '8px' }}
          >
            Next →
          </button>
        </div>

        <div className="zoom-controls">
          <button 
            onClick={() => handleZoom('out')}
            disabled={scale <= 0.5}
            style={{ marginRight: '8px' }}
          >
            🔍-
          </button>
          <span style={{ margin: '0 8px' }}>
            {Math.round(scale * 100)}%
          </span>
          <button 
            onClick={() => handleZoom('in')}
            disabled={scale >= 3.0}
            style={{ marginLeft: '8px' }}
          >
            🔍+
          </button>
        </div>

        <button 
          onClick={() => setShowThumbnails(!showThumbnails)}
          style={{
            padding: '8px 16px',
            backgroundColor: showThumbnails ? '#667eea' : '#fff',
            color: showThumbnails ? '#fff' : '#333',
            border: '1px solid #ddd',
            borderRadius: '4px',
            cursor: 'pointer'
          }}
        >
          📑 Thumbnails
        </button>
      </div>

      <div className="pdf-content" style={{ display: 'flex', height: 'calc(100vh - 200px)' }}>
        {/* Thumbnail sidebar */}
        {showThumbnails && (
          <div className="thumbnail-sidebar" style={{
            width: '200px',
            backgroundColor: '#f9f9f9',
            borderRight: '1px solid #ddd',
            overflowY: 'auto',
            padding: '10px'
          }}>
            <h4 style={{ margin: '0 0 16px 0', fontSize: '14px' }}>Pages</h4>
            {loading && <p style={{ fontSize: '12px', color: '#666' }}>Loading thumbnails...</p>}
            {thumbnails.map((thumbnail) => (
              <div 
                key={thumbnail.page}
                className={`thumbnail ${currentPage === thumbnail.page ? 'active' : ''}`}
                onClick={() => handlePageClick(thumbnail.page)}
                style={{
                  marginBottom: '12px',
                  padding: '8px',
                  border: currentPage === thumbnail.page ? '2px solid #667eea' : '1px solid #ddd',
                  borderRadius: '4px',
                  cursor: 'pointer',
                  backgroundColor: currentPage === thumbnail.page ? '#f0f8ff' : '#fff'
                }}
              >
                <img 
                  src={thumbnail.imageUrl}
                  alt={`Page ${thumbnail.page}`}
                  style={{
                    width: '100%',
                    height: 'auto',
                    display: 'block'
                  }}
                />
                <p style={{ 
                  margin: '4px 0 0 0', 
                  fontSize: '12px', 
                  textAlign: 'center',
                  color: '#666'
                }}>
                  Page {thumbnail.page}
                </p>
              </div>
            ))}
          </div>
        )}

        {/* Main PDF view */}
        <div className="pdf-main" style={{
          flex: 1,
          overflow: 'auto',
          padding: '20px',
          display: 'flex',
          justifyContent: 'center'
        }}>
          {pdfUrl ? (
            <Document
              file={pdfUrl}
              onLoadSuccess={onDocumentLoadSuccess}
              loading={<div>Loading PDF...</div>}
              error={<div>Error loading PDF</div>}
            >
              <Page 
                pageNumber={currentPage} 
                scale={scale}
                renderTextLayer={false}
                renderAnnotationLayer={false}
              />
            </Document>
          ) : (
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              height: '100%',
              color: '#666',
              fontSize: '18px'
            }}>
              No PDF selected
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default PDFViewer;