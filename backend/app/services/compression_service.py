import fitz
import os
from PyPDF2 import PdfReader, PdfWriter

class CompressionService:
    @staticmethod
    def compress_pdf(input_path, output_path, quality='medium'):
        """Compress PDF file using PyMuPDF"""
        try:
            # Quality settings
            quality_settings = {
                'low': {'dpi': 72, 'quality': 50},
                'medium': {'dpi': 150, 'quality': 75},
                'high': {'dpi': 300, 'quality': 90}
            }
            
            settings = quality_settings.get(quality, quality_settings['medium'])
            
            # Open the PDF
            doc = fitz.open(input_path)
            
            # Create new PDF with compression
            compressed_doc = fitz.open()
            
            for page_num in range(len(doc)):
                page = doc[page_num]
                
                # Get page as image with specified DPI
                mat = fitz.Matrix(settings['dpi']/72, settings['dpi']/72)
                pix = page.get_pixmap(matrix=mat)
                
                # Convert to PDF page
                img_pdf = fitz.open("pdf", pix.tobytes("pdf"))
                compressed_doc.insert_pdf(img_pdf)
                img_pdf.close()
            
            # Save compressed PDF
            compressed_doc.save(output_path, garbage=4, deflate=True)
            compressed_doc.close()
            doc.close()
            
            return output_path
            
        except Exception as e:
            # Fallback: simple copy with PyPDF2 optimization
            try:
                reader = PdfReader(input_path)
                writer = PdfWriter()
                
                for page in reader.pages:
                    page.compress_content_streams()
                    writer.add_page(page)
                
                with open(output_path, 'wb') as output_file:
                    writer.write(output_file)
                
                return output_path
            except Exception as e2:
                raise Exception(f"Error compressing PDF: {str(e2)}")
    
    @staticmethod
    def repair_pdf(input_path, output_path):
        """Repair corrupted PDF file"""
        try:
            # Try with PyMuPDF first
            doc = fitz.open(input_path)
            
            # Create new document
            repaired_doc = fitz.open()
            
            for page_num in range(len(doc)):
                try:
                    page = doc[page_num]
                    
                    # Extract page content and recreate
                    text_dict = page.get_text("dict")
                    
                    # Create new page
                    new_page = repaired_doc.new_page(width=page.rect.width, height=page.rect.height)
                    
                    # Add text blocks
                    for block in text_dict.get("blocks", []):
                        if "lines" in block:
                            for line in block["lines"]:
                                for span in line.get("spans", []):
                                    text = span.get("text", "")
                                    if text.strip():
                                        bbox = span.get("bbox", [0, 0, 100, 20])
                                        font_size = span.get("size", 12)
                                        new_page.insert_text(
                                            (bbox[0], bbox[1]), 
                                            text, 
                                            fontsize=font_size
                                        )
                    
                    # Add images if any
                    image_list = page.get_images()
                    for img_index, img in enumerate(image_list):
                        try:
                            xref = img[0]
                            pix = fitz.Pixmap(doc, xref)
                            if pix.n < 5:  # GRAY or RGB
                                img_data = pix.tobytes("png")
                                new_page.insert_image(page.rect, stream=img_data)
                            pix = None
                        except:
                            continue
                            
                except Exception as page_error:
                    # If page fails, create empty page
                    repaired_doc.new_page()
                    continue
            
            # Save repaired PDF
            repaired_doc.save(output_path)
            repaired_doc.close()
            doc.close()
            
            return output_path
            
        except Exception as e:
            # Fallback with PyPDF2
            try:
                reader = PdfReader(input_path, strict=False)
                writer = PdfWriter()
                
                for page_num in range(len(reader.pages)):
                    try:
                        page = reader.pages[page_num]
                        writer.add_page(page)
                    except Exception:
                        # Skip corrupted pages
                        continue
                
                with open(output_path, 'wb') as output_file:
                    writer.write(output_file)
                
                return output_path
            except Exception as e2:
                raise Exception(f"Error repairing PDF: {str(e2)}")
    
    @staticmethod
    def optimize_pdf(input_path, output_path):
        """Optimize PDF for web viewing"""
        try:
            doc = fitz.open(input_path)
            
            # Optimize settings
            doc.save(output_path, 
                    garbage=4,      # Remove unused objects
                    deflate=True,   # Compress streams
                    clean=True,     # Clean up
                    linear=True)    # Linearize for web
            
            doc.close()
            return output_path
            
        except Exception as e:
            raise Exception(f"Error optimizing PDF: {str(e)}")
    
    @staticmethod
    def get_compression_info(input_path):
        """Get information about PDF compression potential"""
        try:
            doc = fitz.open(input_path)
            
            info = {
                'page_count': len(doc),
                'file_size': os.path.getsize(input_path),
                'has_images': False,
                'image_count': 0,
                'text_pages': 0,
                'estimated_compression': 'medium'
            }
            
            total_images = 0
            text_pages = 0
            
            for page_num in range(len(doc)):
                page = doc[page_num]
                
                # Check for images
                images = page.get_images()
                total_images += len(images)
                
                # Check for text
                text = page.get_text().strip()
                if text:
                    text_pages += 1
            
            info['has_images'] = total_images > 0
            info['image_count'] = total_images
            info['text_pages'] = text_pages
            
            # Estimate compression potential
            if total_images > 10:
                info['estimated_compression'] = 'high'
            elif total_images > 0:
                info['estimated_compression'] = 'medium'
            else:
                info['estimated_compression'] = 'low'
            
            doc.close()
            return info
            
        except Exception as e:
            raise Exception(f"Error analyzing PDF: {str(e)}")
