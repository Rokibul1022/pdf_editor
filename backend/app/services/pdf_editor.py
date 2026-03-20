import fitz
import shutil
from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import letter
from PyPDF2 import PdfReader, PdfWriter
from reportlab.pdfgen.canvas import Canvas
from reportlab.lib.utils import ImageReader
from io import BytesIO
import os

class PDFEditor:
    @staticmethod
    def add_text(input_path, output_path, text, x, y, page_num=0, font_size=12, color=(0, 0, 0)):
        try:
            # Read the original PDF
            reader = PdfReader(input_path)
            writer = PdfWriter()
            
            # Create overlay with text
            packet = BytesIO()
            can = Canvas(packet, pagesize=letter)
            can.setFont("Helvetica", font_size)
            can.setFillColorRGB(color[0], color[1], color[2])
            # Convert coordinates (PDF coordinates start from bottom-left)
            can.drawString(x, 792 - y, text)  # 792 is letter height
            can.save()
            
            # Move to the beginning of the StringIO buffer
            packet.seek(0)
            overlay = PdfReader(packet)
            
            # Merge pages
            for i, page in enumerate(reader.pages):
                if i == page_num:
                    page.merge_page(overlay.pages[0])
                writer.add_page(page)
            
            # Write output
            with open(output_path, 'wb') as output_file:
                writer.write(output_file)
            
            return output_path
        except Exception as e:
            print(f"Error in add_text: {e}")
            # Fallback: create new PDF with text
            can = Canvas(output_path, pagesize=letter)
            can.setFont("Helvetica", font_size)
            can.drawString(x, 792 - y, text)
            can.save()
            return output_path
    
    @staticmethod
    def add_watermark(input_path, output_path, watermark_text, opacity=0.3):
        try:
            reader = PdfReader(input_path)
            writer = PdfWriter()
            
            # Create watermark
            packet = BytesIO()
            can = Canvas(packet, pagesize=letter)
            can.setFont("Helvetica", 40)
            can.setFillGray(0.5)
            can.drawCentredText(306, 396, watermark_text)  # Center of letter page
            can.save()
            
            packet.seek(0)
            watermark = PdfReader(packet)
            
            # Apply watermark to all pages
            for page in reader.pages:
                page.merge_page(watermark.pages[0])
                writer.add_page(page)
            
            with open(output_path, 'wb') as output_file:
                writer.write(output_file)
            
            return output_path
        except Exception as e:
            print(f"Error in add_watermark: {e}")
            # Fallback
            can = Canvas(output_path, pagesize=letter)
            can.setFont("Helvetica", 40)
            can.setFillGray(0.5)
            can.drawCentredText(306, 396, watermark_text)
            can.save()
            return output_path
    
    @staticmethod
    def add_page_numbers(input_path, output_path):
        try:
            reader = PdfReader(input_path)
            writer = PdfWriter()
            
            for i, page in enumerate(reader.pages):
                # Create page number overlay
                packet = BytesIO()
                can = Canvas(packet, pagesize=letter)
                can.setFont("Helvetica", 10)
                can.drawString(500, 30, str(i + 1))
                can.save()
                
                packet.seek(0)
                overlay = PdfReader(packet)
                
                page.merge_page(overlay.pages[0])
                writer.add_page(page)
            
            with open(output_path, 'wb') as output_file:
                writer.write(output_file)
            
            return output_path
        except Exception as e:
            print(f"Error in add_page_numbers: {e}")
            # Fallback
            can = Canvas(output_path, pagesize=letter)
            can.setFont("Helvetica", 10)
            can.drawString(500, 30, "1")
            can.save()
            return output_path
    
    @staticmethod
    def add_image(input_path, output_path, image_path, x, y, page_num=0, width=100, height=100):
        try:
            reader = PdfReader(input_path)
            writer = PdfWriter()
            
            # Create image overlay
            packet = BytesIO()
            can = Canvas(packet, pagesize=letter)
            can.drawImage(image_path, x, 792 - y - height, width, height)
            can.save()
            
            packet.seek(0)
            overlay = PdfReader(packet)
            
            for i, page in enumerate(reader.pages):
                if i == page_num:
                    page.merge_page(overlay.pages[0])
                writer.add_page(page)
            
            with open(output_path, 'wb') as output_file:
                writer.write(output_file)
            
            return output_path
        except Exception as e:
            print(f"Error in add_image: {e}")
            # Fallback
            can = Canvas(output_path, pagesize=letter)
            try:
                can.drawImage(image_path, x, 792 - y - height, width, height)
            except:
                can.drawString(x, 792 - y, "Image could not be loaded")
            can.save()
            return output_path
    
    @staticmethod
    def rotate_page(input_path, output_path, page_num, rotation):
        try:
            reader = PdfReader(input_path)
            writer = PdfWriter()
            
            for i, page in enumerate(reader.pages):
                if i == page_num:
                    page.rotate(rotation)
                writer.add_page(page)
            
            with open(output_path, 'wb') as output_file:
                writer.write(output_file)
            
            return output_path
        except Exception as e:
            print(f"Error in rotate_page: {e}")
            shutil.copy2(input_path, output_path)
            return output_path
    
    @staticmethod
    def draw_shape(input_path, output_path, shape_type, x, y, width, height, page_num=0, color=(0, 0, 1)):
        try:
            reader = PdfReader(input_path)
            writer = PdfWriter()
            
            # Create shape overlay
            packet = BytesIO()
            can = Canvas(packet, pagesize=letter)
            can.setStrokeColorRGB(*color)
            can.setLineWidth(2)
            
            if shape_type == 'rectangle':
                can.rect(x, 792 - y - height, width, height, fill=0)
            elif shape_type == 'circle':
                can.circle(x + width/2, 792 - y - height/2, min(width, height)/2, fill=0)
            
            can.save()
            
            packet.seek(0)
            overlay = PdfReader(packet)
            
            for i, page in enumerate(reader.pages):
                if i == page_num:
                    page.merge_page(overlay.pages[0])
                writer.add_page(page)
            
            with open(output_path, 'wb') as output_file:
                writer.write(output_file)
            
            return output_path
        except Exception as e:
            print(f"Error in draw_shape: {e}")
            # Fallback
            can = Canvas(output_path, pagesize=letter)
            can.setStrokeColorRGB(*color)
            if shape_type == 'rectangle':
                can.rect(x, 792 - y - height, width, height)
            elif shape_type == 'circle':
                can.circle(x + width/2, 792 - y - height/2, min(width, height)/2)
            can.save()
            return output_path
    
    @staticmethod
    def remove_watermark(input_path, output_path):
        """Remove watermarks and annotations from PDF"""
        try:
            doc = fitz.open(input_path)
            
            for page_num in range(len(doc)):
                page = doc[page_num]
                
                # Remove annotations (including watermarks)
                annot = page.first_annot
                while annot:
                    next_annot = annot.next
                    page.delete_annot(annot)
                    annot = next_annot
                
                # Try to remove watermark text by cleaning content
                # This removes overlays and stamps
                page.clean_contents()
            
            doc.save(output_path, garbage=4, deflate=True, clean=True)
            doc.close()
            return output_path
        except Exception as e:
            print(f"Error removing watermark: {e}")
            # Fallback: copy original
            shutil.copy2(input_path, output_path)
            return output_path
    
    @staticmethod
    def get_pdf_info(input_path):
        """Get PDF information including page count and dimensions"""
        try:
            doc = fitz.open(input_path)
            pages_info = []
            
            for page_num in range(len(doc)):
                page = doc[page_num]
                rect = page.rect
                pages_info.append({
                    'page': page_num,
                    'width': rect.width,
                    'height': rect.height
                })
            
            doc.close()
            return {
                'page_count': len(pages_info),
                'pages': pages_info
            }
        except Exception as e:
            print(f"Error getting PDF info: {e}")
            return {'page_count': 1, 'pages': [{'page': 0, 'width': 612, 'height': 792}]}
    
    @staticmethod
    def render_pdf_page(input_path, page_num=0, dpi=150):
        """Render PDF page as image for canvas display"""
        try:
            doc = fitz.open(input_path)
            page = doc[page_num]
            
            # Render page to image
            mat = fitz.Matrix(dpi/72, dpi/72)
            pix = page.get_pixmap(matrix=mat)
            img_data = pix.tobytes("png")
            
            doc.close()
            return img_data
        except Exception as e:
            print(f"Error rendering PDF page: {e}")
            return None

    
    @staticmethod
    def replace_text_region(input_path, output_path, page_num, x, y, width, height, new_text, font_size=12):
        """Replace text in a specific region by whiting it out and adding new text"""
        try:
            print(f"Replacing text at ({x}, {y}) with '{new_text}'")
            
            with open(input_path, 'rb') as f:
                pdf_bytes = f.read()
            
            doc = fitz.open(stream=pdf_bytes, filetype="pdf")
            page = doc[page_num]
            
            # White out with extra padding
            padding = 3
            white_rect = fitz.Rect(x - padding, y - padding, x + width + padding, y + height + padding)
            page.draw_rect(white_rect, color=(1, 1, 1), fill=(1, 1, 1))
            
            # Add new text with much wider box to handle longer text
            text_rect = fitz.Rect(x, y, x + max(width * 5, 500), y + height + 10)
            rc = page.insert_textbox(text_rect, new_text, fontsize=font_size, color=(0, 0, 0), align=0)
            
            if rc < 0:
                print(f"Warning: Text insertion returned {rc}")
            
            doc.save(output_path, garbage=4, deflate=True)
            doc.close()
            print(f"Successfully saved to {output_path}")
            return output_path
        except Exception as e:
            print(f"Error replacing text region: {e}")
            import shutil
            shutil.copy2(input_path, output_path)
            return output_path
