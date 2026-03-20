from flask import Blueprint, request, send_file, jsonify
from app.services.conversion_service import ConversionService
from app.utils.file_handler import save_upload, get_output_path, cleanup_file
from app.utils.validators import validate_pdf, error_response
import os
import zipfile

bp = Blueprint('conversion', __name__, url_prefix='/api/convert')

@bp.route('/image-to-pdf', methods=['POST'])
def image_to_pdf():
    if 'files' not in request.files:
        return error_response('No files provided')
    
    files = request.files.getlist('files')
    if not files:
        return error_response('No image files provided')
    
    input_paths = []
    try:
        # Save all uploaded images
        for file in files:
            if not file.filename.lower().endswith(('.png', '.jpg', '.jpeg', '.gif', '.bmp')):
                return error_response(f'Invalid image file: {file.filename}')
            input_path, _ = save_upload(file)
            input_paths.append(input_path)
        
        output_path = get_output_path('images_to_pdf.pdf')
        
        # Convert images to PDF
        ConversionService.images_to_pdf(input_paths, output_path)
        
        # Cleanup input files
        for path in input_paths:
            cleanup_file(path)
        
        return send_file(output_path, as_attachment=True, download_name='images_to_pdf.pdf')
        
    except Exception as e:
        # Cleanup on error
        for path in input_paths:
            cleanup_file(path)
        return error_response(str(e), 500)

@bp.route('/pdf-to-images', methods=['POST'])
def pdf_to_images():
    if 'file' not in request.files:
        return error_response('No file provided')
    
    file = request.files['file']
    format = request.form.get('format', 'png')
    dpi = int(request.form.get('dpi', 200))
    
    input_path, _ = save_upload(file)
    
    if not validate_pdf(input_path):
        cleanup_file(input_path)
        return error_response('Invalid PDF file')
    
    try:
        output_dir = get_output_path('pdf_to_images')
        os.makedirs(output_dir, exist_ok=True)
        
        # Convert PDF to images
        output_files = ConversionService.pdf_to_images(input_path, output_dir, format, dpi)
        
        # Create ZIP file with all images
        zip_path = get_output_path('pdf_images.zip')
        with zipfile.ZipFile(zip_path, 'w') as zipf:
            for file_info in output_files:
                zipf.write(file_info['path'], file_info['filename'])
                cleanup_file(file_info['path'])
        
        cleanup_file(input_path)
        os.rmdir(output_dir)
        
        return send_file(zip_path, as_attachment=True, download_name='pdf_images.zip')
        
    except Exception as e:
        cleanup_file(input_path)
        return error_response(str(e), 500)

@bp.route('/docx-to-pdf', methods=['POST'])
def docx_to_pdf():
    if 'file' not in request.files:
        return error_response('No file provided')
    
    file = request.files['file']
    
    if not file.filename.lower().endswith('.docx'):
        return error_response('Invalid DOCX file')
    
    input_path, _ = save_upload(file)
    
    try:
        output_path = get_output_path('docx_to_pdf.pdf')
        
        # Convert DOCX to PDF
        ConversionService.docx_to_pdf(input_path, output_path)
        
        cleanup_file(input_path)
        return send_file(output_path, as_attachment=True, download_name='docx_to_pdf.pdf')
        
    except Exception as e:
        cleanup_file(input_path)
        return error_response(str(e), 500)

@bp.route('/pdf-to-text', methods=['POST'])
def pdf_to_text():
    if 'file' not in request.files:
        return error_response('No file provided')
    
    file = request.files['file']
    input_path, _ = save_upload(file)
    
    if not validate_pdf(input_path):
        cleanup_file(input_path)
        return error_response('Invalid PDF file')
    
    try:
        # Extract text from PDF
        result = ConversionService.pdf_to_text(input_path)
        
        cleanup_file(input_path)
        return jsonify(result)
        
    except Exception as e:
        cleanup_file(input_path)
        return error_response(str(e), 500)

@bp.route('/html-to-pdf', methods=['POST'])
def html_to_pdf():
    html_content = request.form.get('html', '')
    
    if not html_content:
        return error_response('No HTML content provided')
    
    try:
        output_path = get_output_path('html_to_pdf.pdf')
        
        # Convert HTML to PDF
        ConversionService.html_to_pdf(html_content, output_path)
        
        return send_file(output_path, as_attachment=True, download_name='html_to_pdf.pdf')
        
    except Exception as e:
        return error_response(str(e), 500)