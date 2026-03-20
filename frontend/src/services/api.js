import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5001/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'multipart/form-data',
  },
});

// Request interceptor for progress tracking
api.interceptors.request.use((config) => {
  if (config.onUploadProgress) {
    config.onUploadProgress = config.onUploadProgress;
  }
  return config;
});

export const editorAPI = {
  addText: (file, text, x, y, page, fontSize) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('text', text);
    formData.append('x', x);
    formData.append('y', y);
    formData.append('page', page);
    formData.append('fontSize', fontSize);
    return api.post('/editor/add-text', formData, { responseType: 'blob' });
  },
  
  addImage: (file, image, x, y, page, width, height) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('image', image);
    formData.append('x', x);
    formData.append('y', y);
    formData.append('page', page);
    formData.append('width', width);
    formData.append('height', height);
    return api.post('/editor/add-image', formData, { responseType: 'blob' });
  },
  
  addWatermark: (file, watermark) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('watermark', watermark);
    return api.post('/editor/add-watermark', formData, { responseType: 'blob' });
  },
  
  rotatePage: (file, page, rotation) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('page', page);
    formData.append('rotation', rotation);
    return api.post('/editor/rotate-page', formData, { responseType: 'blob' });
  },
  
  addPageNumbers: (file) => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post('/editor/add-page-numbers', formData, { responseType: 'blob' });
  },

  removeWatermark: (file) => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post('/editor/remove-watermark', formData, { responseType: 'blob' });
  },
};

export const organizationAPI = {
  mergePDFs: (files, onProgress) => {
    const formData = new FormData();
    files.forEach(file => formData.append('files', file));
    return api.post('/organize/merge', formData, { 
      responseType: 'blob',
      onUploadProgress: onProgress
    });
  },
  
  splitPDF: (file, onProgress) => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post('/organize/split', formData, {
      responseType: 'blob',
      onUploadProgress: onProgress
    });
  },
  
  removePages: (file, pages) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('pages', pages.join(','));
    return api.post('/organize/remove-pages', formData, { responseType: 'blob' });
  },
  
  extractPages: (file, pages) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('pages', pages.join(','));
    return api.post('/organize/extract-pages', formData, { responseType: 'blob' });
  },
  
  reorderPages: (file, order) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('order', order.join(','));
    return api.post('/organize/reorder-pages', formData, { responseType: 'blob' });
  },
};

export const ocrAPI = {
  extractFromPDF: (file, preprocess = true, onProgress) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('preprocess', preprocess);
    return api.post('/ocr/extract-from-pdf', formData, {
      onUploadProgress: onProgress
    });
  },
  
  extractFromImage: (file, preprocess = true) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('preprocess', preprocess);
    return api.post('/ocr/extract-from-image', formData);
  },

  extractWithCoordinates: (file, preprocess = true) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('preprocess', preprocess);
    return api.post('/ocr/extract-with-coordinates', formData);
  },
};

export const conversionAPI = {
  imageToPDF: (files, onProgress) => {
    const formData = new FormData();
    files.forEach(file => formData.append('files', file));
    return api.post('/convert/image-to-pdf', formData, { 
      responseType: 'blob',
      onUploadProgress: onProgress
    });
  },
  
  pdfToImages: (file, format = 'png', dpi = 200, onProgress) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('format', format);
    formData.append('dpi', dpi);
    return api.post('/convert/pdf-to-images', formData, {
      responseType: 'blob',
      onUploadProgress: onProgress
    });
  },
  
  docxToPDF: (file, onProgress) => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post('/convert/docx-to-pdf', formData, { 
      responseType: 'blob',
      onUploadProgress: onProgress
    });
  },
  
  pdfToText: (file) => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post('/convert/pdf-to-text', formData);
  },
  
  htmlToPDF: (html, onProgress) => {
    const formData = new FormData();
    formData.append('html', html);
    return api.post('/convert/html-to-pdf', formData, { 
      responseType: 'blob',
      onUploadProgress: onProgress
    });
  },
};

export const compressionAPI = {
  compress: (file, quality = 'medium', onProgress) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('quality', quality);
    return api.post('/compress/compress', formData, { 
      responseType: 'blob',
      onUploadProgress: onProgress
    });
  },
  
  repair: (file, onProgress) => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post('/compress/repair', formData, { 
      responseType: 'blob',
      onUploadProgress: onProgress
    });
  },

  optimize: (file, onProgress) => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post('/compress/optimize', formData, { 
      responseType: 'blob',
      onUploadProgress: onProgress
    });
  },

  analyze: (file) => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post('/compress/analyze', formData);
  },
};

export const canvasAPI = {
  addElement: (file, element) => {
    const formData = new FormData();
    formData.append('file', file);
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
    
    return api.post('/canvas/add-element', formData, { responseType: 'blob' });
  },

  getPdfInfo: (file) => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post('/canvas/get-pdf-info', formData);
  },

  renderPage: (file, page = 0, dpi = 150) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('page', page);
    formData.append('dpi', dpi);
    return api.post('/canvas/render-page', formData, { responseType: 'blob' });
  },
};

// Utility functions for progress tracking
export const createProgressHandler = (onProgress) => {
  return (progressEvent) => {
    const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
    onProgress && onProgress(percentCompleted);
  };
};

// Error handling utility
export const handleApiError = (error) => {
  if (error.response) {
    // Server responded with error status
    return error.response.data?.error || `Server error: ${error.response.status}`;
  } else if (error.request) {
    // Request was made but no response received
    return 'Network error: No response from server';
  } else {
    // Something else happened
    return `Error: ${error.message}`;
  }
};

export default api;