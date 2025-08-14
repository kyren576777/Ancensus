"""
Ancensus ML Services - Main Application
AI/ML microservice for genealogy, ancestry prediction, and NLP processing
"""

from flask import Flask, request, jsonify
from flask_cors import CORS
import os
import logging
from datetime import datetime

# Import ML service modules
from services.ancestry_predictor import AncestryPredictor
from services.dna_analyzer import DNAAnalyzer
from services.nlp_processor import NLPProcessor
from services.ocr_processor import OCRProcessor
from services.relationship_recommender import RelationshipRecommender
from utils.config import Config
from utils.database import DatabaseManager
from utils.logger import setup_logger

# Initialize Flask app
app = Flask(__name__)
CORS(app)

# Setup configuration and logging
config = Config()
logger = setup_logger(__name__)

# Initialize ML services
ancestry_predictor = AncestryPredictor()
dna_analyzer = DNAAnalyzer()
nlp_processor = NLPProcessor()
ocr_processor = OCRProcessor()
relationship_recommender = RelationshipRecommender()
db_manager = DatabaseManager()

@app.route('/', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({
        'status': 'healthy',
        'service': 'Ancensus ML Services',
        'version': '1.0.0',
        'timestamp': datetime.utcnow().isoformat(),
        'services': {
            'ancestry_predictor': 'active',
            'dna_analyzer': 'active',
            'nlp_processor': 'active',
            'ocr_processor': 'active',
            'relationship_recommender': 'active'
        }
    })

@app.route('/api/ml/ancestry/predict', methods=['POST'])
def predict_ancestry():
    """
    Predict ancestry based on DNA data, names, and geographic information
    """
    try:
        data = request.get_json()
        
        # Validate input
        if not data:
            return jsonify({'error': 'No data provided'}), 400
        
        # Extract features
        dna_markers = data.get('dna_markers', [])
        names = data.get('names', [])
        locations = data.get('locations', [])
        historical_records = data.get('historical_records', [])
        
        # Predict ancestry
        prediction = ancestry_predictor.predict(
            dna_markers=dna_markers,
            names=names,
            locations=locations,
            historical_records=historical_records
        )
        
        logger.info(f"Ancestry prediction completed for user request")
        
        return jsonify({
            'success': True,
            'prediction': prediction,
            'confidence_score': prediction.get('confidence', 0.0),
            'timestamp': datetime.utcnow().isoformat()
        })
        
    except Exception as e:
        logger.error(f"Error in ancestry prediction: {str(e)}")
        return jsonify({'error': 'Internal server error'}), 500

@app.route('/api/ml/dna/analyze', methods=['POST'])
def analyze_dna():
    """
    Analyze DNA data for ethnicity, health traits, and ancestry
    """
    try:
        data = request.get_json()
        
        if not data or 'dna_sequence' not in data:
            return jsonify({'error': 'DNA sequence data required'}), 400
        
        dna_sequence = data['dna_sequence']
        analysis_type = data.get('analysis_type', 'full')  # full, ethnicity, health, ancestry
        
        # Perform DNA analysis
        analysis_result = dna_analyzer.analyze(
            dna_sequence=dna_sequence,
            analysis_type=analysis_type
        )
        
        logger.info(f"DNA analysis completed: {analysis_type}")
        
        return jsonify({
            'success': True,
            'analysis': analysis_result,
            'analysis_type': analysis_type,
            'timestamp': datetime.utcnow().isoformat()
        })
        
    except Exception as e:
        logger.error(f"Error in DNA analysis: {str(e)}")
        return jsonify({'error': 'Internal server error'}), 500

@app.route('/api/ml/dna/match', methods=['POST'])
def find_dna_matches():
    """
    Find DNA matches and estimate relationships
    """
    try:
        data = request.get_json()
        
        if not data or 'user_dna' not in data:
            return jsonify({'error': 'User DNA data required'}), 400
        
        user_dna = data['user_dna']
        match_threshold = data.get('match_threshold', 0.1)  # Minimum shared DNA percentage
        
        # Find matches
        matches = dna_analyzer.find_matches(
            user_dna=user_dna,
            threshold=match_threshold
        )
        
        logger.info(f"Found {len(matches)} DNA matches")
        
        return jsonify({
            'success': True,
            'matches': matches,
            'total_matches': len(matches),
            'threshold': match_threshold,
            'timestamp': datetime.utcnow().isoformat()
        })
        
    except Exception as e:
        logger.error(f"Error in DNA matching: {str(e)}")
        return jsonify({'error': 'Internal server error'}), 500

@app.route('/api/ml/nlp/process-document', methods=['POST'])
def process_document():
    """
    Process historical documents using NLP
    """
    try:
        data = request.get_json()
        
        if not data or 'text' not in data:
            return jsonify({'error': 'Document text required'}), 400
        
        text = data['text']
        language = data.get('language', 'auto')  # auto-detect or specify
        document_type = data.get('document_type', 'general')  # census, birth_certificate, etc.
        
        # Process document
        processed_data = nlp_processor.process_document(
            text=text,
            language=language,
            document_type=document_type
        )
        
        logger.info(f"Document processed: {document_type}, language: {language}")
        
        return jsonify({
            'success': True,
            'processed_data': processed_data,
            'language_detected': processed_data.get('language'),
            'entities_found': len(processed_data.get('entities', [])),
            'timestamp': datetime.utcnow().isoformat()
        })
        
    except Exception as e:
        logger.error(f"Error in document processing: {str(e)}")
        return jsonify({'error': 'Internal server error'}), 500

@app.route('/api/ml/ocr/extract-text', methods=['POST'])
def extract_text_from_image():
    """
    Extract text from historical document images using OCR
    """
    try:
        if 'image' not in request.files:
            return jsonify({'error': 'No image file provided'}), 400
        
        image_file = request.files['image']
        language = request.form.get('language', 'eng+hin+ben+tam+tel')  # Multi-language support
        document_type = request.form.get('document_type', 'historical')
        
        # Process image
        extracted_data = ocr_processor.extract_text(
            image_file=image_file,
            language=language,
            document_type=document_type
        )
        
        logger.info(f"OCR processing completed for {document_type} document")
        
        return jsonify({
            'success': True,
            'extracted_text': extracted_data['text'],
            'confidence': extracted_data['confidence'],
            'language': language,
            'entities': extracted_data.get('entities', []),
            'timestamp': datetime.utcnow().isoformat()
        })
        
    except Exception as e:
        logger.error(f"Error in OCR processing: {str(e)}")
        return jsonify({'error': 'Internal server error'}), 500

@app.route('/api/ml/relationships/recommend', methods=['POST'])
def recommend_relationships():
    """
    Recommend potential family relationships based on data analysis
    """
    try:
        data = request.get_json()
        
        if not data or 'person_data' not in data:
            return jsonify({'error': 'Person data required'}), 400
        
        person_data = data['person_data']
        family_tree_data = data.get('family_tree_data', {})
        dna_data = data.get('dna_data', {})
        
        # Generate recommendations
        recommendations = relationship_recommender.recommend(
            person_data=person_data,
            family_tree_data=family_tree_data,
            dna_data=dna_data
        )
        
        logger.info(f"Generated {len(recommendations)} relationship recommendations")
        
        return jsonify({
            'success': True,
            'recommendations': recommendations,
            'total_recommendations': len(recommendations),
            'timestamp': datetime.utcnow().isoformat()
        })
        
    except Exception as e:
        logger.error(f"Error in relationship recommendation: {str(e)}")
        return jsonify({'error': 'Internal server error'}), 500

@app.route('/api/ml/names/analyze', methods=['POST'])
def analyze_names():
    """
    Analyze names for origin, meaning, and cultural significance
    """
    try:
        data = request.get_json()
        
        if not data or 'names' not in data:
            return jsonify({'error': 'Names list required'}), 400
        
        names = data['names']
        analysis_type = data.get('analysis_type', 'full')  # origin, meaning, cultural, full
        
        # Analyze names
        analysis_results = []
        for name in names:
            result = nlp_processor.analyze_name(
                name=name,
                analysis_type=analysis_type
            )
            analysis_results.append(result)
        
        logger.info(f"Analyzed {len(names)} names")
        
        return jsonify({
            'success': True,
            'analyses': analysis_results,
            'total_names': len(names),
            'timestamp': datetime.utcnow().isoformat()
        })
        
    except Exception as e:
        logger.error(f"Error in name analysis: {str(e)}")
        return jsonify({'error': 'Internal server error'}), 500

@app.route('/api/ml/locations/analyze', methods=['POST'])
def analyze_locations():
    """
    Analyze historical locations and migration patterns
    """
    try:
        data = request.get_json()
        
        if not data or 'locations' not in data:
            return jsonify({'error': 'Locations list required'}), 400
        
        locations = data['locations']
        time_period = data.get('time_period', 'all')
        
        # Analyze locations
        location_analysis = nlp_processor.analyze_locations(
            locations=locations,
            time_period=time_period
        )
        
        logger.info(f"Analyzed {len(locations)} locations")
        
        return jsonify({
            'success': True,
            'location_analysis': location_analysis,
            'migration_patterns': location_analysis.get('migration_patterns', []),
            'historical_context': location_analysis.get('historical_context', {}),
            'timestamp': datetime.utcnow().isoformat()
        })
        
    except Exception as e:
        logger.error(f"Error in location analysis: {str(e)}")
        return jsonify({'error': 'Internal server error'}), 500

@app.errorhandler(404)
def not_found(error):
    return jsonify({'error': 'Endpoint not found'}), 404

@app.errorhandler(500)
def internal_error(error):
    return jsonify({'error': 'Internal server error'}), 500

if __name__ == '__main__':
    # Initialize ML models on startup
    logger.info("Initializing ML models...")
    
    try:
        ancestry_predictor.initialize()
        dna_analyzer.initialize()
        nlp_processor.initialize()
        ocr_processor.initialize()
        relationship_recommender.initialize()
        
        logger.info("All ML models initialized successfully")
        
        # Start the Flask application
        port = int(os.environ.get('ML_SERVICE_PORT', 5000))
        debug = os.environ.get('FLASK_ENV') == 'development'
        
        logger.info(f"Starting ML service on port {port}")
        app.run(host='0.0.0.0', port=port, debug=debug)
        
    except Exception as e:
        logger.error(f"Failed to initialize ML service: {str(e)}")
        raise
