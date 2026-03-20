from flask import Blueprint, request, send_file, jsonify
from app.services.pdf_organization import PDFOrganizer
from app.utils.file_handler import save_upload, get_output_path, cleanup_file
from app.utils.validators import validate_pdf, error_response
import os

bp = Blueprint('organization', __name__, url_prefix='/api/organize')

@bp.route('/merge', methods=['POST'])
def merge_pdfs():
    if 'files' not in request.files:
        return error_response('No files provided')
    
    files = request.files.getlist('files')
    input_paths = []
    
    try:
        for file in files:
            path, _ = save_upload(file)
            if not validate_pdf(path):
                for p in input_paths:
                    cleanup_file(p)
                return error_response('Invalid PDF file')
            input_paths.append(path)
        
        output_path = get_output_path('merged.pdf')
        PDFOrganizer.merge_pdfs(input_paths, output_path)
        
        for path in input_paths:
            cleanup_file(path)
        
        return send_file(output_path, as_attachment=True, download_name='merged.pdf')
    except Exception as e:
        for path in input_paths:
            cleanup_file(path)
        return error_response(str(e), 500)

@bp.route('/split', methods=['POST'])
def split_pdf():
    if 'file' not in request.files:
        return error_response('No file provided')
    
    file = request.files['file']
    input_path, _ = save_upload(file)
    output_dir = get_output_path('split_output')
    os.makedirs(output_dir, exist_ok=True)
    
    try:
        output_files = PDFOrganizer.split_pdf(input_path, output_dir)
        cleanup_file(input_path)
        return jsonify({'message': 'PDF split successfully', 'files': output_files}), 200
    except Exception as e:
        cleanup_file(input_path)
        return error_response(str(e), 500)

@bp.route('/remove-pages', methods=['POST'])
def remove_pages():
    if 'file' not in request.files:
        return error_response('No file provided')
    
    file = request.files['file']
    pages_to_remove = request.form.get('pages', '').split(',')
    pages_to_remove = [int(p) for p in pages_to_remove if p.strip().isdigit()]
    
    input_path, _ = save_upload(file)
    output_path = get_output_path('removed_pages.pdf')
    
    try:
        PDFOrganizer.remove_pages(input_path, output_path, pages_to_remove)
        cleanup_file(input_path)
        return send_file(output_path, as_attachment=True, download_name='removed_pages.pdf')
    except Exception as e:
        cleanup_file(input_path)
        cleanup_file(output_path)
        return error_response(str(e), 500)

@bp.route('/extract-pages', methods=['POST'])
def extract_pages():
    if 'file' not in request.files:
        return error_response('No file provided')
    
    file = request.files['file']
    pages_to_extract = request.form.get('pages', '').split(',')
    pages_to_extract = [int(p) for p in pages_to_extract if p.strip().isdigit()]
    
    input_path, _ = save_upload(file)
    output_path = get_output_path('extracted_pages.pdf')
    
    try:
        PDFOrganizer.extract_pages(input_path, output_path, pages_to_extract)
        cleanup_file(input_path)
        return send_file(output_path, as_attachment=True, download_name='extracted_pages.pdf')
    except Exception as e:
        cleanup_file(input_path)
        cleanup_file(output_path)
        return error_response(str(e), 500)

@bp.route('/reorder-pages', methods=['POST'])
def reorder_pages():
    if 'file' not in request.files:
        return error_response('No file provided')
    
    file = request.files['file']
    new_order = request.form.get('order', '').split(',')
    new_order = [int(p) for p in new_order if p.strip().isdigit()]
    
    input_path, _ = save_upload(file)
    output_path = get_output_path('reordered.pdf')
    
    try:
        PDFOrganizer.reorder_pages(input_path, output_path, new_order)
        cleanup_file(input_path)
        return send_file(output_path, as_attachment=True, download_name='reordered.pdf')
    except Exception as e:
        cleanup_file(input_path)
        cleanup_file(output_path)
        return error_response(str(e), 500)
