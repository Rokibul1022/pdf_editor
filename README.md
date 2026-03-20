# PDF Editor Pro

A full-featured web application for editing PDF files with character-level precision. Built with Flask backend and React frontend, featuring direct text extraction, OCR support, real-time canvas editing, and comprehensive PDF manipulation tools including merge, split, compress, watermark removal, and format conversion. Supports async processing with Celery and Redis for optimal performance.

## Features

- **Character-Level Text Editing**: Click and edit any character in PDF documents
- **Direct Text Extraction**: Fast extraction from text-based PDFs with OCR fallback
- **Interactive Canvas**: Real-time PDF rendering with visual editing tools
- **PDF Operations**: Merge, split, compress, rotate, and extract pages
- **Format Conversion**: Convert between PDF, images, DOCX, and HTML
- **Async Processing**: Celery task queue for heavy operations
- **Auto Cleanup**: Scheduled file retention management

## Tech Stack

**Backend**: Flask, PyMuPDF, Tesseract OCR, Celery, Redis  
**Frontend**: React 18, Axios, Canvas API  
**Processing**: PyPDF2, ReportLab, OpenCV, python-docx

## Quick Start

## Project Structure

## Quick Start

### Prerequisites
- Python 3.8+
- Node.js 16+
- Redis server
- Tesseract OCR

### Installation

```bash
# Clone repository
git clone <repository-url>
cd pdf_editor

# Backend setup
cd backend
python3 -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt

# Frontend setup
cd ../frontend
npm install

# Start Redis
brew services start redis  # macOS
# sudo systemctl start redis  # Linux
```

### Running

```bash
# Terminal 1: Backend
cd backend
source venv/bin/activate
python run.py

# Terminal 2: Celery Worker
cd backend
source venv/bin/activate
celery -A celery_worker.celery worker --loglevel=info

# Terminal 3: Frontend
cd frontend
npm start
```

Access at: http://localhost:3000

## API Endpoints

### Canvas & Text Editing
- `POST /api/canvas/extract-text-regions` - Extract all characters from PDF
- `POST /api/canvas/edit-text-region` - Edit specific text region
- `POST /api/canvas/render-page` - Render PDF page as image
- `POST /api/canvas/get-pdf-info` - Get PDF metadata

### PDF Operations
- `POST /api/organize/merge` - Merge PDFs
- `POST /api/organize/split` - Split PDF
- `POST /api/compress/compress` - Compress PDF
- `POST /api/convert/image-to-pdf` - Convert images to PDF

## License

MIT License

## Contributing

Pull requests welcome. For major changes, please open an issue first.# pdf_editor
