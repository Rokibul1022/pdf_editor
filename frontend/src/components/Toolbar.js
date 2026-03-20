import React from 'react';

const Toolbar = ({ onAction, disabled }) => {
  const tools = [
    { id: 'text', label: 'Add Text', icon: '📝' },
    { id: 'image', label: 'Add Image', icon: '🖼️' },
    { id: 'watermark', label: 'Watermark', icon: '💧' },
    { id: 'rotate', label: 'Rotate', icon: '🔄' },
    { id: 'compress', label: 'Compress', icon: '📦' },
  ];

  return (
    <div className="toolbar">
      {tools.map(tool => (
        <button
          key={tool.id}
          className="tool-btn"
          onClick={() => onAction(tool.id)}
          disabled={disabled}
          title={tool.label}
        >
          <span className="tool-icon">{tool.icon}</span>
          <span className="tool-label">{tool.label}</span>
        </button>
      ))}
    </div>
  );
};

export default Toolbar;