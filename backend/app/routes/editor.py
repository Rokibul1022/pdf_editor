from flask import Blueprint, request, send_file
from app.services.pdf_editor import PDFEditor
from app.utils.file_handler import save_upload, get_output_path, cleanup_file
from app.utils.validators import validate_pdf, error_response

bp = Blueprint('editor', __name__, url_prefix='/api/editor')

@bp.route('/add-text', methods=['POST'])
def add_text():
    if 'file' not in request.files:
        return error_response('No file provided')
    
    file = request.files['file']
    text = request.form.get('text', '')
    x = float(request.form.get('x', 100))
    y = float(request.form.get('y', 100))
    page_num = int(request.form.get('page', 0))
    font_size = int(request.form.get('fontSize', 12))
    
    input_path, _ = save_upload(file)
    
    if not validate_pdf(input_path):
        cleanup_file(input_path)
        return error_response('Invalid PDF file')
    
    output_path = get_output_path('edited.pdf')
    
    try:
        PDFEditor.add_text(input_path, output_path, text, x, y, page_num, font_size)
        cleanup_file(input_path)
        return send_file(output_path, as_attachment=True, download_name='edited.pdf')
    except Exception as e:
        cleanup_file(input_path)
        cleanup_file(output_path)
        return error_response(str(e), 500)

@bp.route('/add-image', methods=['POST'])
def add_image():
    if 'file' not in request.files or 'image' not in request.files:
        return error_response('Missing file or image')
    
    file = request.files['file']
    image = request.files['image']
    x = float(request.form.get('x', 100))
    y = float(request.form.get('y', 100))
    page_num = int(request.form.get('page', 0))
    width = int(request.form.get('width', 100))
    height = int(request.form.get('height', 100))
    
    input_path, _ = save_upload(file)
    image_path, _ = save_upload(image)
    output_path = get_output_path('edited.pdf')
    
    try:
        PDFEditor.add_image(input_path, output_path, image_path, x, y, page_num, width, height)
        cleanup_file(input_path)
        cleanup_file(image_path)
        return send_file(output_path, as_attachment=True, download_name='edited.pdf')
    except Exception as e:
        cleanup_file(input_path)
        cleanup_file(image_path)
        cleanup_file(output_path)
        return error_response(str(e), 500)

@bp.route('/add-watermark', methods=['POST'])
def add_watermark():
    if 'file' not in request.files:
        return error_response('No file provided')
    
    file = request.files['file']
    watermark_text = request.form.get('watermark', 'CONFIDENTIAL')
    
    input_path, _ = save_upload(file)
    output_path = get_output_path('watermarked.pdf')
    
    try:
        PDFEditor.add_watermark(input_path, output_path, watermark_text)
        cleanup_file(input_path)
        return send_file(output_path, as_attachment=True, download_name='watermarked.pdf')
    except Exception as e:
        cleanup_file(input_path)
        cleanup_file(output_path)
        return error_response(str(e), 500)

@bp.route('/rotate-page', methods=['POST'])
def rotate_page():
    if 'file' not in request.files:
        return error_response('No file provided')
    
    file = request.files['file']
    page_num = int(request.form.get('page', 0))
    rotation = int(request.form.get('rotation', 90))
    
    input_path, _ = save_upload(file)
    output_path = get_output_path('rotated.pdf')
    
    try:
        PDFEditor.rotate_page(input_path, output_path, page_num, rotation)
        cleanup_file(input_path)
        return send_file(output_path, as_attachment=True, download_name='rotated.pdf')
    except Exception as e:
        cleanup_file(input_path)
        cleanup_file(output_path)
        return error_response(str(e), 500)

@bp.route('/add-page-numbers', methods=['POST'])
def add_page_numbers():
    if 'file' not in request.files:
        return error_response('No file provided')
    
    file = request.files['file']
    input_path, _ = save_upload(file)
    output_path = get_output_path('numbered.pdf')
    
    try:
        PDFEditor.add_page_numbers(input_path, output_path)
        cleanup_file(input_path)
        return send_file(output_path, as_attachment=True, download_name='numbered.pdf')
    except Exception as e:
        cleanup_file(input_path)
        cleanup_file(output_path)
        return error_response(str(e), 500)

@bp.route('/remove-watermark', methods=['POST'])
def remove_watermark():
    if 'file' not in request.files:
        return error_response('No file provided')
    
    file = request.files['file']
    input_path, _ = save_upload(file)
    
    if not validate_pdf(input_path):
        cleanup_file(input_path)
        return error_response('Invalid PDF file')
    
    output_path = get_output_path('no_watermark.pdf')
    
    try:
        PDFEditor.remove_watermark(input_path, output_path)
        cleanup_file(input_path)
        return send_file(output_path, as_attachment=True, download_name='no_watermark.pdf')
    except Exception as e:
        cleanup_file(input_path)
        cleanup_file(output_path)
        return error_response(str(e), 500)
