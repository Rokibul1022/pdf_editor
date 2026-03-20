from flask import Blueprint, request, jsonify
from app.services.ocr_service import OCRService
from app.utils.file_handler import save_upload, cleanup_file
from app.utils.validators import validate_pdf, validate_image, error_response

bp = Blueprint('ocr', __name__, url_prefix='/api/ocr')

@bp.route('/extract-from-pdf', methods=['POST'])
def extract_from_pdf():
    if 'file' not in request.files:
        return error_response('No file provided')
    
    file = request.files['file']
    preprocess = request.form.get('preprocess', 'true').lower() == 'true'
    
    input_path, _ = save_upload(file)
    
    if not validate_pdf(input_path):
        cleanup_file(input_path)
        return error_response('Invalid PDF file')
    
    try:
        results = OCRService.extract_text_from_pdf(input_path, preprocess)
        cleanup_file(input_path)
        return jsonify({'results': results}), 200
    except Exception as e:
        cleanup_file(input_path)
        return error_response(str(e), 500)

@bp.route('/extract-from-image', methods=['POST'])
def extract_from_image():
    if 'file' not in request.files:
        return error_response('No file provided')
    
    file = request.files['file']
    preprocess = request.form.get('preprocess', 'true').lower() == 'true'
    
    input_path, _ = save_upload(file)
    
    if not validate_image(input_path):
        cleanup_file(input_path)
        return error_response('Invalid image file')
    
    try:
        text = OCRService.extract_text_from_image(input_path, preprocess)
        cleanup_file(input_path)
        return jsonify({'text': text}), 200
    except Exception as e:
        cleanup_file(input_path)
        return error_response(str(e), 500)
