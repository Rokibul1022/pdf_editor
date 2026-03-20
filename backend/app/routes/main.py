from flask import Blueprint, jsonify

bp = Blueprint('main', __name__)

@bp.route('/')
def home():
    return jsonify({
        'message': 'PDF Editor Pro API is running!',
        'status': 'success',
        'version': '1.0.0',
        'endpoints': [
            '/api/editor/add-text',
            '/api/editor/add-watermark', 
            '/api/editor/remove-watermark',
            '/api/editor/add-page-numbers',
            '/api/editor/rotate-page',
            '/api/organize/merge',
            '/api/organize/split',
            '/api/organize/extract-pages',
            '/api/organize/remove-pages',
            '/api/organize/reorder-pages',
            '/api/convert/image-to-pdf',
            '/api/convert/pdf-to-images',
            '/api/convert/docx-to-pdf',
            '/api/convert/pdf-to-text',
            '/api/convert/html-to-pdf',
            '/api/compress/compress',
            '/api/compress/repair',
            '/api/compress/optimize',
            '/api/ocr/extract-from-pdf',
            '/api/ocr/extract-from-image',
            '/api/canvas/add-element',
            '/api/canvas/render-page'
        ]
    })

@bp.route('/health')
def health():
    return jsonify({
        'status': 'healthy',
        'message': 'PDF Editor API is running',
        'timestamp': '2024-01-01T00:00:00Z'
    })