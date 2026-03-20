from PyPDF2 import PdfReader, PdfWriter
import fitz
import os

class PDFOrganizer:
    @staticmethod
    def merge_pdfs(input_paths, output_path):
        """Merge multiple PDF files into one"""
        try:
            writer = PdfWriter()
            
            for input_path in input_paths:
                reader = PdfReader(input_path)
                for page in reader.pages:
                    writer.add_page(page)
            
            with open(output_path, 'wb') as output_file:
                writer.write(output_file)
            
            return output_path
        except Exception as e:
            raise Exception(f"Error merging PDFs: {str(e)}")
    
    @staticmethod
    def split_pdf(input_path, output_dir):
        """Split PDF into individual pages"""
        try:
            reader = PdfReader(input_path)
            output_files = []
            
            os.makedirs(output_dir, exist_ok=True)
            
            for i, page in enumerate(reader.pages):
                writer = PdfWriter()
                writer.add_page(page)
                
                output_filename = f"page_{i+1}.pdf"
                output_path = os.path.join(output_dir, output_filename)
                
                with open(output_path, 'wb') as output_file:
                    writer.write(output_file)
                
                output_files.append({
                    'page': i + 1,
                    'filename': output_filename,
                    'path': output_path
                })
            
            return output_files
        except Exception as e:
            raise Exception(f"Error splitting PDF: {str(e)}")
    
    @staticmethod
    def extract_pages(input_path, output_path, page_numbers):
        """Extract specific pages from PDF"""
        try:
            reader = PdfReader(input_path)
            writer = PdfWriter()
            
            for page_num in page_numbers:
                if 0 <= page_num < len(reader.pages):
                    writer.add_page(reader.pages[page_num])
            
            with open(output_path, 'wb') as output_file:
                writer.write(output_file)
            
            return output_path
        except Exception as e:
            raise Exception(f"Error extracting pages: {str(e)}")
    
    @staticmethod
    def remove_pages(input_path, output_path, page_numbers_to_remove):
        """Remove specific pages from PDF"""
        try:
            reader = PdfReader(input_path)
            writer = PdfWriter()
            
            for i, page in enumerate(reader.pages):
                if i not in page_numbers_to_remove:
                    writer.add_page(page)
            
            with open(output_path, 'wb') as output_file:
                writer.write(output_file)
            
            return output_path
        except Exception as e:
            raise Exception(f"Error removing pages: {str(e)}")
    
    @staticmethod
    def reorder_pages(input_path, output_path, page_order):
        """Reorder pages in PDF according to specified order"""
        try:
            reader = PdfReader(input_path)
            writer = PdfWriter()
            
            for page_num in page_order:
                if 0 <= page_num < len(reader.pages):
                    writer.add_page(reader.pages[page_num])
            
            with open(output_path, 'wb') as output_file:
                writer.write(output_file)
            
            return output_path
        except Exception as e:
            raise Exception(f"Error reordering pages: {str(e)}")
