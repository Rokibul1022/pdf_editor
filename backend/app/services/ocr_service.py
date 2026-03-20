import fitz
import cv2
import numpy as np
from PIL import Image
import pytesseract
import os

class OCRService:
    @staticmethod
    def preprocess_image(image_path, output_path=None):
        """Preprocess image for better OCR accuracy"""
        try:
            # Read image
            img = cv2.imread(image_path)
            
            # Convert to grayscale
            gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
            
            # Apply noise reduction
            denoised = cv2.medianBlur(gray, 5)
            
            # Apply thresholding
            _, thresh = cv2.threshold(denoised, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
            
            # Morphological operations to clean up
            kernel = np.ones((1, 1), np.uint8)
            cleaned = cv2.morphologyEx(thresh, cv2.MORPH_CLOSE, kernel)
            
            if output_path:
                cv2.imwrite(output_path, cleaned)
                return output_path
            else:
                return cleaned
        except Exception as e:
            # Fallback to simple PIL processing
            try:
                img = Image.open(image_path)
                gray_img = img.convert('L')
                if output_path:
                    gray_img.save(output_path)
                    return output_path
                return np.array(gray_img)
            except Exception as e2:
                raise Exception(f"Error preprocessing image: {str(e2)}")
    
    @staticmethod
    def extract_text_from_pdf(pdf_path, preprocess=True):
        """Extract text from PDF using OCR"""
        try:
            doc = fitz.open(pdf_path)
            results = []
            
            for page_num in range(len(doc)):
                page = doc[page_num]
                
                # First try to extract text directly
                direct_text = page.get_text()
                
                if direct_text.strip():
                    # If text is found, use it
                    results.append({
                        'page': page_num + 1,
                        'text': direct_text,
                        'method': 'direct'
                    })
                else:
                    # If no text, use OCR on rendered image
                    try:
                        # Render page to image
                        mat = fitz.Matrix(2, 2)  # 2x zoom for better OCR
                        pix = page.get_pixmap(matrix=mat)
                        img_data = pix.tobytes("png")
                        
                        # Save temporary image
                        temp_img_path = f"/tmp/temp_page_{page_num}.png"
                        with open(temp_img_path, "wb") as f:
                            f.write(img_data)
                        
                        # Preprocess if requested
                        if preprocess:
                            processed_path = f"/tmp/processed_page_{page_num}.png"
                            OCRService.preprocess_image(temp_img_path, processed_path)
                            ocr_text = pytesseract.image_to_string(Image.open(processed_path))
                            os.remove(processed_path)
                        else:
                            ocr_text = pytesseract.image_to_string(Image.open(temp_img_path))
                        
                        results.append({
                            'page': page_num + 1,
                            'text': ocr_text,
                            'method': 'ocr'
                        })
                        
                        # Clean up
                        os.remove(temp_img_path)
                        
                    except Exception as ocr_error:
                        results.append({
                            'page': page_num + 1,
                            'text': f'OCR failed: {str(ocr_error)}',
                            'method': 'error'
                        })
            
            doc.close()
            return results
            
        except Exception as e:
            raise Exception(f"Error extracting text from PDF: {str(e)}")
    
    @staticmethod
    def extract_text_from_image(image_path, preprocess=True):
        """Extract text from image using OCR"""
        try:
            if preprocess:
                # Preprocess image
                temp_processed = f"/tmp/processed_{os.path.basename(image_path)}"
                OCRService.preprocess_image(image_path, temp_processed)
                
                # Extract text
                text = pytesseract.image_to_string(Image.open(temp_processed))
                
                # Clean up
                os.remove(temp_processed)
            else:
                text = pytesseract.image_to_string(Image.open(image_path))
            
            return {
                'text': text,
                'confidence': 'high' if len(text.strip()) > 10 else 'low'
            }
            
        except Exception as e:
            raise Exception(f"Error extracting text from image: {str(e)}")
    
    @staticmethod
    def extract_pdf_text_regions(pdf_path, page_num=0, dpi=150):
        """Extract text regions from PDF - detects EVERY character including titles"""
        try:
            doc = fitz.open(pdf_path)
            page = doc[page_num]
            
            text_regions = []
            
            print(f"\n=== Extracting ALL text from page {page_num} ===")
            
            # Method 1: Get ALL text with positions using get_text("dict")
            text_dict = page.get_text("dict")
            
            print(f"Found {len(text_dict.get('blocks', []))} blocks on page")
            
            for block_idx, block in enumerate(text_dict.get("blocks", [])):
                if block.get("type") == 0:  # Text block
                    print(f"\nBlock {block_idx}: bbox={block.get('bbox')}")
                    
                    for line_idx, line in enumerate(block.get("lines", [])):
                        print(f"  Line {line_idx}: bbox={line.get('bbox')}")
                        
                        for span_idx, span in enumerate(line.get("spans", [])):
                            text = span.get("text", "")
                            bbox = span.get("bbox")
                            font = span.get("font", "Helvetica")
                            size = span.get("size", 12)
                            
                            print(f"    Span {span_idx}: text='{text}' font={font} size={size:.1f}")
                            
                            if not text:
                                continue
                            
                            # Calculate character width
                            span_width = bbox[2] - bbox[0]
                            char_width = span_width / len(text) if len(text) > 0 else size * 0.5
                            
                            # Extract EVERY character including spaces
                            for i, char in enumerate(text):
                                # Only skip actual whitespace characters, not regular spaces in text
                                if char in ['\n', '\r', '\t']:
                                    continue
                                    
                                char_x = bbox[0] + (i * char_width)
                                
                                text_regions.append({
                                    "text": char,
                                    "x": char_x,
                                    "y": bbox[1],
                                    "width": char_width,
                                    "height": bbox[3] - bbox[1],
                                    "font": font,
                                    "size": size,
                                    "color": span.get("color", 0)
                                })
            
            doc.close()
            
            # Remove duplicates and sort by position
            unique_regions = []
            seen = set()
            for region in text_regions:
                key = (region['text'], round(region['x'], 1), round(region['y'], 1))
                if key not in seen:
                    seen.add(key)
                    unique_regions.append(region)
            
            print(f"\n=== TOTAL: {len(unique_regions)} characters extracted ===")
            print(f"First 100 chars: {''.join([r['text'] for r in unique_regions[:100]])}")
            
            return unique_regions
            
        except Exception as e:
            print(f"Error in text extraction: {e}")
            import traceback
            traceback.print_exc()
            raise Exception(f"Error extracting PDF text regions: {str(e)}")
    
    @staticmethod
    def _extract_with_ocr(pdf_path, page_num=0, dpi=150):
        """Fallback OCR extraction for scanned PDFs"""
        try:
            import pytesseract
            from PIL import Image
            import io
            
            doc = fitz.open(pdf_path)
            page = doc[page_num]
            
            mat = fitz.Matrix(dpi/72, dpi/72)
            pix = page.get_pixmap(matrix=mat)
            img_data = pix.tobytes("png")
            img = Image.open(io.BytesIO(img_data))
            
            ocr_data = pytesseract.image_to_data(img, output_type=pytesseract.Output.DICT, config='--psm 3 --oem 3')
            
            text_regions = []
            for i in range(len(ocr_data['text'])):
                conf = int(ocr_data['conf'][i])
                text = ocr_data['text'][i]
                
                if conf > 20 and text.strip():
                    x = ocr_data['left'][i] * (72/dpi)
                    y = ocr_data['top'][i] * (72/dpi)
                    w = ocr_data['width'][i] * (72/dpi)
                    h = ocr_data['height'][i] * (72/dpi)
                    
                    char_width = w / len(text) if len(text) > 0 else w
                    
                    for char_idx, char in enumerate(text):
                        if char.strip():
                            char_x = x + (char_idx * char_width)
                            text_regions.append({
                                "text": char,
                                "x": char_x,
                                "y": y,
                                "width": char_width,
                                "height": h,
                                "font": "Helvetica",
                                "size": h,
                                "color": 0
                            })
            
            doc.close()
            print(f"OCR extracted {len(text_regions)} characters")
            return text_regions
            
        except Exception as e:
            print(f"OCR fallback failed: {e}")
            return []
    
    @staticmethod
    def get_text_with_coordinates(image_path, preprocess=True):
        """Extract text with bounding box coordinates"""
        try:
            if preprocess:
                temp_processed = f"/tmp/processed_{os.path.basename(image_path)}"
                OCRService.preprocess_image(image_path, temp_processed)
                image_to_process = temp_processed
            else:
                image_to_process = image_path
            
            # Get detailed OCR data
            data = pytesseract.image_to_data(Image.open(image_to_process), output_type=pytesseract.Output.DICT)
            
            results = []
            for i in range(len(data['text'])):
                if int(data['conf'][i]) > 30:  # Confidence threshold
                    results.append({
                        'text': data['text'][i],
                        'confidence': data['conf'][i],
                        'x': data['left'][i],
                        'y': data['top'][i],
                        'width': data['width'][i],
                        'height': data['height'][i]
                    })
            
            if preprocess:
                os.remove(temp_processed)
            
            return results
            
        except Exception as e:
            raise Exception(f"Error extracting text with coordinates: {str(e)}")
