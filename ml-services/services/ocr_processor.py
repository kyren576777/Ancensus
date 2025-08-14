"""
OCR Processor Service
Advanced OCR for extracting text from historical documents and images
"""

import cv2
import numpy as np
import pytesseract
from PIL import Image, ImageEnhance, ImageFilter
import easyocr
import logging
from typing import Dict, List, Any, Tuple, Optional
import re
import json

logger = logging.getLogger(__name__)

class OCRProcessor:
    """
    Advanced OCR processing for historical documents and genealogical images
    """
    
    def __init__(self):
        self.tesseract_reader = None
        self.easyocr_reader = None
        self.is_initialized = False
        
        # Indian language support
        self.supported_languages = {
            'eng': 'English',
            'hin': 'Hindi',
            'ben': 'Bengali',
            'tam': 'Tamil',
            'tel': 'Telugu',
            'guj': 'Gujarati',
            'mar': 'Marathi',
            'kan': 'Kannada',
            'mal': 'Malayalam',
            'ori': 'Odia',
            'pan': 'Punjabi',
            'asm': 'Assamese'
        }
        
        # Document type specific processing parameters
        self.document_configs = {
            'historical': {
                'preprocessing': ['denoise', 'enhance_contrast', 'deskew'],
                'ocr_config': '--psm 6 -c tessedit_char_whitelist=ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789.,;:!?-()[]{}"\' ',
                'confidence_threshold': 0.3
            },
            'census': {
                'preprocessing': ['denoise', 'enhance_contrast', 'binarize'],
                'ocr_config': '--psm 6',
                'confidence_threshold': 0.5
            },
            'certificate': {
                'preprocessing': ['denoise', 'enhance_contrast', 'deskew', 'remove_noise'],
                'ocr_config': '--psm 6',
                'confidence_threshold': 0.6
            },
            'handwritten': {
                'preprocessing': ['denoise', 'enhance_contrast', 'smooth'],
                'ocr_config': '--psm 8',
                'confidence_threshold': 0.4
            }
        }

    def initialize(self):
        """Initialize OCR engines"""
        try:
            logger.info("Initializing OCR Processor...")
            
            # Initialize Tesseract
            self._initialize_tesseract()
            
            # Initialize EasyOCR
            self._initialize_easyocr()
            
            self.is_initialized = True
            logger.info("OCR Processor initialized successfully")
            
        except Exception as e:
            logger.error(f"Failed to initialize OCR Processor: {str(e)}")
            raise

    def _initialize_tesseract(self):
        """Initialize Tesseract OCR"""
        try:
            # Test Tesseract installation
            pytesseract.get_tesseract_version()
            self.tesseract_reader = pytesseract
            logger.info("Tesseract OCR initialized")
        except Exception as e:
            logger.warning(f"Tesseract initialization failed: {str(e)}")
            self.tesseract_reader = None

    def _initialize_easyocr(self):
        """Initialize EasyOCR"""
        try:
            # Initialize with Indian languages
            self.easyocr_reader = easyocr.Reader(['en', 'hi', 'bn', 'ta', 'te', 'gu', 'mr'])
            logger.info("EasyOCR initialized")
        except Exception as e:
            logger.warning(f"EasyOCR initialization failed: {str(e)}")
            self.easyocr_reader = None

    def extract_text(self, image_file, language: str = 'eng+hin', 
                    document_type: str = 'historical') -> Dict[str, Any]:
        """
        Extract text from image using OCR
        """
        if not self.is_initialized:
            raise RuntimeError("OCR Processor not initialized")
        
        try:
            # Load and preprocess image
            image = self._load_image(image_file)
            preprocessed_image = self._preprocess_image(image, document_type)
            
            # Extract text using multiple OCR engines
            ocr_results = []
            
            # Tesseract OCR
            if self.tesseract_reader:
                tesseract_result = self._extract_with_tesseract(
                    preprocessed_image, language, document_type
                )
                ocr_results.append(tesseract_result)
            
            # EasyOCR
            if self.easyocr_reader:
                easyocr_result = self._extract_with_easyocr(
                    preprocessed_image, language
                )
                ocr_results.append(easyocr_result)
            
            # Combine results
            combined_result = self._combine_ocr_results(ocr_results)
            
            # Post-process text
            processed_text = self._post_process_text(combined_result['text'], document_type)
            
            # Extract entities and structured data
            entities = self._extract_entities_from_text(processed_text)
            structured_data = self._extract_structured_data(processed_text, document_type)
            
            return {
                'text': processed_text,
                'confidence': combined_result['confidence'],
                'language': language,
                'document_type': document_type,
                'entities': entities,
                'structured_data': structured_data,
                'ocr_engines_used': [r['engine'] for r in ocr_results],
                'preprocessing_applied': self.document_configs[document_type]['preprocessing'],
                'image_quality_score': self._assess_image_quality(image)
            }
            
        except Exception as e:
            logger.error(f"Error in OCR text extraction: {str(e)}")
            raise

    def _load_image(self, image_file) -> np.ndarray:
        """Load image from file"""
        try:
            # Handle different input types
            if hasattr(image_file, 'read'):
                # File-like object
                image_data = image_file.read()
                nparr = np.frombuffer(image_data, np.uint8)
                image = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
            else:
                # File path
                image = cv2.imread(str(image_file))
            
            if image is None:
                raise ValueError("Could not load image")
            
            return image
            
        except Exception as e:
            logger.error(f"Error loading image: {str(e)}")
            raise

    def _preprocess_image(self, image: np.ndarray, document_type: str) -> np.ndarray:
        """Preprocess image for better OCR results"""
        try:
            processed_image = image.copy()
            config = self.document_configs.get(document_type, self.document_configs['historical'])
            
            for preprocessing_step in config['preprocessing']:
                if preprocessing_step == 'denoise':
                    processed_image = self._denoise_image(processed_image)
                elif preprocessing_step == 'enhance_contrast':
                    processed_image = self._enhance_contrast(processed_image)
                elif preprocessing_step == 'deskew':
                    processed_image = self._deskew_image(processed_image)
                elif preprocessing_step == 'binarize':
                    processed_image = self._binarize_image(processed_image)
                elif preprocessing_step == 'remove_noise':
                    processed_image = self._remove_noise(processed_image)
                elif preprocessing_step == 'smooth':
                    processed_image = self._smooth_image(processed_image)
            
            return processed_image
            
        except Exception as e:
            logger.error(f"Error in image preprocessing: {str(e)}")
            return image

    def _denoise_image(self, image: np.ndarray) -> np.ndarray:
        """Remove noise from image"""
        return cv2.fastNlMeansDenoisingColored(image, None, 10, 10, 7, 21)

    def _enhance_contrast(self, image: np.ndarray) -> np.ndarray:
        """Enhance image contrast"""
        # Convert to LAB color space
        lab = cv2.cvtColor(image, cv2.COLOR_BGR2LAB)
        l, a, b = cv2.split(lab)
        
        # Apply CLAHE to L channel
        clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8))
        l = clahe.apply(l)
        
        # Merge channels and convert back to BGR
        enhanced = cv2.merge([l, a, b])
        return cv2.cvtColor(enhanced, cv2.COLOR_LAB2BGR)

    def _deskew_image(self, image: np.ndarray) -> np.ndarray:
        """Correct skew in image"""
        try:
            # Convert to grayscale
            gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
            
            # Find edges
            edges = cv2.Canny(gray, 50, 150, apertureSize=3)
            
            # Find lines using Hough transform
            lines = cv2.HoughLines(edges, 1, np.pi/180, threshold=100)
            
            if lines is not None:
                # Calculate average angle
                angles = []
                for rho, theta in lines[:10]:  # Use first 10 lines
                    angle = theta * 180 / np.pi
                    if angle > 90:
                        angle = angle - 180
                    angles.append(angle)
                
                if angles:
                    avg_angle = np.mean(angles)
                    
                    # Rotate image
                    (h, w) = image.shape[:2]
                    center = (w // 2, h // 2)
                    rotation_matrix = cv2.getRotationMatrix2D(center, avg_angle, 1.0)
                    return cv2.warpAffine(image, rotation_matrix, (w, h), 
                                        flags=cv2.INTER_CUBIC, 
                                        borderMode=cv2.BORDER_REPLICATE)
            
            return image
            
        except Exception as e:
            logger.warning(f"Deskewing failed: {str(e)}")
            return image

    def _binarize_image(self, image: np.ndarray) -> np.ndarray:
        """Convert image to binary (black and white)"""
        gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
        _, binary = cv2.threshold(gray, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
        return cv2.cvtColor(binary, cv2.COLOR_GRAY2BGR)

    def _remove_noise(self, image: np.ndarray) -> np.ndarray:
        """Remove small noise artifacts"""
        # Morphological operations to remove noise
        kernel = np.ones((2, 2), np.uint8)
        cleaned = cv2.morphologyEx(image, cv2.MORPH_CLOSE, kernel)
        cleaned = cv2.morphologyEx(cleaned, cv2.MORPH_OPEN, kernel)
        return cleaned

    def _smooth_image(self, image: np.ndarray) -> np.ndarray:
        """Smooth image for handwritten text"""
        return cv2.GaussianBlur(image, (3, 3), 0)

    def _extract_with_tesseract(self, image: np.ndarray, language: str, 
                               document_type: str) -> Dict[str, Any]:
        """Extract text using Tesseract OCR"""
        try:
            config = self.document_configs[document_type]['ocr_config']
            
            # Extract text with confidence scores
            data = pytesseract.image_to_data(image, lang=language, config=config, 
                                           output_type=pytesseract.Output.DICT)
            
            # Filter out low confidence words
            threshold = self.document_configs[document_type]['confidence_threshold']
            words = []
            confidences = []
            
            for i in range(len(data['text'])):
                if int(data['conf'][i]) > threshold * 100:
                    word = data['text'][i].strip()
                    if word:
                        words.append(word)
                        confidences.append(int(data['conf'][i]) / 100.0)
            
            text = ' '.join(words)
            avg_confidence = np.mean(confidences) if confidences else 0.0
            
            return {
                'engine': 'tesseract',
                'text': text,
                'confidence': avg_confidence,
                'word_count': len(words)
            }
            
        except Exception as e:
            logger.error(f"Tesseract OCR failed: {str(e)}")
            return {
                'engine': 'tesseract',
                'text': '',
                'confidence': 0.0,
                'word_count': 0
            }

    def _extract_with_easyocr(self, image: np.ndarray, language: str) -> Dict[str, Any]:
        """Extract text using EasyOCR"""
        try:
            # Convert language codes for EasyOCR
            easyocr_langs = self._convert_language_codes(language)
            
            # Extract text
            results = self.easyocr_reader.readtext(image, detail=1)
            
            # Process results
            words = []
            confidences = []
            
            for (bbox, text, confidence) in results:
                if confidence > 0.3:  # Filter low confidence
                    words.append(text)
                    confidences.append(confidence)
            
            full_text = ' '.join(words)
            avg_confidence = np.mean(confidences) if confidences else 0.0
            
            return {
                'engine': 'easyocr',
                'text': full_text,
                'confidence': avg_confidence,
                'word_count': len(words)
            }
            
        except Exception as e:
            logger.error(f"EasyOCR failed: {str(e)}")
            return {
                'engine': 'easyocr',
                'text': '',
                'confidence': 0.0,
                'word_count': 0
            }

    def _convert_language_codes(self, language: str) -> List[str]:
        """Convert Tesseract language codes to EasyOCR format"""
        mapping = {
            'eng': 'en',
            'hin': 'hi',
            'ben': 'bn',
            'tam': 'ta',
            'tel': 'te',
            'guj': 'gu',
            'mar': 'mr'
        }
        
        langs = language.split('+')
        return [mapping.get(lang, 'en') for lang in langs]

    def _combine_ocr_results(self, ocr_results: List[Dict[str, Any]]) -> Dict[str, Any]:
        """Combine results from multiple OCR engines"""
        if not ocr_results:
            return {'text': '', 'confidence': 0.0}
        
        # Weight results by confidence
        weighted_texts = []
        total_weight = 0
        
        for result in ocr_results:
            if result['confidence'] > 0:
                weight = result['confidence']
                weighted_texts.append((result['text'], weight))
                total_weight += weight
        
        if not weighted_texts:
            # Fallback to first result
            return {
                'text': ocr_results[0]['text'],
                'confidence': ocr_results[0]['confidence']
            }
        
        # For now, use the highest confidence result
        # In a more sophisticated implementation, we could merge texts
        best_result = max(weighted_texts, key=lambda x: x[1])
        
        return {
            'text': best_result[0],
            'confidence': best_result[1]
        }

    def _post_process_text(self, text: str, document_type: str) -> str:
        """Post-process extracted text"""
        # Remove extra whitespace
        text = re.sub(r'\s+', ' ', text)
        
        # Fix common OCR errors
        text = self._fix_common_ocr_errors(text)
        
        # Document-specific post-processing
        if document_type == 'census':
            text = self._post_process_census_text(text)
        elif document_type == 'certificate':
            text = self._post_process_certificate_text(text)
        
        return text.strip()

    def _fix_common_ocr_errors(self, text: str) -> str:
        """Fix common OCR recognition errors"""
        # Common character substitutions
        corrections = {
            '0': 'O',  # Zero to O in names
            '1': 'I',  # One to I in names
            '5': 'S',  # Five to S
            '8': 'B',  # Eight to B
            'rn': 'm',  # rn to m
            'cl': 'd',  # cl to d
            'li': 'h',  # li to h
        }
        
        # Apply corrections contextually
        words = text.split()
        corrected_words = []
        
        for word in words:
            # Only apply corrections to likely names (capitalized words)
            if word and word[0].isupper():
                for error, correction in corrections.items():
                    if error in word.lower():
                        # Apply correction carefully
                        word = word.replace(error, correction)
            
            corrected_words.append(word)
        
        return ' '.join(corrected_words)

    def _post_process_census_text(self, text: str) -> str:
        """Post-process census document text"""
        # Add census-specific corrections
        # Fix common census terms
        text = re.sub(r'\bHead\b', 'Head of Household', text, flags=re.IGNORECASE)
        text = re.sub(r'\bWife\b', 'Wife', text, flags=re.IGNORECASE)
        text = re.sub(r'\bSon\b', 'Son', text, flags=re.IGNORECASE)
        text = re.sub(r'\bDaughter\b', 'Daughter', text, flags=re.IGNORECASE)
        
        return text

    def _post_process_certificate_text(self, text: str) -> str:
        """Post-process certificate text"""
        # Fix common certificate terms
        text = re.sub(r'\bCertificate\b', 'Certificate', text, flags=re.IGNORECASE)
        text = re.sub(r'\bRegistration\b', 'Registration', text, flags=re.IGNORECASE)
        
        return text

    def _extract_entities_from_text(self, text: str) -> List[Dict[str, Any]]:
        """Extract entities from OCR text"""
        entities = []
        
        # Name patterns
        name_pattern = r'\b[A-Z][a-z]+(?:\s+[A-Z][a-z]+)*\b'
        names = re.findall(name_pattern, text)
        for name in names:
            entities.append({
                'text': name,
                'type': 'PERSON',
                'confidence': 0.7
            })
        
        # Date patterns
        date_patterns = [
            r'\b\d{1,2}[/-]\d{1,2}[/-]\d{2,4}\b',
            r'\b\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{2,4}\b'
        ]
        
        for pattern in date_patterns:
            dates = re.findall(pattern, text, re.IGNORECASE)
            for date in dates:
                entities.append({
                    'text': date,
                    'type': 'DATE',
                    'confidence': 0.8
                })
        
        # Age patterns
        age_pattern = r'\b(?:Age|age):\s*(\d{1,3})\b'
        ages = re.findall(age_pattern, text)
        for age in ages:
            entities.append({
                'text': age,
                'type': 'AGE',
                'confidence': 0.9
            })
        
        return entities

    def _extract_structured_data(self, text: str, document_type: str) -> Dict[str, Any]:
        """Extract structured data based on document type"""
        structured_data = {}
        
        if document_type == 'census':
            structured_data = self._extract_census_data(text)
        elif document_type == 'certificate':
            structured_data = self._extract_certificate_data(text)
        
        return structured_data

    def _extract_census_data(self, text: str) -> Dict[str, Any]:
        """Extract structured data from census documents"""
        data = {}
        
        # Extract household information
        household_pattern = r'Household\s*(?:No|Number):\s*(\d+)'
        household_match = re.search(household_pattern, text, re.IGNORECASE)
        if household_match:
            data['household_number'] = household_match.group(1)
        
        # Extract family members
        member_pattern = r'(\w+(?:\s+\w+)*)\s+(?:Age|age):\s*(\d+)\s+(?:Relation|relation):\s*(\w+)'
        members = re.findall(member_pattern, text, re.IGNORECASE)
        if members:
            data['family_members'] = [
                {
                    'name': member[0],
                    'age': int(member[1]),
                    'relation': member[2]
                }
                for member in members
            ]
        
        return data

    def _extract_certificate_data(self, text: str) -> Dict[str, Any]:
        """Extract structured data from certificates"""
        data = {}
        
        # Extract certificate number
        cert_pattern = r'Certificate\s*(?:No|Number):\s*([A-Z0-9]+)'
        cert_match = re.search(cert_pattern, text, re.IGNORECASE)
        if cert_match:
            data['certificate_number'] = cert_match.group(1)
        
        # Extract names
        name_pattern = r'Name:\s*([A-Za-z\s]+)'
        name_match = re.search(name_pattern, text, re.IGNORECASE)
        if name_match:
            data['name'] = name_match.group(1).strip()
        
        # Extract dates
        date_pattern = r'Date:\s*([0-9/-]+)'
        date_match = re.search(date_pattern, text, re.IGNORECASE)
        if date_match:
            data['date'] = date_match.group(1)
        
        return data

    def _assess_image_quality(self, image: np.ndarray) -> float:
        """Assess the quality of input image"""
        try:
            # Convert to grayscale
            gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
            
            # Calculate sharpness using Laplacian variance
            sharpness = cv2.Laplacian(gray, cv2.CV_64F).var()
            
            # Calculate contrast
            contrast = gray.std()
            
            # Calculate brightness
            brightness = gray.mean()
            
            # Normalize scores
            sharpness_score = min(1.0, sharpness / 1000.0)
            contrast_score = min(1.0, contrast / 100.0)
            brightness_score = 1.0 - abs(brightness - 127.5) / 127.5
            
            # Overall quality score
            quality_score = (sharpness_score + contrast_score + brightness_score) / 3.0
            
            return quality_score
            
        except Exception as e:
            logger.warning(f"Image quality assessment failed: {str(e)}")
            return 0.5  # Default medium quality
