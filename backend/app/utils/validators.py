from flask import jsonify

def validate_pdf(filepath):
    return filepath.lower().endswith('.pdf')

def validate_image(filepath):
    return filepath.lower().endswith(('.jpg', '.jpeg', '.png'))

def error_response(message, status=400):
    return jsonify({'error': message}), status

def success_response(data, message='Success'):
    return jsonify({'message': message, 'data': data}), 200
