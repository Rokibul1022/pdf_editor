from flask import Blueprint, request, send_file, jsonify
from app.services.compression_service import CompressionService
from app.utils.file_handler import save_upload, get_output_path, cleanup_file
from app.utils.validators import validate_pdf, error_response

bp = Blueprint('compression', __name__, url_prefix='/api/compress')

@bp.route('/compress', methods=['POST'])
def compress_pdf():
    if 'file' not in request.files:
        return error_response('No file provided')
    
    file = request.files['file']
    quality = request.form.get('quality', 'medium')
    
    if quality not in ['low', 'medium', 'high']:
        return error_response('Invalid quality setting. Use: low, medium, or high')
    
    input_path, _ = save_upload(file)
    
    if not validate_pdf(input_path):
        cleanup_file(input_path)
        return error_response('Invalid PDF file')
    
    try:
        output_path = get_output_path('compressed.pdf')
        
        # Compress PDF
        CompressionService.compress_pdf(input_path, output_path, quality)
        
        cleanup_file(input_path)
        return send_file(output_path, as_attachment=True, download_name='compressed.pdf')
        
    except Exception as e:
        cleanup_file(input_path)
        return error_response(str(e), 500)

@bp.route('/repair', methods=['POST'])
def repair_pdf():
    if 'file' not in request.files:
        return error_response('No file provided')
    
    file = request.files['file']
    input_path, _ = save_upload(file)
    
    try:
        output_path = get_output_path('repaired.pdf')
        
        # Repair PDF
        CompressionService.repair_pdf(input_path, output_path)
        
        cleanup_file(input_path)
        return send_file(output_path, as_attachment=True, download_name='repaired.pdf')
        
    except Exception as e:
        cleanup_file(input_path)
        return error_response(str(e), 500)

@bp.route('/optimize', methods=['POST'])
def optimize_pdf():
    if 'file' not in request.files:
        return error_response('No file provided')
    
    file = request.files['file']
    input_path, _ = save_upload(file)
    
    if not validate_pdf(input_path):
        cleanup_file(input_path)
        return error_response('Invalid PDF file')
    
    try:
        output_path = get_output_path('optimized.pdf')
        
        # Optimize PDF
        CompressionService.optimize_pdf(input_path, output_path)
        
        cleanup_file(input_path)
        return send_file(output_path, as_attachment=True, download_name='optimized.pdf')
        
    except Exception as e:
        cleanup_file(input_path)
        return error_response(str(e), 500)

@bp.route('/analyze', methods=['POST'])
def analyze_pdf():
    if 'file' not in request.files:
        return error_response('No file provided')
    
    file = request.files['file']
    input_path, _ = save_upload(file)
    
    if not validate_pdf(input_path):
        cleanup_file(input_path)
        return error_response('Invalid PDF file')
    
    try:
        # Analyze PDF compression potential
        info = CompressionService.get_compression_info(input_path)
        
        cleanup_file(input_path)
        return jsonify({
            'success': True,
            'analysis': info
        })
        
    except Exception as e:
        cleanup_file(input_path)
        return error_response(str(e), 500)