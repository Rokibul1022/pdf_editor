from flask import Blueprint, request, send_file, jsonify, Response
from app.services.pdf_editor import PDFEditor
from app.services.ocr_service import OCRService
from app.utils.file_handler import save_upload, get_output_path, cleanup_file
from app.utils.validators import validate_pdf, error_response

bp = Blueprint('canvas', __name__, url_prefix='/api/canvas')

@bp.route('/add-element', methods=['POST'])
def add_element():
    if 'file' not in request.files:
        return error_response('No file provided')
    
    file = request.files['file']
    element_type = request.form.get('type', 'text')
    x = float(request.form.get('x', 0))
    y = float(request.form.get('y', 0))
    
    input_path, _ = save_upload(file)
    
    if not validate_pdf(input_path):
        cleanup_file(input_path)
        return error_response('Invalid PDF file')
    
    output_path = get_output_path('edited.pdf')
    
    try:
        if element_type == 'text':
            text = request.form.get('text', 'Sample Text')
            font_size = int(request.form.get('fontSize', 16))
            color = (0, 0, 0)  # Default black
            PDFEditor.add_text(input_path, output_path, text, x, y, 0, font_size, color)
            
        elif element_type == 'rectangle':
            width = float(request.form.get('width', 100))
            height = float(request.form.get('height', 50))
            color = (0, 0, 1)  # Default blue
            PDFEditor.draw_shape(input_path, output_path, 'rectangle', x, y, width, height, 0, color)
            
        elif element_type == 'circle':
            width = float(request.form.get('width', 100))
            height = float(request.form.get('height', 100))
            color = (0, 0, 1)  # Default blue
            PDFEditor.draw_shape(input_path, output_path, 'circle', x, y, width, height, 0, color)
            
        elif element_type == 'image':
            if 'image' not in request.files:
                cleanup_file(input_path)
                return error_response('No image provided')
            
            image = request.files['image']
            image_path, _ = save_upload(image)
            width = float(request.form.get('width', 100))
            height = float(request.form.get('height', 100))
            
            PDFEditor.add_image(input_path, output_path, image_path, x, y, 0, width, height)
            cleanup_file(image_path)
        
        cleanup_file(input_path)
        return send_file(output_path, as_attachment=True, download_name='edited.pdf')
        
    except Exception as e:
        cleanup_file(input_path)
        cleanup_file(output_path)
        return error_response(str(e), 500)

@bp.route('/get-pdf-info', methods=['POST'])
def get_pdf_info():
    if 'file' not in request.files:
        return error_response('No file provided')
    
    file = request.files['file']
    input_path, _ = save_upload(file)
    
    try:
        info = PDFEditor.get_pdf_info(input_path)
        cleanup_file(input_path)
        return jsonify(info)
        
    except Exception as e:
        cleanup_file(input_path)
        return error_response(str(e), 500)

@bp.route('/render-page', methods=['POST'])
def render_page():
    if 'file' not in request.files:
        return error_response('No file provided')
    
    file = request.files['file']
    page_num = int(request.form.get('page', 0))
    dpi = int(request.form.get('dpi', 150))
    
    input_path, _ = save_upload(file)
    
    if not validate_pdf(input_path):
        cleanup_file(input_path)
        return error_response('Invalid PDF file')
    
    try:
        # Render PDF page as image
        img_data = PDFEditor.render_pdf_page(input_path, page_num, dpi)
        
        cleanup_file(input_path)
        
        if img_data:
            return Response(img_data, mimetype='image/png')
        else:
            return error_response('Failed to render page')
        
    except Exception as e:
        cleanup_file(input_path)
        return error_response(str(e), 500)


@bp.route('/extract-text-regions', methods=['POST'])
def extract_text_regions():
    """Extract all text regions from PDF with coordinates for editing"""
    if 'file' not in request.files:
        return error_response('No file provided')
    
    file = request.files['file']
    page_num = int(request.form.get('page', 0))
    dpi = int(request.form.get('dpi', 150))
    
    input_path, _ = save_upload(file)
    
    if not validate_pdf(input_path):
        cleanup_file(input_path)
        return error_response('Invalid PDF file')
    
    try:
        text_regions = OCRService.extract_pdf_text_regions(input_path, page_num, dpi)
        cleanup_file(input_path)
        return jsonify({
            'success': True,
            'text_regions': text_regions,
            'page': page_num
        })
        
    except Exception as e:
        cleanup_file(input_path)
        return error_response(str(e), 500)

@bp.route('/edit-text-region', methods=['POST'])
def edit_text_region():
    """Edit a specific text region in the PDF"""
    if 'file' not in request.files:
        return error_response('No file provided')
    
    file = request.files['file']
    page_num = int(request.form.get('page', 0))
    x = float(request.form.get('x', 0))
    y = float(request.form.get('y', 0))
    width = float(request.form.get('width', 100))
    height = float(request.form.get('height', 20))
    new_text = request.form.get('text', '')
    font_size = int(request.form.get('fontSize', 12))
    
    input_path, _ = save_upload(file)
    
    if not validate_pdf(input_path):
        cleanup_file(input_path)
        return error_response('Invalid PDF file')
    
    output_path = get_output_path('edited.pdf')
    
    try:
        PDFEditor.replace_text_region(input_path, output_path, page_num, x, y, width, height, new_text, font_size)
        
        cleanup_file(input_path)
        return send_file(output_path, as_attachment=True, download_name='edited.pdf')
        
    except Exception as e:
        cleanup_file(input_path)
        cleanup_file(output_path)
        return error_response(str(e), 500)
