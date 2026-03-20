import React, { useRef, useEffect, useState, useCallback } from 'react';
import axios from 'axios';

const CanvasEditor = ({ pdfUrl, selectedFile, onAddElement }) => {
  const canvasRef = useRef(null);
  const textInputRef = useRef(null);
  const [tool, setTool] = useState('text');
  const [isDrawing, setIsDrawing] = useState(false);
  const [startPos, setStartPos] = useState({ x: 0, y: 0 });
  const [elements, setElements] = useState([]);
  const [textInput, setTextInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [cursorPosition, setCursorPosition] = useState({ x: 0, y: 0 });
  const [typingText, setTypingText] = useState('');
  const [editingElement, setEditingElement] = useState(null);
  const [pdfImage, setPdfImage] = useState(null);
  const [pdfInfo, setPdfInfo] = useState(null);
  const [currentPage, setCurrentPage] = useState(0);
  const [loading, setLoading] = useState(false);
  const [selectedElement, setSelectedElement] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);
  const [loadedImages, setLoadedImages] = useState({});
  const [showEditToolbox, setShowEditToolbox] = useState(false);
  const [editToolboxPosition, setEditToolboxPosition] = useState({ x: 0, y: 0 });
  const [hoveredElement, setHoveredElement] = useState(null);
  const [pdfTextRegions, setPdfTextRegions] = useState([]);
  const [loadingTextRegions, setLoadingTextRegions] = useState(false);
  const [editedPdfFile, setEditedPdfFile] = useState(null);

  const loadPdfPage = useCallback(async (pageNum = 0) => {
    if (!selectedFile && !editedPdfFile) return;
    
    const fileToLoad = editedPdfFile || selectedFile;
    
    setLoading(true);
    setLoadingTextRegions(true);
    try {
      const formData = new FormData();
      formData.append('file', fileToLoad);
      formData.append('page', pageNum);
      formData.append('dpi', 150);

      const response = await axios.post('http://localhost:5001/api/canvas/render-page', formData, {
        responseType: 'blob'
      });

      const imageUrl = URL.createObjectURL(response.data);
      const img = new Image();
      img.onload = () => {
        setPdfImage(img);
        setLoading(false);
      };
      img.src = imageUrl;
      
      // Extract text regions from PDF
      const textFormData = new FormData();
      textFormData.append('file', fileToLoad);
      textFormData.append('page', pageNum);
      textFormData.append('dpi', 150);
      
      const textResponse = await axios.post('http://localhost:5001/api/canvas/extract-text-regions', textFormData);
      if (textResponse.data.success) {
        // Scale text regions to match canvas size
        const regions = textResponse.data.text_regions.map(region => ({
          ...region,
          // Scale coordinates from PDF to canvas (150 DPI = 2.08x scale)
          x: region.x * 2.08,
          y: region.y * 2.08,
          width: region.width * 2.08,
          height: region.height * 2.08
        }));
        setPdfTextRegions(regions);
        console.log('Loaded', regions.length, 'characters (each character is editable)');
        if (regions.length > 0) {
          console.log('Sample characters:', regions.slice(0, 10).map(r => r.text).join(''));
        }
      }
      setLoadingTextRegions(false);
    } catch (error) {
      console.error('Error loading PDF page:', error);
      setLoading(false);
      setLoadingTextRegions(false);
    }
  }, [selectedFile, editedPdfFile]);

  const getPdfInfo = useCallback(async () => {
    if (!selectedFile) return;
    
    try {
      const formData = new FormData();
      formData.append('file', selectedFile);

      const response = await axios.post('http://localhost:5001/api/canvas/get-pdf-info', formData);
      setPdfInfo(response.data);
    } catch (error) {
      console.error('Error getting PDF info:', error);
    }
  }, [selectedFile]);

  useEffect(() => {
    if (selectedFile) {
      getPdfInfo();
      loadPdfPage(0);
    }
  }, [selectedFile, getPdfInfo, loadPdfPage]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    if (pdfImage) {
      const scale = Math.min(canvas.width / pdfImage.width, canvas.height / pdfImage.height);
      const scaledWidth = pdfImage.width * scale;
      const scaledHeight = pdfImage.height * scale;
      const x = (canvas.width - scaledWidth) / 2;
      const y = (canvas.height - scaledHeight) / 2;
      
      ctx.drawImage(pdfImage, x, y, scaledWidth, scaledHeight);
    } else {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.strokeStyle = '#ddd';
      ctx.strokeRect(0, 0, canvas.width, canvas.height);
      
      if (loading) {
        ctx.fillStyle = '#666';
        ctx.font = '16px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('Loading PDF...', canvas.width / 2, canvas.height / 2);
      }
    }
    
    // Draw all elements
    elements.forEach((element, index) => {
      if (index !== editingElement) {
        const isSelected = index === selectedElement;
        const isHovered = index === hoveredElement;
        drawElement(ctx, element, isSelected, isHovered);
      }
    });
    
    // Draw PDF text regions with hover effect
    pdfTextRegions.forEach((region, index) => {
      const isHovered = hoveredElement === `pdf-${index}`;
      const isSelected = selectedElement === `pdf-${index}`;
      
      // Always draw debug rectangles to see text regions
      ctx.save();
      
      if (isHovered || isSelected) {
        if (isHovered && !isSelected) {
          ctx.fillStyle = 'rgba(255, 235, 59, 0.3)';
          ctx.fillRect(region.x, region.y, region.width, region.height);
          ctx.strokeStyle = '#FFC107';
          ctx.lineWidth = 2;
          ctx.strokeRect(region.x, region.y, region.width, region.height);
        }
        if (isSelected) {
          ctx.fillStyle = 'rgba(255, 235, 59, 0.5)';
          ctx.fillRect(region.x, region.y, region.width, region.height);
          ctx.strokeStyle = '#FF9800';
          ctx.lineWidth = 3;
          ctx.setLineDash([4, 4]);
          ctx.strokeRect(region.x, region.y, region.width, region.height);
          ctx.setLineDash([]);
        }
      } else {
        // Show faint outline for all text regions (debug mode)
        ctx.strokeStyle = 'rgba(255, 200, 0, 0.3)';
        ctx.lineWidth = 1;
        ctx.setLineDash([2, 2]);
        ctx.strokeRect(region.x, region.y, region.width, region.height);
        ctx.setLineDash([]);
      }
      
      ctx.restore();
    });

    // Draw typing text
    if (isTyping && typingText) {
      ctx.font = '16px Arial';
      ctx.fillStyle = '#000000';
      ctx.textBaseline = 'top';
      ctx.textAlign = 'left';
      ctx.direction = 'ltr';
      ctx.fillText(typingText, cursorPosition.x, cursorPosition.y);
    }
    
    // Draw cursor if typing (after text so it appears at the end)
    if (isTyping) {
      const fontSize = 16;
      ctx.font = `${fontSize}px Arial`;
      const textWidth = typingText ? ctx.measureText(typingText).width : 0;
      const cursorX = cursorPosition.x + textWidth;
      
      ctx.save();
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cursorX, cursorPosition.y);
      ctx.lineTo(cursorX, cursorPosition.y + fontSize);
      ctx.stroke();
      ctx.restore();
    }
  }, [elements, pdfImage, loading, selectedElement, isTyping, cursorPosition, editingElement, loadedImages, typingText, hoveredElement, pdfTextRegions]);

  const drawElement = (ctx, element, isSelected, isHovered) => {
    ctx.save();
    
    switch (element.type) {
      case 'text':
        ctx.font = `${element.fontSize || 16}px Arial`;
        ctx.fillStyle = element.color || '#000000';
        ctx.textBaseline = 'top';
        ctx.textAlign = 'left';
        ctx.direction = 'ltr';
        ctx.fillText(element.text, element.x, element.y);
        
        const metrics = ctx.measureText(element.text);
        
        // Show hover effect
        if (isHovered && !isSelected) {
          ctx.fillStyle = 'rgba(33, 150, 243, 0.1)';
          ctx.fillRect(element.x - 2, element.y - 2, metrics.width + 4, element.fontSize + 4);
          ctx.strokeStyle = '#2196F3';
          ctx.lineWidth = 1;
          ctx.strokeRect(element.x - 2, element.y - 2, metrics.width + 4, element.fontSize + 4);
        }
        
        // Show selection
        if (isSelected) {
          ctx.fillStyle = 'rgba(33, 150, 243, 0.2)';
          ctx.fillRect(element.x - 2, element.y - 2, metrics.width + 4, element.fontSize + 4);
          ctx.strokeStyle = '#2196F3';
          ctx.lineWidth = 2;
          ctx.setLineDash([4, 4]);
          ctx.strokeRect(element.x - 2, element.y - 2, metrics.width + 4, element.fontSize + 4);
          ctx.setLineDash([]);
        }
        break;
        
      case 'rectangle':
        ctx.strokeStyle = element.color || '#000000';
        ctx.lineWidth = isSelected ? 3 : 2;
        if (isHovered && !isSelected) {
          ctx.strokeStyle = '#2196F3';
          ctx.lineWidth = 2;
        }
        if (isSelected) {
          ctx.strokeStyle = '#2196F3';
          ctx.setLineDash([4, 4]);
        }
        ctx.strokeRect(element.x, element.y, element.width, element.height);
        ctx.setLineDash([]);
        break;
        
      case 'circle':
        ctx.strokeStyle = element.color || '#000000';
        ctx.lineWidth = isSelected ? 3 : 2;
        if (isHovered && !isSelected) {
          ctx.strokeStyle = '#2196F3';
          ctx.lineWidth = 2;
        }
        if (isSelected) {
          ctx.strokeStyle = '#2196F3';
          ctx.setLineDash([4, 4]);
        }
        ctx.beginPath();
        ctx.arc(element.x + element.width/2, element.y + element.height/2, 
                Math.min(element.width, element.height)/2, 0, 2 * Math.PI);
        ctx.stroke();
        ctx.setLineDash([]);
        break;
        
      case 'image':
        if (element.imageData) {
          // Load and cache image
          if (!loadedImages[element.imageData]) {
            const img = new Image();
            img.onload = () => {
              setLoadedImages(prev => ({ ...prev, [element.imageData]: img }));
            };
            img.src = element.imageData;
          } else {
            // Draw cached image
            ctx.drawImage(loadedImages[element.imageData], element.x, element.y, element.width, element.height);
          }
        } else {
          // Placeholder if image not loaded yet
          ctx.fillStyle = '#f0f0f0';
          ctx.fillRect(element.x, element.y, element.width, element.height);
          ctx.fillStyle = '#666';
          ctx.font = '12px Arial';
          ctx.textAlign = 'center';
          ctx.fillText('Loading...', element.x + element.width/2, element.y + element.height/2);
        }
        
        // Draw selection border if selected or hovered
        if (isHovered && !isSelected) {
          ctx.strokeStyle = '#2196F3';
          ctx.lineWidth = 2;
          ctx.strokeRect(element.x, element.y, element.width, element.height);
        }
        if (isSelected) {
          ctx.strokeStyle = '#2196F3';
          ctx.lineWidth = 3;
          ctx.setLineDash([4, 4]);
          ctx.strokeRect(element.x, element.y, element.width, element.height);
          ctx.setLineDash([]);
        } else {
          ctx.strokeStyle = '#ccc';
          ctx.lineWidth = 1;
          ctx.strokeRect(element.x, element.y, element.width, element.height);
        }
        break;
      default:
        break;
    }
    
    ctx.restore();
  };

  const drawCursor = (ctx, pos) => {
    ctx.save();
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 2;
    ctx.beginPath();
    const fontSize = 16;
    ctx.moveTo(pos.x, pos.y);
    ctx.lineTo(pos.x, pos.y + fontSize);
    ctx.stroke();
    ctx.restore();
  };

  const getCursorStyle = () => {
    if (tool === 'select') {
      if (isDragging) return 'move';
      return 'default';
    }
    if (tool === 'text') return 'text';
    return 'crosshair';
  };

  const isPointInElement = (x, y, element) => {
    if (element.type === 'text') {
      const ctx = canvasRef.current.getContext('2d');
      ctx.font = `${element.fontSize || 16}px Arial`;
      ctx.textBaseline = 'top';
      const metrics = ctx.measureText(element.text);
      return x >= element.x - 2 && x <= element.x + metrics.width + 2 &&
             y >= element.y - 2 && y <= element.y + element.fontSize + 2;
    } else if (element.type === 'rectangle' || element.type === 'image') {
      return x >= element.x && x <= element.x + element.width &&
             y >= element.y && y <= element.y + element.height;
    } else if (element.type === 'circle') {
      const centerX = element.x + element.width / 2;
      const centerY = element.y + element.height / 2;
      const radius = Math.min(element.width, element.height) / 2;
      const distance = Math.sqrt((x - centerX) ** 2 + (y - centerY) ** 2);
      return distance <= radius;
    }
    return false;
  };

  const handleEditText = () => {
    if (typeof selectedElement === 'string' && selectedElement.startsWith('pdf-')) {
      // Editing PDF text region
      const index = parseInt(selectedElement.replace('pdf-', ''));
      const region = pdfTextRegions[index];
      setEditingElement(`pdf-${index}`);
      setTypingText(region.text);
      setCursorPosition({ x: region.x, y: region.y });
      setIsTyping(true);
      setShowEditToolbox(false);
      setSelectedElement(null);
      setTimeout(() => canvasRef.current?.focus(), 0);
    } else if (selectedElement !== null && elements[selectedElement]?.type === 'text') {
      // Editing added text element
      const element = elements[selectedElement];
      setEditingElement(selectedElement);
      setTypingText(element.text);
      setCursorPosition({ x: element.x, y: element.y });
      setIsTyping(true);
      setShowEditToolbox(false);
      setElements(prev => prev.filter((_, idx) => idx !== selectedElement));
      setSelectedElement(null);
      setTimeout(() => canvasRef.current?.focus(), 0);
    }
  };

  const handleDeleteElement = () => {
    if (selectedElement !== null) {
      setElements(prev => prev.filter((_, index) => index !== selectedElement));
      setSelectedElement(null);
      setShowEditToolbox(false);
      setHasChanges(true);
    }
  };

  const handleDuplicateElement = () => {
    if (selectedElement !== null) {
      const element = { ...elements[selectedElement] };
      element.x += 20;
      element.y += 20;
      setElements(prev => [...prev, element]);
      setShowEditToolbox(false);
      setHasChanges(true);
    }
  };

  const handleCanvasClick = (e) => {
    const rect = canvasRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    if (tool === 'text') {
      // Check PDF text regions first
      for (let i = pdfTextRegions.length - 1; i >= 0; i--) {
        const region = pdfTextRegions[i];
        const padding = 5;
        if (x >= region.x - padding && x <= region.x + region.width + padding &&
            y >= region.y - padding && y <= region.y + region.height + padding) {
          setSelectedElement(`pdf-${i}`);
          setShowEditToolbox(true);
          setEditToolboxPosition({ x: region.x, y: region.y - 40 });
          console.log('Selected PDF text:', region.text);
          return;
        }
      }
      
      // Then check added elements
      for (let i = elements.length - 1; i >= 0; i--) {
        if (elements[i].type === 'text' && isPointInElement(x, y, elements[i])) {
          setSelectedElement(i);
          setShowEditToolbox(true);
          setEditToolboxPosition({ x: elements[i].x, y: elements[i].y - 40 });
          return;
        }
      }
      
      setShowEditToolbox(false);
      setCursorPosition({ x, y });
      setTypingText('');
      setIsTyping(true);
      setEditingElement(null);
      setSelectedElement(null);
      setTimeout(() => canvasRef.current?.focus(), 0);
      return;
    }
    
    if (tool === 'select') {
      setShowEditToolbox(false);
      for (let i = elements.length - 1; i >= 0; i--) {
        if (isPointInElement(x, y, elements[i])) {
          setSelectedElement(i);
          setIsDragging(true);
          setStartPos({ x: x - elements[i].x, y: y - elements[i].y });
          return;
        }
      }
      setSelectedElement(null);
    }
    
    setShowEditToolbox(false);
  };

  const handleMouseDown = (e) => {
    if (tool === 'text' || tool === 'select') return;
    
    const rect = canvasRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    setIsDrawing(true);
    setStartPos({ x, y });
  };

  const handleMouseMove = (e) => {
    const rect = canvasRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    // Check for hover on PDF text regions when using text tool
    if (tool === 'text' && !isTyping) {
      let foundHover = false;
      
      // Check PDF text regions first
      for (let i = pdfTextRegions.length - 1; i >= 0; i--) {
        const region = pdfTextRegions[i];
        // Add some padding for easier selection
        const padding = 5;
        if (x >= region.x - padding && x <= region.x + region.width + padding &&
            y >= region.y - padding && y <= region.y + region.height + padding) {
          setHoveredElement(`pdf-${i}`);
          foundHover = true;
          break;
        }
      }
      
      // Then check added elements
      if (!foundHover) {
        for (let i = elements.length - 1; i >= 0; i--) {
          if (elements[i].type === 'text' && isPointInElement(x, y, elements[i])) {
            setHoveredElement(i);
            foundHover = true;
            break;
          }
        }
      }
      
      if (!foundHover) {
        setHoveredElement(null);
      }
    } else {
      setHoveredElement(null);
    }
    
    if (isDragging && selectedElement !== null && tool === 'select') {
      setElements(prev => {
        const newElements = [...prev];
        const element = { ...newElements[selectedElement] };
        element.x = x - startPos.x;
        element.y = y - startPos.y;
        newElements[selectedElement] = element;
        return newElements;
      });
      setHasChanges(true);
    }
  };

  const handleMouseUp = (e) => {
    if (isDragging) {
      setIsDragging(false);
      return;
    }
    
    if (!isDrawing) return;
    
    const rect = canvasRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    const width = Math.abs(x - startPos.x);
    const height = Math.abs(y - startPos.y);
    const finalX = Math.min(startPos.x, x);
    const finalY = Math.min(startPos.y, y);
    
    if (width > 10 && height > 10) {
      const newElement = {
        type: tool,
        x: finalX,
        y: finalY,
        width,
        height,
        color: '#000000'
      };
      
      setElements([...elements, newElement]);
      setHasChanges(true);
    }
    
    setIsDrawing(false);
  };

  const handleKeyDown = (e) => {
    // Handle Delete key when element is selected (not typing)
    if (!isTyping && e.key === 'Delete' && selectedElement !== null) {
      handleDeleteSelected();
      return;
    }
    
    if (!isTyping) return;

    if (e.key === 'Escape') {
      setIsTyping(false);
      setTypingText('');
      setEditingElement(null);
      return;
    }

    if (e.key === 'Enter') {
      if (typingText.trim()) {
        const fontSize = 16;
        
        // Check if editing PDF text region
        if (typeof editingElement === 'string' && editingElement.startsWith('pdf-')) {
          const index = parseInt(editingElement.replace('pdf-', ''));
          const region = pdfTextRegions[index];
          
          // Send request to edit PDF text region
          const formData = new FormData();
          formData.append('file', editedPdfFile || selectedFile);
          formData.append('page', currentPage);
          formData.append('x', region.x / 2.08);
          formData.append('y', region.y / 2.08);
          formData.append('width', region.width / 2.08);
          formData.append('height', region.height / 2.08);
          formData.append('text', typingText);
          formData.append('fontSize', region.size / 2.08 || fontSize);
          
          axios.post('http://localhost:5001/api/canvas/edit-text-region', formData, {
            responseType: 'blob'
          }).then(response => {
            // Create new file from response and update state
            const blob = response.data;
            const file = new File([blob], selectedFile.name, { type: 'application/pdf' });
            setEditedPdfFile(file);
            
            // Reload the page with edited PDF
            loadPdfPage(currentPage);
            setHasChanges(true);
          }).catch(error => {
            console.error('Error editing PDF text:', error);
            alert('Failed to edit PDF text');
          });
        } else {
          // Add new text element
          const newElement = {
            type: 'text',
            x: cursorPosition.x,
            y: cursorPosition.y,
            text: typingText,
            fontSize: fontSize,
            color: '#000000'
          };
          setElements(prev => [...prev, newElement]);
        }
        setHasChanges(true);
      }
      setIsTyping(false);
      setTypingText('');
      setEditingElement(null);
      return;
    }
    
    if (e.key === 'Backspace') {
      e.preventDefault();
      e.stopPropagation();
      setTypingText(prev => prev.slice(0, -1));
      return;
    }
    
    if (e.key === 'Delete') {
      e.preventDefault();
      e.stopPropagation();
      // Delete key while typing does nothing (or could delete forward if cursor position tracked)
      return;
    }
    
    // Handle regular character input
    if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      e.stopPropagation();
      setTypingText(prev => prev + e.key);
    }
  };

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      // Create image preview
      const reader = new FileReader();
      reader.onload = (event) => {
        const img = new Image();
        img.onload = () => {
          // Calculate aspect ratio
          const maxWidth = 200;
          const maxHeight = 200;
          let width = img.width;
          let height = img.height;
          
          if (width > maxWidth || height > maxHeight) {
            const ratio = Math.min(maxWidth / width, maxHeight / height);
            width = width * ratio;
            height = height * ratio;
          }
          
          // Use cursor position or default position
          const x = cursorPosition.x || 50;
          const y = cursorPosition.y || 50;
          
          const newElement = {
            type: 'image',
            x: x,
            y: y,
            width: width,
            height: height,
            file: file,
            imageData: event.target.result // Store base64 image data
          };
          
          setElements([...elements, newElement]);
          setHasChanges(true);
        };
        img.src = event.target.result;
      };
      reader.readAsDataURL(file);
    }
  };

  const handleDeleteSelected = () => {
    if (selectedElement !== null) {
      setElements(prev => prev.filter((_, index) => index !== selectedElement));
      setSelectedElement(null);
      setHasChanges(true);
    }
    // Also handle deleting while typing
    if (isTyping && typingText) {
      setIsTyping(false);
      setTypingText('');
      setEditingElement(null);
      setHasChanges(true);
    }
  };

  const handleSaveDownload = async () => {
    if (!hasChanges || elements.length === 0) {
      alert('No changes to save!');
      return;
    }

    // For now, just trigger the last element to be saved
    // In a real implementation, you'd save all elements
    const lastElement = elements[elements.length - 1];
    if (lastElement && onAddElement) {
      onAddElement(lastElement);
    }
    
    setHasChanges(false);
    alert('PDF will be downloaded with your changes!');
  };

  const handlePageChange = (direction) => {
    if (!pdfInfo) return;
    
    const newPage = direction === 'next' 
      ? Math.min(currentPage + 1, pdfInfo.page_count - 1)
      : Math.max(currentPage - 1, 0);
    
    if (newPage !== currentPage) {
      setCurrentPage(newPage);
      loadPdfPage(newPage);
      setElements([]);
      setSelectedElement(null);
      setHasChanges(false);
    }
  };

  return (
    <div className="canvas-editor">
      <div className="canvas-toolbar-compact">
        <div className="tool-group-compact">
          <button 
            className={`tool-btn-compact ${tool === 'text' ? 'active' : ''}`}
            onClick={() => setTool('text')}
            title="Text Tool (T)"
          >
            T
          </button>
          <button 
            className={`tool-btn-compact ${tool === 'select' ? 'active' : ''}`}
            onClick={() => setTool('select')}
            title="Select (V)"
          >
            ⬆️
          </button>
          <button 
            className={`tool-btn-compact ${tool === 'rectangle' ? 'active' : ''}`}
            onClick={() => setTool('rectangle')}
            title="Rectangle (R)"
          >
            ▭
          </button>
          <button 
            className={`tool-btn-compact ${tool === 'circle' ? 'active' : ''}`}
            onClick={() => setTool('circle')}
            title="Circle (C)"
          >
            ○
          </button>
          <label className="tool-btn-compact" title="Image (I)">
            🖼
            <input 
              type="file" 
              accept="image/*" 
              onChange={handleImageUpload}
              style={{ display: 'none' }}
            />
          </label>
          <button 
            className="tool-btn-compact"
            onClick={handleDeleteSelected}
            disabled={selectedElement === null}
            title="Delete (Del)"
          >
            🗑
          </button>
          <button 
            className="tool-btn-compact save-btn"
            onClick={handleSaveDownload}
            disabled={!hasChanges}
            title="Save & Download"
          >
            💾
          </button>
        </div>

        {pdfInfo && (
          <div className="page-controls-compact">
            <button 
              className="page-btn-compact"
              onClick={() => handlePageChange('prev')}
              disabled={currentPage === 0}
            >
              ◀
            </button>
            <span className="page-info-compact">{currentPage + 1}/{pdfInfo.page_count}</span>
            <button 
              className="page-btn-compact"
              onClick={() => handlePageChange('next')}
              disabled={currentPage === pdfInfo.page_count - 1}
            >
              ▶
            </button>
          </div>
        )}
      </div>
      
      <div className="canvas-container-large">
        {loadingTextRegions && (
          <div style={{
            position: 'absolute',
            top: '10px',
            left: '50%',
            transform: 'translateX(-50%)',
            backgroundColor: '#2196F3',
            color: 'white',
            padding: '8px 16px',
            borderRadius: '4px',
            zIndex: 1000,
            fontSize: '14px'
          }}>
            Loading text regions...
          </div>
        )}
        {!loadingTextRegions && pdfTextRegions.length > 0 && (
          <div style={{
            position: 'absolute',
            top: '10px',
            left: '50%',
            transform: 'translateX(-50%)',
            backgroundColor: '#4CAF50',
            color: 'white',
            padding: '8px 16px',
            borderRadius: '4px',
            zIndex: 1000,
            fontSize: '14px'
          }}>
            ✓ {pdfTextRegions.length} characters detected (click any character to edit)
          </div>
        )}
        <div style={{ position: 'relative' }}>
          <canvas
            ref={canvasRef}
            width={1000}
            height={1200}
            onClick={handleCanvasClick}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onKeyDown={handleKeyDown}
            tabIndex={0}
            autoFocus
            style={{ 
              border: '1px solid #ddd', 
              cursor: getCursorStyle(),
              backgroundColor: 'white',
              userSelect: 'none',
              boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
            }}
          />
          
          {showEditToolbox && selectedElement !== null && (
            <div
              style={{
                position: 'absolute',
                left: `${editToolboxPosition.x}px`,
                top: `${editToolboxPosition.y}px`,
                backgroundColor: 'white',
                border: '2px solid #2196F3',
                borderRadius: '8px',
                padding: '8px',
                display: 'flex',
                gap: '8px',
                boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
                zIndex: 1000
              }}
            >
              <button
                onClick={handleEditText}
                style={{
                  padding: '6px 12px',
                  border: 'none',
                  borderRadius: '4px',
                  backgroundColor: '#2196F3',
                  color: 'white',
                  cursor: 'pointer',
                  fontSize: '14px',
                  fontWeight: '500'
                }}
                title="Edit Text"
              >
                ✏️ Edit
              </button>
              <button
                onClick={handleDuplicateElement}
                style={{
                  padding: '6px 12px',
                  border: 'none',
                  borderRadius: '4px',
                  backgroundColor: '#4CAF50',
                  color: 'white',
                  cursor: 'pointer',
                  fontSize: '14px',
                  fontWeight: '500'
                }}
                title="Duplicate"
              >
                📋 Copy
              </button>
              <button
                onClick={handleDeleteElement}
                style={{
                  padding: '6px 12px',
                  border: 'none',
                  borderRadius: '4px',
                  backgroundColor: '#f44336',
                  color: 'white',
                  cursor: 'pointer',
                  fontSize: '14px',
                  fontWeight: '500'
                }}
                title="Delete"
              >
                🗑️ Delete
              </button>
              <button
                onClick={() => setShowEditToolbox(false)}
                style={{
                  padding: '6px 12px',
                  border: 'none',
                  borderRadius: '4px',
                  backgroundColor: '#999',
                  color: 'white',
                  cursor: 'pointer',
                  fontSize: '14px',
                  fontWeight: '500'
                }}
                title="Close"
              >
                ✕
              </button>
            </div>
          )}

        </div>
      </div>
      
      {hasChanges && (
        <div className="changes-indicator">
          ⚠️ You have unsaved changes. Click 💾 to save and download.
        </div>
      )}
    </div>
  );
};

export default CanvasEditor;