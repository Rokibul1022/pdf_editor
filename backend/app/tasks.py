from app import celery
from app.services.pdf_editor import PDFEditor
from app.services.pdf_organization import PDFOrganizer
from app.services.conversion_service import ConversionService
from app.services.ocr_service import OCRService
from app.services.compression_service import CompressionService
from app.utils.file_handler import cleanup_file
import os
import time
from datetime import datetime, timedelta

@celery.task
def cleanup_old_files():
    """Clean up files older than FILE_RETENTION_HOURS"""
    from flask import current_app
    
    try:
        retention_hours = current_app.config.get('FILE_RETENTION_HOURS', 2)
        upload_folder = current_app.config.get('UPLOAD_FOLDER', 'uploads')
        
        cutoff_time = datetime.now() - timedelta(hours=retention_hours)
        
        for root, dirs, files in os.walk(upload_folder):
            for file in files:
                file_path = os.path.join(root, file)
                try:
                    file_time = datetime.fromtimestamp(os.path.getmtime(file_path))
                    if file_time < cutoff_time:
                        os.remove(file_path)
                        print(f"Cleaned up old file: {file_path}")
                except Exception as e:
                    print(f"Error cleaning up {file_path}: {e}")
        
        return f"Cleanup completed at {datetime.now()}"
    except Exception as e:
        return f"Cleanup failed: {str(e)}"

@celery.task
def async_pdf_compression(input_path, output_path, quality='medium'):
    """Async PDF compression task"""
    try:
        result_path = CompressionService.compress_pdf(input_path, output_path, quality)
        cleanup_file(input_path)
        return {
            'status': 'completed',
            'output_path': result_path,
            'message': 'PDF compressed successfully'
        }
    except Exception as e:
        cleanup_file(input_path)
        return {
            'status': 'failed',
            'error': str(e)
        }

@celery.task
def async_ocr_extraction(input_path, preprocess=True):
    """Async OCR extraction task"""
    try:
        results = OCRService.extract_text_from_pdf(input_path, preprocess)
        cleanup_file(input_path)
        return {
            'status': 'completed',
            'results': results,
            'message': 'OCR extraction completed'
        }
    except Exception as e:
        cleanup_file(input_path)
        return {
            'status': 'failed',
            'error': str(e)
        }

@celery.task
def async_pdf_conversion(input_path, output_path, conversion_type, **kwargs):
    """Async PDF conversion task"""
    try:
        if conversion_type == 'pdf_to_images':
            output_dir = kwargs.get('output_dir')
            format = kwargs.get('format', 'png')
            dpi = kwargs.get('dpi', 200)
            results = ConversionService.pdf_to_images(input_path, output_dir, format, dpi)
        elif conversion_type == 'images_to_pdf':
            image_paths = kwargs.get('image_paths', [])
            results = ConversionService.images_to_pdf(image_paths, output_path)
        elif conversion_type == 'docx_to_pdf':
            results = ConversionService.docx_to_pdf(input_path, output_path)
        elif conversion_type == 'html_to_pdf':
            html_content = kwargs.get('html_content', '')
            results = ConversionService.html_to_pdf(html_content, output_path)
        else:
            raise ValueError(f"Unknown conversion type: {conversion_type}")
        
        cleanup_file(input_path)
        return {
            'status': 'completed',
            'results': results,
            'message': f'{conversion_type} conversion completed'
        }
    except Exception as e:
        cleanup_file(input_path)
        return {
            'status': 'failed',
            'error': str(e)
        }

@celery.task
def async_pdf_merge(input_paths, output_path):
    """Async PDF merge task"""
    try:
        result_path = PDFOrganizer.merge_pdfs(input_paths, output_path)
        
        # Cleanup input files
        for path in input_paths:
            cleanup_file(path)
        
        return {
            'status': 'completed',
            'output_path': result_path,
            'message': 'PDFs merged successfully'
        }
    except Exception as e:
        # Cleanup on error
        for path in input_paths:
            cleanup_file(path)
        return {
            'status': 'failed',
            'error': str(e)
        }

@celery.task
def async_pdf_split(input_path, output_dir):
    """Async PDF split task"""
    try:
        results = PDFOrganizer.split_pdf(input_path, output_dir)
        cleanup_file(input_path)
        return {
            'status': 'completed',
            'results': results,
            'message': 'PDF split successfully'
        }
    except Exception as e:
        cleanup_file(input_path)
        return {
            'status': 'failed',
            'error': str(e)
        }

# Periodic task to clean up old files
from celery.schedules import crontab

celery.conf.beat_schedule = {
    'cleanup-old-files': {
        'task': 'app.tasks.cleanup_old_files',
        'schedule': crontab(minute=0),  # Run every hour
    },
}

celery.conf.timezone = 'UTC'