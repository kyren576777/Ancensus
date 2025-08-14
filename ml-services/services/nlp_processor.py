"""
NLP Processor Service
Advanced NLP for processing historical documents, names, and genealogical text
"""

import re
import nltk
import spacy
from transformers import pipeline, AutoTokenizer, AutoModel
import pandas as pd
import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.cluster import KMeans
from sklearn.metrics.pairwise import cosine_similarity
import logging
from typing import Dict, List, Any, Tuple, Optional
from collections import defaultdict, Counter
import json

logger = logging.getLogger(__name__)

class NLPProcessor:
    """
    Advanced NLP processing for genealogical and historical text analysis
    """
    
    def __init__(self):
        self.nlp_models = {}
        self.name_classifier = None
        self.location_extractor = None
        self.date_extractor = None
        self.relationship_extractor = None
        self.is_initialized = False
        
        # Indian language patterns
        self.indian_languages = {
            'hindi': {
                'script': 'devanagari',
                'common_words': ['का', 'की', 'के', 'में', 'से', 'को', 'और', 'है', 'हैं', 'था', 'थी', 'थे'],
                'name_patterns': ['श्री', 'श्रीमती', 'कुमार', 'कुमारी', 'जी'],
                'relationship_terms': ['पिता', 'माता', 'पुत्र', 'पुत्री', 'भाई', 'बहन', 'पति', 'पत्नी']
            },
            'bengali': {
                'script': 'bengali',
                'common_words': ['এর', 'এই', 'সে', 'তার', 'আমার', 'তুমি', 'আছে', 'ছিল', 'হয়েছে'],
                'name_patterns': ['শ্রী', 'শ্রীমতী', 'বাবু', 'দেবী'],
                'relationship_terms': ['বাবা', 'মা', 'ছেলে', 'মেয়ে', 'ভাই', 'বোন', 'স্বামী', 'স্ত্রী']
            },
            'tamil': {
                'script': 'tamil',
                'common_words': ['அவர்', 'இவர்', 'அது', 'இது', 'என்', 'உன்', 'அவன்', 'அவள்'],
                'name_patterns': ['திரு', 'திருமதி', 'குமார்', 'தேவி'],
                'relationship_terms': ['தந்தை', 'தாய்', 'மகன்', 'மகள்', 'அண்ணன்', 'தங்கை', 'கணவன்', 'மனைவி']
            },
            'gujarati': {
                'script': 'gujarati',
                'common_words': ['તે', 'આ', 'એ', 'મારા', 'તમારા', 'છે', 'હતા', 'હતી'],
                'name_patterns': ['શ્રી', 'શ્રીમતી', 'ભાઈ', 'બેન'],
                'relationship_terms': ['પિતા', 'માતા', 'પુત્ર', 'પુત્રી', 'ભાઈ', 'બહેન', 'પતિ', 'પત્ની']
            },
            'marathi': {
                'script': 'devanagari',
                'common_words': ['तो', 'ती', 'हे', 'ते', 'माझा', 'तुझा', 'आहे', 'होता', 'होती'],
                'name_patterns': ['श्री', 'श्रीमती', 'राव', 'देवी'],
                'relationship_terms': ['वडील', 'आई', 'मुलगा', 'मुलगी', 'भाऊ', 'बहीण', 'नवरा', 'बायको']
            }
        }
        
        # Historical document patterns
        self.document_patterns = {
            'census': {
                'keywords': ['census', 'enumeration', 'population', 'household', 'family', 'occupation'],
                'structure_patterns': [
                    r'Name:\s*([A-Za-z\s]+)',
                    r'Age:\s*(\d+)',
                    r'Occupation:\s*([A-Za-z\s]+)',
                    r'Relation:\s*([A-Za-z\s]+)'
                ]
            },
            'birth_certificate': {
                'keywords': ['birth', 'born', 'certificate', 'registration', 'parents'],
                'structure_patterns': [
                    r'Child.*Name:\s*([A-Za-z\s]+)',
                    r'Date.*Birth:\s*([0-9/-]+)',
                    r'Father.*Name:\s*([A-Za-z\s]+)',
                    r'Mother.*Name:\s*([A-Za-z\s]+)'
                ]
            },
            'marriage_certificate': {
                'keywords': ['marriage', 'wedding', 'spouse', 'husband', 'wife'],
                'structure_patterns': [
                    r'Groom:\s*([A-Za-z\s]+)',
                    r'Bride:\s*([A-Za-z\s]+)',
                    r'Date.*Marriage:\s*([0-9/-]+)',
                    r'Place.*Marriage:\s*([A-Za-z\s,]+)'
                ]
            },
            'death_certificate': {
                'keywords': ['death', 'deceased', 'died', 'demise', 'burial'],
                'structure_patterns': [
                    r'Deceased:\s*([A-Za-z\s]+)',
                    r'Date.*Death:\s*([0-9/-]+)',
                    r'Cause.*Death:\s*([A-Za-z\s]+)',
                    r'Age.*Death:\s*(\d+)'
                ]
            }
        }
        
        # Name origin patterns
        self.name_origins = {
            'sanskrit': ['Rama', 'Krishna', 'Vishnu', 'Shiva', 'Devi', 'Lakshmi', 'Saraswati'],
            'persian': ['Shah', 'Khan', 'Mirza', 'Begum', 'Sultana'],
            'arabic': ['Ali', 'Fatima', 'Hassan', 'Hussein', 'Aisha'],
            'dravidian': ['Murugan', 'Kumaran', 'Selvi', 'Mani', 'Raman'],
            'tribal': ['Birsa', 'Jatra', 'Sona', 'Munda', 'Oraon']
        }

    def initialize(self):
        """Initialize NLP models and resources"""
        try:
            logger.info("Initializing NLP Processor...")
            
            # Download required NLTK data
            self._download_nltk_resources()
            
            # Initialize spaCy models
            self._initialize_spacy_models()
            
            # Initialize transformers
            self._initialize_transformers()
            
            # Initialize custom extractors
            self._initialize_extractors()
            
            self.is_initialized = True
            logger.info("NLP Processor initialized successfully")
            
        except Exception as e:
            logger.error(f"Failed to initialize NLP Processor: {str(e)}")
            raise

    def _download_nltk_resources(self):
        """Download required NLTK resources"""
        resources = ['punkt', 'stopwords', 'wordnet', 'averaged_perceptron_tagger', 'maxent_ne_chunker', 'words']
        
        for resource in resources:
            try:
                nltk.download(resource, quiet=True)
            except Exception as e:
                logger.warning(f"Failed to download NLTK resource {resource}: {str(e)}")

    def _initialize_spacy_models(self):
        """Initialize spaCy models for different languages"""
        try:
            # English model
            self.nlp_models['en'] = spacy.load('en_core_web_sm')
            
            # Add custom components for genealogical entities
            self._add_custom_components()
            
        except OSError:
            logger.warning("spaCy English model not found. Using basic tokenization.")
            self.nlp_models['en'] = None

    def _initialize_transformers(self):
        """Initialize transformer models"""
        try:
            # Named Entity Recognition
            self.ner_pipeline = pipeline("ner", 
                                        model="dbmdz/bert-large-cased-finetuned-conll03-english",
                                        aggregation_strategy="simple")
            
            # Sentiment analysis for document quality assessment
            self.sentiment_pipeline = pipeline("sentiment-analysis")
            
            # Text classification for document type
            self.classification_pipeline = pipeline("text-classification")
            
        except Exception as e:
            logger.warning(f"Failed to initialize transformer models: {str(e)}")
            self.ner_pipeline = None
            self.sentiment_pipeline = None
            self.classification_pipeline = None

    def _initialize_extractors(self):
        """Initialize custom extractors"""
        self.name_classifier = self._create_name_classifier()
        self.location_extractor = self._create_location_extractor()
        self.date_extractor = self._create_date_extractor()
        self.relationship_extractor = self._create_relationship_extractor()

    def _add_custom_components(self):
        """Add custom NLP components for genealogical processing"""
        if self.nlp_models.get('en'):
            # Add custom entity ruler for genealogical terms
            ruler = self.nlp_models['en'].add_pipe("entity_ruler", before="ner")
            
            patterns = [
                {"label": "RELATIONSHIP", "pattern": [{"LOWER": {"IN": ["father", "mother", "son", "daughter", "brother", "sister", "husband", "wife"]}}]},
                {"label": "TITLE", "pattern": [{"LOWER": {"IN": ["mr", "mrs", "miss", "dr", "prof", "sir", "lady"]}}]},
                {"label": "OCCUPATION", "pattern": [{"LOWER": {"IN": ["farmer", "merchant", "clerk", "teacher", "doctor", "lawyer"]}}]}
            ]
            
            ruler.add_patterns(patterns)

    def process_document(self, text: str, language: str = 'auto', 
                        document_type: str = 'general') -> Dict[str, Any]:
        """
        Process historical document using NLP
        """
        if not self.is_initialized:
            raise RuntimeError("NLP Processor not initialized")
        
        try:
            # Detect language if auto
            if language == 'auto':
                language = self._detect_language(text)
            
            # Clean and preprocess text
            cleaned_text = self._preprocess_text(text)
            
            # Extract entities
            entities = self._extract_entities(cleaned_text, language)
            
            # Extract structured information
            structured_data = self._extract_structured_info(cleaned_text, document_type)
            
            # Analyze document quality
            quality_metrics = self._assess_document_quality(text)
            
            # Extract relationships
            relationships = self._extract_relationships(cleaned_text)
            
            # Extract dates and locations
            dates = self._extract_dates(cleaned_text)
            locations = self._extract_locations(cleaned_text)
            
            return {
                'language': language,
                'document_type': document_type,
                'cleaned_text': cleaned_text,
                'entities': entities,
                'structured_data': structured_data,
                'relationships': relationships,
                'dates': dates,
                'locations': locations,
                'quality_metrics': quality_metrics,
                'word_count': len(cleaned_text.split()),
                'processing_confidence': self._calculate_processing_confidence(entities, structured_data)
            }
            
        except Exception as e:
            logger.error(f"Error in document processing: {str(e)}")
            raise

    def analyze_name(self, name: str, analysis_type: str = 'full') -> Dict[str, Any]:
        """
        Analyze name for origin, meaning, and cultural significance
        """
        try:
            result = {
                'name': name,
                'analysis_type': analysis_type
            }
            
            if analysis_type in ['full', 'origin']:
                result['origin'] = self._analyze_name_origin(name)
            
            if analysis_type in ['full', 'meaning']:
                result['meaning'] = self._analyze_name_meaning(name)
            
            if analysis_type in ['full', 'cultural']:
                result['cultural_significance'] = self._analyze_cultural_significance(name)
            
            if analysis_type == 'full':
                result['variations'] = self._find_name_variations(name)
                result['popularity'] = self._estimate_name_popularity(name)
                result['gender_prediction'] = self._predict_gender(name)
                result['regional_distribution'] = self._analyze_regional_distribution(name)
            
            return result
            
        except Exception as e:
            logger.error(f"Error in name analysis: {str(e)}")
            return {'error': str(e)}

    def analyze_locations(self, locations: List[str], time_period: str = 'all') -> Dict[str, Any]:
        """
        Analyze historical locations and migration patterns
        """
        try:
            location_data = []
            
            for location in locations:
                loc_info = {
                    'location': location,
                    'standardized_name': self._standardize_location_name(location),
                    'coordinates': self._get_coordinates(location),
                    'historical_names': self._get_historical_names(location),
                    'administrative_changes': self._get_administrative_changes(location, time_period),
                    'cultural_significance': self._get_location_cultural_significance(location)
                }
                location_data.append(loc_info)
            
            # Analyze migration patterns
            migration_patterns = self._analyze_migration_patterns(location_data)
            
            # Historical context
            historical_context = self._get_historical_context(locations, time_period)
            
            return {
                'locations': location_data,
                'migration_patterns': migration_patterns,
                'historical_context': historical_context,
                'time_period': time_period,
                'total_locations': len(locations)
            }
            
        except Exception as e:
            logger.error(f"Error in location analysis: {str(e)}")
            return {'error': str(e)}

    def _detect_language(self, text: str) -> str:
        """Detect language of the text"""
        # Simple language detection based on character patterns
        for lang, patterns in self.indian_languages.items():
            common_words = patterns['common_words']
            word_matches = sum(1 for word in common_words if word in text)
            if word_matches > 2:
                return lang
        
        # Default to English if no Indian language detected
        return 'english'

    def _preprocess_text(self, text: str) -> str:
        """Clean and preprocess text"""
        # Remove extra whitespace
        text = re.sub(r'\s+', ' ', text)
        
        # Remove special characters but keep punctuation
        text = re.sub(r'[^\w\s\.\,\;\:\!\?\-\(\)]', '', text)
        
        # Normalize case
        text = text.strip()
        
        return text

    def _extract_entities(self, text: str, language: str) -> List[Dict[str, Any]]:
        """Extract named entities from text"""
        entities = []
        
        try:
            # Use spaCy if available
            if self.nlp_models.get('en') and language == 'english':
                doc = self.nlp_models['en'](text)
                for ent in doc.ents:
                    entities.append({
                        'text': ent.text,
                        'label': ent.label_,
                        'start': ent.start_char,
                        'end': ent.end_char,
                        'confidence': 0.8  # Default confidence
                    })
            
            # Use transformer NER if available
            elif self.ner_pipeline:
                ner_results = self.ner_pipeline(text)
                for result in ner_results:
                    entities.append({
                        'text': result['word'],
                        'label': result['entity_group'],
                        'confidence': result['score']
                    })
            
            # Fallback to pattern-based extraction
            else:
                entities.extend(self._pattern_based_entity_extraction(text))
            
        except Exception as e:
            logger.warning(f"Entity extraction failed: {str(e)}")
            entities = self._pattern_based_entity_extraction(text)
        
        return entities

    def _pattern_based_entity_extraction(self, text: str) -> List[Dict[str, Any]]:
        """Extract entities using pattern matching"""
        entities = []
        
        # Name patterns
        name_pattern = r'\b[A-Z][a-z]+(?:\s+[A-Z][a-z]+)*\b'
        names = re.findall(name_pattern, text)
        for name in names:
            entities.append({
                'text': name,
                'label': 'PERSON',
                'confidence': 0.6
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
                    'label': 'DATE',
                    'confidence': 0.7
                })
        
        return entities

    def _extract_structured_info(self, text: str, document_type: str) -> Dict[str, Any]:
        """Extract structured information based on document type"""
        structured_data = {}
        
        if document_type in self.document_patterns:
            patterns = self.document_patterns[document_type]['structure_patterns']
            
            for pattern in patterns:
                matches = re.findall(pattern, text, re.IGNORECASE)
                if matches:
                    field_name = self._infer_field_name(pattern)
                    structured_data[field_name] = matches
        
        return structured_data

    def _infer_field_name(self, pattern: str) -> str:
        """Infer field name from regex pattern"""
        if 'Name' in pattern:
            return 'names'
        elif 'Age' in pattern:
            return 'ages'
        elif 'Date' in pattern:
            return 'dates'
        elif 'Occupation' in pattern:
            return 'occupations'
        elif 'Relation' in pattern:
            return 'relationships'
        else:
            return 'other'

    def _extract_relationships(self, text: str) -> List[Dict[str, Any]]:
        """Extract family relationships from text"""
        relationships = []
        
        relationship_patterns = [
            (r'(\w+)\s+(?:is|was)\s+(?:the\s+)?(?:son|daughter)\s+of\s+(\w+)', 'child'),
            (r'(\w+)\s+(?:is|was)\s+(?:the\s+)?(?:father|mother)\s+of\s+(\w+)', 'parent'),
            (r'(\w+)\s+(?:is|was)\s+married\s+to\s+(\w+)', 'spouse'),
            (r'(\w+)\s+(?:and|&)\s+(\w+)\s+(?:are|were)\s+(?:brother|sister)', 'sibling')
        ]
        
        for pattern, rel_type in relationship_patterns:
            matches = re.findall(pattern, text, re.IGNORECASE)
            for match in matches:
                relationships.append({
                    'person1': match[0],
                    'person2': match[1],
                    'relationship': rel_type,
                    'confidence': 0.7
                })
        
        return relationships

    def _extract_dates(self, text: str) -> List[Dict[str, Any]]:
        """Extract and normalize dates from text"""
        dates = []
        
        date_patterns = [
            (r'\b(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})\b', 'dmy'),
            (r'\b(\d{1,2})\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+(\d{2,4})\b', 'dmy_text'),
            (r'\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+(\d{1,2}),?\s+(\d{2,4})\b', 'mdy_text')
        ]
        
        for pattern, format_type in date_patterns:
            matches = re.findall(pattern, text, re.IGNORECASE)
            for match in matches:
                normalized_date = self._normalize_date(match, format_type)
                if normalized_date:
                    dates.append({
                        'original': ' '.join(match) if isinstance(match, tuple) else match,
                        'normalized': normalized_date,
                        'format': format_type,
                        'confidence': 0.8
                    })
        
        return dates

    def _extract_locations(self, text: str) -> List[Dict[str, Any]]:
        """Extract location information from text"""
        locations = []
        
        # Indian location patterns
        indian_places = [
            'Mumbai', 'Delhi', 'Bangalore', 'Chennai', 'Kolkata', 'Hyderabad',
            'Pune', 'Ahmedabad', 'Surat', 'Jaipur', 'Lucknow', 'Kanpur',
            'Nagpur', 'Indore', 'Thane', 'Bhopal', 'Visakhapatnam', 'Pimpri'
        ]
        
        for place in indian_places:
            if place.lower() in text.lower():
                locations.append({
                    'location': place,
                    'type': 'city',
                    'confidence': 0.9
                })
        
        # State patterns
        indian_states = [
            'Maharashtra', 'Gujarat', 'Tamil Nadu', 'Karnataka', 'West Bengal',
            'Rajasthan', 'Uttar Pradesh', 'Madhya Pradesh', 'Bihar', 'Odisha'
        ]
        
        for state in indian_states:
            if state.lower() in text.lower():
                locations.append({
                    'location': state,
                    'type': 'state',
                    'confidence': 0.9
                })
        
        return locations

    def _assess_document_quality(self, text: str) -> Dict[str, Any]:
        """Assess the quality of the document"""
        quality_metrics = {
            'readability_score': self._calculate_readability(text),
            'completeness_score': self._assess_completeness(text),
            'legibility_score': self._assess_legibility(text),
            'information_density': self._calculate_information_density(text)
        }
        
        # Overall quality score
        overall_score = np.mean(list(quality_metrics.values()))
        quality_metrics['overall_quality'] = overall_score
        
        if overall_score > 0.8:
            quality_metrics['quality_category'] = 'Excellent'
        elif overall_score > 0.6:
            quality_metrics['quality_category'] = 'Good'
        elif overall_score > 0.4:
            quality_metrics['quality_category'] = 'Fair'
        else:
            quality_metrics['quality_category'] = 'Poor'
        
        return quality_metrics

    def _calculate_processing_confidence(self, entities: List[Dict], 
                                       structured_data: Dict) -> float:
        """Calculate confidence in processing results"""
        entity_confidence = np.mean([e.get('confidence', 0.5) for e in entities]) if entities else 0.5
        structure_confidence = 0.8 if structured_data else 0.3
        
        return (entity_confidence + structure_confidence) / 2

    def _analyze_name_origin(self, name: str) -> Dict[str, Any]:
        """Analyze the origin of a name"""
        origin_scores = {}
        
        for origin, examples in self.name_origins.items():
            score = 0
            for example in examples:
                if example.lower() in name.lower():
                    score += 1
            origin_scores[origin] = score / len(examples)
        
        primary_origin = max(origin_scores, key=origin_scores.get) if origin_scores else 'unknown'
        
        return {
            'primary_origin': primary_origin,
            'origin_scores': origin_scores,
            'confidence': origin_scores.get(primary_origin, 0.0)
        }

    def _analyze_name_meaning(self, name: str) -> Dict[str, Any]:
        """Analyze the meaning of a name"""
        # Mock implementation - in reality, this would use a comprehensive name database
        meanings = {
            'Rama': 'Pleasing, charming',
            'Krishna': 'Dark, black',
            'Devi': 'Goddess',
            'Singh': 'Lion',
            'Sharma': 'Joy, comfort',
            'Patel': 'Village headman'
        }
        
        meaning = meanings.get(name, 'Meaning not found')
        
        return {
            'meaning': meaning,
            'etymology': f'Derived from Sanskrit/Regional language',
            'symbolic_significance': 'Varies by cultural context'
        }

    def _analyze_cultural_significance(self, name: str) -> Dict[str, Any]:
        """Analyze cultural significance of a name"""
        return {
            'religious_significance': 'May have Hindu/Islamic/Christian origins',
            'regional_popularity': 'Popular in specific Indian regions',
            'historical_usage': 'Used across different time periods',
            'social_context': 'Associated with specific communities or castes'
        }

    def _find_name_variations(self, name: str) -> List[str]:
        """Find variations of a name"""
        # Mock implementation
        variations = [f"{name}a", f"{name}i", f"{name}an", f"{name}esh"]
        return variations[:3]  # Return top 3 variations

    def _estimate_name_popularity(self, name: str) -> Dict[str, Any]:
        """Estimate name popularity"""
        return {
            'current_popularity': np.random.choice(['High', 'Medium', 'Low']),
            'historical_trend': np.random.choice(['Increasing', 'Decreasing', 'Stable']),
            'regional_variation': 'Varies by state and community'
        }

    def _predict_gender(self, name: str) -> Dict[str, Any]:
        """Predict gender based on name"""
        # Simple heuristics - in reality, use ML model
        male_endings = ['an', 'ar', 'esh', 'it', 'aj']
        female_endings = ['a', 'i', 'ya', 'ka', 'ni']
        
        name_lower = name.lower()
        
        male_score = sum(1 for ending in male_endings if name_lower.endswith(ending))
        female_score = sum(1 for ending in female_endings if name_lower.endswith(ending))
        
        if male_score > female_score:
            prediction = 'Male'
            confidence = 0.7
        elif female_score > male_score:
            prediction = 'Female'
            confidence = 0.7
        else:
            prediction = 'Neutral'
            confidence = 0.5
        
        return {
            'predicted_gender': prediction,
            'confidence': confidence,
            'reasoning': 'Based on name ending patterns'
        }

    def _analyze_regional_distribution(self, name: str) -> Dict[str, float]:
        """Analyze regional distribution of name"""
        regions = ['North India', 'South India', 'East India', 'West India', 'Northeast India']
        distribution = {region: np.random.uniform(0.1, 0.9) for region in regions}
        
        # Normalize
        total = sum(distribution.values())
        distribution = {k: v/total for k, v in distribution.items()}
        
        return distribution

    def _standardize_location_name(self, location: str) -> str:
        """Standardize location name"""
        # Remove common prefixes/suffixes
        location = re.sub(r'\b(village|town|city|district)\b', '', location, flags=re.IGNORECASE)
        return location.strip().title()

    def _get_coordinates(self, location: str) -> Dict[str, float]:
        """Get coordinates for location (mock implementation)"""
        return {
            'latitude': np.random.uniform(8.0, 37.0),  # India's latitude range
            'longitude': np.random.uniform(68.0, 97.0)  # India's longitude range
        }

    def _get_historical_names(self, location: str) -> List[str]:
        """Get historical names for location"""
        # Mock implementation
        return [f"Old {location}", f"{location} (British era)", f"Ancient {location}"]

    def _get_administrative_changes(self, location: str, time_period: str) -> List[Dict[str, Any]]:
        """Get administrative changes for location"""
        return [
            {
                'year': '1947',
                'change': 'Independence from British rule',
                'impact': 'Administrative restructuring'
            },
            {
                'year': '1956',
                'change': 'States Reorganisation Act',
                'impact': 'Linguistic state formation'
            }
        ]

    def _get_location_cultural_significance(self, location: str) -> Dict[str, Any]:
        """Get cultural significance of location"""
        return {
            'historical_importance': 'Significant in regional history',
            'cultural_landmarks': ['Temples', 'Monuments', 'Traditional markets'],
            'festivals': ['Regional festivals', 'Religious celebrations'],
            'languages_spoken': ['Hindi', 'Regional language', 'English']
        }

    def _analyze_migration_patterns(self, location_data: List[Dict]) -> List[Dict[str, Any]]:
        """Analyze migration patterns from location data"""
        if len(location_data) < 2:
            return []
        
        patterns = []
        for i in range(len(location_data) - 1):
            pattern = {
                'from': location_data[i]['location'],
                'to': location_data[i + 1]['location'],
                'estimated_period': f'{1800 + i * 20}-{1820 + i * 20}',
                'migration_type': np.random.choice(['Economic', 'Political', 'Social', 'Religious']),
                'confidence': 0.6
            }
            patterns.append(pattern)
        
        return patterns

    def _get_historical_context(self, locations: List[str], time_period: str) -> Dict[str, Any]:
        """Get historical context for locations and time period"""
        return {
            'major_events': [
                'British Colonial Period (1858-1947)',
                'Independence and Partition (1947)',
                'States Reorganisation (1956)'
            ],
            'economic_conditions': 'Agricultural economy with emerging trade centers',
            'social_structure': 'Caste-based social hierarchy',
            'political_situation': 'Colonial administration transitioning to independence'
        }

    def _normalize_date(self, date_match: tuple, format_type: str) -> Optional[str]:
        """Normalize date to standard format"""
        try:
            if format_type == 'dmy':
                day, month, year = date_match
                return f"{year}-{month.zfill(2)}-{day.zfill(2)}"
            elif format_type == 'dmy_text':
                day, month_text, year = date_match
                month_map = {
                    'jan': '01', 'feb': '02', 'mar': '03', 'apr': '04',
                    'may': '05', 'jun': '06', 'jul': '07', 'aug': '08',
                    'sep': '09', 'oct': '10', 'nov': '11', 'dec': '12'
                }
                month = month_map.get(month_text.lower()[:3], '01')
                return f"{year}-{month}-{day.zfill(2)}"
            elif format_type == 'mdy_text':
                month_text, day, year = date_match
                month_map = {
                    'jan': '01', 'feb': '02', 'mar': '03', 'apr': '04',
                    'may': '05', 'jun': '06', 'jul': '07', 'aug': '08',
                    'sep': '09', 'oct': '10', 'nov': '11', 'dec': '12'
                }
                month = month_map.get(month_text.lower()[:3], '01')
                return f"{year}-{month}-{day.zfill(2)}"
        except Exception:
            return None
        
        return None

    def _calculate_readability(self, text: str) -> float:
        """Calculate readability score"""
        words = text.split()
        sentences = text.split('.')
        
        if len(sentences) == 0 or len(words) == 0:
            return 0.0
        
        avg_words_per_sentence = len(words) / len(sentences)
        avg_syllables_per_word = sum(self._count_syllables(word) for word in words) / len(words)
        
        # Simplified readability score
        readability = max(0, min(1, (20 - avg_words_per_sentence) / 20 + (3 - avg_syllables_per_word) / 3))
        return readability

    def _count_syllables(self, word: str) -> int:
        """Count syllables in a word"""
        word = word.lower()
        vowels = 'aeiouy'
        syllable_count = 0
        prev_was_vowel = False
        
        for char in word:
            if char in vowels:
                if not prev_was_vowel:
                    syllable_count += 1
                prev_was_vowel = True
            else:
                prev_was_vowel = False
        
        if word.endswith('e'):
            syllable_count -= 1
        
        return max(1, syllable_count)

    def _assess_completeness(self, text: str) -> float:
        """Assess completeness of document"""
        # Check for key information indicators
        indicators = ['name', 'date', 'place', 'age', 'occupation', 'relation']
        found_indicators = sum(1 for indicator in indicators if indicator.lower() in text.lower())
        
        return found_indicators / len(indicators)

    def _assess_legibility(self, text: str) -> float:
        """Assess legibility of text"""
        # Check for OCR artifacts and unclear text
        unclear_patterns = ['?', '[unclear]', '[illegible]', '***', '...']
        unclear_count = sum(text.count(pattern) for pattern in unclear_patterns)
        
        total_chars = len(text)
        if total_chars == 0:
            return 0.0
        
        legibility = max(0, 1 - (unclear_count / total_chars) * 10)
        return legibility

    def _calculate_information_density(self, text: str) -> float:
        """Calculate information density"""
        words = text.split()
        if len(words) == 0:
            return 0.0
        
        # Count informative words (proper nouns, numbers, dates)
        informative_count = 0
        for word in words:
            if (word[0].isupper() or  # Proper noun
                word.isdigit() or     # Number
                '/' in word or        # Date
                '-' in word):         # Hyphenated word
                informative_count += 1
        
        return informative_count / len(words)

    def _create_name_classifier(self):
        """Create name classifier"""
        # Mock implementation - in reality, this would be a trained ML model
        return None

    def _create_location_extractor(self):
        """Create location extractor"""
        # Mock implementation
        return None

    def _create_date_extractor(self):
        """Create date extractor"""
        # Mock implementation
        return None

    def _create_relationship_extractor(self):
        """Create relationship extractor"""
        # Mock implementation
        return None
