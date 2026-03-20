from flask import Flask
from flask_cors import CORS
from celery import Celery
import os

celery = Celery(__name__)

def create_app(config_class='config.Config'):
    app = Flask(__name__)
    app.config.from_object(config_class)
    
    CORS(app)
    
    celery.config_from_object(app.config['CELERY_CONFIG'])
    celery.set_default()
    
    os.makedirs(app.config['UPLOAD_FOLDER'], exist_ok=True)
    os.makedirs(os.path.join(app.config['UPLOAD_FOLDER'], 'temp'), exist_ok=True)
    os.makedirs(os.path.join(app.config['UPLOAD_FOLDER'], 'output'), exist_ok=True)
    
    from app.routes import editor, organization, ocr, conversion, compression, main, canvas
    
    app.register_blueprint(main.bp)
    app.register_blueprint(editor.bp)
    app.register_blueprint(organization.bp)
    app.register_blueprint(ocr.bp)
    app.register_blueprint(conversion.bp)
    app.register_blueprint(compression.bp)
    app.register_blueprint(canvas.bp)
    
    return app
