import fitz
import img2pdf
from PIL import Image
import os
import io
from docx import Document
from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import letter
import pdfkit
from PyPDF2 import PdfReader

class ConversionService:
    @staticmethod
    def images_to_pdf(image_paths, output_path):
        """Convert multiple images to a single PDF"""
        try:
            with open(output_path, "wb") as f:
                f.write(img2pdf.convert(image_paths))
            return output_path
        except Exception as e:
            # Fallback using reportlab
            try:
                c = canvas.Canvas(output_path, pagesize=letter)
                for image_path in image_paths:
                    img = Image.open(image_path)
                    img_width, img_height = img.size
                    
                    # Scale to fit page
                    page_width, page_height = letter
                    scale = min(page_width/img_width, page_height/img_height)
                    
                    c.drawImage(image_path, 0, 0, 
                              width=img_width*scale, 
                              height=img_height*scale)
                    c.showPage()
                c.save()
                return output_path
            except Exception as e2:
                raise Exception(f"Error converting images to PDF: {str(e2)}")
    
    @staticmethod
    def pdf_to_images(input_path, output_dir, format='png', dpi=200):
        """Convert PDF pages to images"""
        try:
            doc = fitz.open(input_path)
            output_files = []
            
            os.makedirs(output_dir, exist_ok=True)
            
            for page_num in range(len(doc)):
                page = doc[page_num]
                
                # Render page to image
                mat = fitz.Matrix(dpi/72, dpi/72)
                pix = page.get_pixmap(matrix=mat)
                
                output_filename = f"page_{page_num + 1}.{format}"
                output_path = os.path.join(output_dir, output_filename)
                
                if format.lower() == 'png':
                    pix.save(output_path)
                else:
                    # Convert to PIL Image for other formats
                    img_data = pix.tobytes("ppm")
                    img = Image.open(io.BytesIO(img_data))
                    img.save(output_path, format.upper())
                
                output_files.append({
                    'page': page_num + 1,
                    'filename': output_filename,
                    'path': output_path
                })
            
            doc.close()
            return output_files
        except Exception as e:
            raise Exception(f"Error converting PDF to images: {str(e)}")
    
    @staticmethod
    def docx_to_pdf(input_path, output_path):
        """Convert DOCX to PDF"""
        try:
            # Simple text extraction and PDF creation
            doc = Document(input_path)
            
            c = canvas.Canvas(output_path, pagesize=letter)
            y_position = 750
            
            for paragraph in doc.paragraphs:
                if paragraph.text.strip():
                    # Simple text wrapping
                    text = paragraph.text
                    if len(text) > 80:
                        words = text.split()
                        lines = []
                        current_line = []
                        
                        for word in words:
                            if len(' '.join(current_line + [word])) <= 80:
                                current_line.append(word)
                            else:
                                if current_line:
                                    lines.append(' '.join(current_line))
                                current_line = [word]
                        
                        if current_line:
                            lines.append(' '.join(current_line))
                        
                        for line in lines:
                            c.drawString(50, y_position, line)
                            y_position -= 15
                            if y_position < 50:
                                c.showPage()
                                y_position = 750
                    else:
                        c.drawString(50, y_position, text)
                        y_position -= 15
                        if y_position < 50:
                            c.showPage()
                            y_position = 750
            
            c.save()
            return output_path
        except Exception as e:
            raise Exception(f"Error converting DOCX to PDF: {str(e)}")
    
    @staticmethod
    def pdf_to_text(input_path):
        """Extract text from PDF"""
        try:
            # Try with PyMuPDF first
            doc = fitz.open(input_path)
            text_content = []
            
            for page_num in range(len(doc)):
                page = doc[page_num]
                text = page.get_text()
                text_content.append({
                    'page': page_num + 1,
                    'text': text
                })
            
            doc.close()
            return {
                'pages': text_content,
                'full_text': '\n\n'.join([page['text'] for page in text_content])
            }
        except Exception:
            # Fallback to PyPDF2
            try:
                reader = PdfReader(input_path)
                text_content = []
                
                for page_num, page in enumerate(reader.pages):
                    text = page.extract_text()
                    text_content.append({
                        'page': page_num + 1,
                        'text': text
                    })
                
                return {
                    'pages': text_content,
                    'full_text': '\n\n'.join([page['text'] for page in text_content])
                }
            except Exception as e:
                raise Exception(f"Error extracting text from PDF: {str(e)}")
    
    @staticmethod
    def html_to_pdf(html_content, output_path, options=None):
        """Convert HTML to PDF"""
        try:
            # Default options
            default_options = {
                'page-size': 'A4',
                'margin-top': '0.75in',
                'margin-right': '0.75in',
                'margin-bottom': '0.75in',
                'margin-left': '0.75in',
                'encoding': "UTF-8",
                'no-outline': None
            }
            
            if options:
                default_options.update(options)
            
            pdfkit.from_string(html_content, output_path, options=default_options)
            return output_path
        except Exception as e:
            # Fallback using reportlab
            try:
                from html.parser import HTMLParser
                
                class SimpleHTMLParser(HTMLParser):
                    def __init__(self):
                        super().__init__()
                        self.text_content = []
                    
                    def handle_data(self, data):
                        if data.strip():
                            self.text_content.append(data.strip())
                
                parser = SimpleHTMLParser()
                parser.feed(html_content)
                
                c = canvas.Canvas(output_path, pagesize=letter)
                y_position = 750
                
                for text in parser.text_content:
                    c.drawString(50, y_position, text[:80])  # Simple truncation
                    y_position -= 15
                    if y_position < 50:
                        c.showPage()
                        y_position = 750
                
                c.save()
                return output_path
            except Exception as e2:
                raise Exception(f"Error converting HTML to PDF: {str(e2)}")