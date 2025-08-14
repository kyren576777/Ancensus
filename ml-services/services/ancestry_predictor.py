"""
Ancestry Predictor Service
Uses ML models to predict ancestry based on DNA, names, locations, and historical records
"""

import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier, GradientBoostingClassifier
from sklearn.preprocessing import StandardScaler, LabelEncoder
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score, classification_report
import tensorflow as tf
from tensorflow import keras
import pickle
import logging
from typing import Dict, List, Any, Optional
import re

logger = logging.getLogger(__name__)

class AncestryPredictor:
    """
    Advanced ancestry prediction using multiple ML models and data sources
    """
    
    def __init__(self):
        self.dna_model = None
        self.name_model = None
        self.location_model = None
        self.ensemble_model = None
        self.scalers = {}
        self.encoders = {}
        self.is_initialized = False
        
        # Indian regional patterns
        self.regional_patterns = {
            'North Indian': {
                'states': ['Punjab', 'Haryana', 'Uttar Pradesh', 'Rajasthan', 'Delhi', 'Himachal Pradesh'],
                'languages': ['Hindi', 'Punjabi', 'Urdu'],
                'name_patterns': ['Singh', 'Sharma', 'Gupta', 'Agarwal', 'Bansal'],
                'dna_markers': ['R1a', 'J2', 'L1']
            },
            'South Indian': {
                'states': ['Tamil Nadu', 'Karnataka', 'Andhra Pradesh', 'Kerala', 'Telangana'],
                'languages': ['Tamil', 'Telugu', 'Kannada', 'Malayalam'],
                'name_patterns': ['Iyer', 'Reddy', 'Nair', 'Pillai', 'Rao'],
                'dna_markers': ['H1', 'L3', 'R2']
            },
            'East Indian': {
                'states': ['West Bengal', 'Odisha', 'Jharkhand', 'Bihar'],
                'languages': ['Bengali', 'Odia', 'Hindi'],
                'name_patterns': ['Chatterjee', 'Mukherjee', 'Das', 'Roy', 'Sen'],
                'dna_markers': ['O2', 'H2', 'M']
            },
            'West Indian': {
                'states': ['Maharashtra', 'Gujarat', 'Goa', 'Madhya Pradesh'],
                'languages': ['Marathi', 'Gujarati', 'Hindi'],
                'name_patterns': ['Patel', 'Shah', 'Joshi', 'Desai', 'Kulkarni'],
                'dna_markers': ['L1', 'J2', 'R1a']
            },
            'Northeast Indian': {
                'states': ['Assam', 'Manipur', 'Nagaland', 'Mizoram', 'Tripura', 'Meghalaya', 'Arunachal Pradesh'],
                'languages': ['Assamese', 'Manipuri', 'Mizo'],
                'name_patterns': ['Devi', 'Singh', 'Sharma'],
                'dna_markers': ['O1', 'D1', 'M7']
            }
        }
        
        # Caste and community patterns
        self.community_patterns = {
            'Brahmin': ['Sharma', 'Mishra', 'Tiwari', 'Pandey', 'Iyer', 'Iyengar'],
            'Kshatriya': ['Singh', 'Rajput', 'Thakur', 'Rathore', 'Chauhan'],
            'Vaishya': ['Agarwal', 'Bansal', 'Gupta', 'Jain', 'Patel'],
            'Scheduled Caste': ['Kumar', 'Ram', 'Lal'],
            'Scheduled Tribe': ['Tribal surnames vary by region']
        }

    def initialize(self):
        """Initialize ML models and load pre-trained weights"""
        try:
            logger.info("Initializing Ancestry Predictor models...")
            
            # Initialize DNA-based ancestry model
            self._initialize_dna_model()
            
            # Initialize name-based ancestry model
            self._initialize_name_model()
            
            # Initialize location-based ancestry model
            self._initialize_location_model()
            
            # Initialize ensemble model
            self._initialize_ensemble_model()
            
            self.is_initialized = True
            logger.info("Ancestry Predictor initialized successfully")
            
        except Exception as e:
            logger.error(f"Failed to initialize Ancestry Predictor: {str(e)}")
            raise

    def _initialize_dna_model(self):
        """Initialize DNA-based ancestry prediction model"""
        # Create a neural network for DNA marker analysis
        self.dna_model = keras.Sequential([
            keras.layers.Dense(128, activation='relu', input_shape=(50,)),  # 50 DNA markers
            keras.layers.Dropout(0.3),
            keras.layers.Dense(64, activation='relu'),
            keras.layers.Dropout(0.2),
            keras.layers.Dense(32, activation='relu'),
            keras.layers.Dense(5, activation='softmax')  # 5 regions
        ])
        
        self.dna_model.compile(
            optimizer='adam',
            loss='categorical_crossentropy',
            metrics=['accuracy']
        )
        
        # In a real implementation, load pre-trained weights
        # self.dna_model.load_weights('models/dna_ancestry_model.h5')

    def _initialize_name_model(self):
        """Initialize name-based ancestry prediction model"""
        self.name_model = RandomForestClassifier(
            n_estimators=100,
            max_depth=10,
            random_state=42
        )
        
        # In a real implementation, load pre-trained model
        # with open('models/name_ancestry_model.pkl', 'rb') as f:
        #     self.name_model = pickle.load(f)

    def _initialize_location_model(self):
        """Initialize location-based ancestry prediction model"""
        self.location_model = GradientBoostingClassifier(
            n_estimators=100,
            learning_rate=0.1,
            max_depth=6,
            random_state=42
        )

    def _initialize_ensemble_model(self):
        """Initialize ensemble model combining all predictions"""
        self.ensemble_model = RandomForestClassifier(
            n_estimators=200,
            max_depth=15,
            random_state=42
        )

    def predict(self, dna_markers: List[str] = None, names: List[str] = None, 
                locations: List[str] = None, historical_records: List[Dict] = None) -> Dict[str, Any]:
        """
        Predict ancestry based on multiple data sources
        """
        if not self.is_initialized:
            raise RuntimeError("Ancestry Predictor not initialized")
        
        try:
            predictions = {}
            confidence_scores = {}
            
            # DNA-based prediction
            if dna_markers:
                dna_prediction = self._predict_from_dna(dna_markers)
                predictions['dna'] = dna_prediction
                confidence_scores['dna'] = dna_prediction.get('confidence', 0.0)
            
            # Name-based prediction
            if names:
                name_prediction = self._predict_from_names(names)
                predictions['names'] = name_prediction
                confidence_scores['names'] = name_prediction.get('confidence', 0.0)
            
            # Location-based prediction
            if locations:
                location_prediction = self._predict_from_locations(locations)
                predictions['locations'] = location_prediction
                confidence_scores['locations'] = location_prediction.get('confidence', 0.0)
            
            # Historical records prediction
            if historical_records:
                historical_prediction = self._predict_from_historical_records(historical_records)
                predictions['historical'] = historical_prediction
                confidence_scores['historical'] = historical_prediction.get('confidence', 0.0)
            
            # Ensemble prediction
            ensemble_prediction = self._ensemble_predict(predictions)
            
            return {
                'primary_ancestry': ensemble_prediction['primary_region'],
                'ancestry_breakdown': ensemble_prediction['breakdown'],
                'confidence': ensemble_prediction['confidence'],
                'individual_predictions': predictions,
                'migration_patterns': self._analyze_migration_patterns(locations, historical_records),
                'cultural_insights': self._generate_cultural_insights(ensemble_prediction),
                'recommendations': self._generate_recommendations(ensemble_prediction)
            }
            
        except Exception as e:
            logger.error(f"Error in ancestry prediction: {str(e)}")
            raise

    def _predict_from_dna(self, dna_markers: List[str]) -> Dict[str, Any]:
        """Predict ancestry from DNA markers"""
        try:
            # Convert DNA markers to numerical features
            dna_features = self._encode_dna_markers(dna_markers)
            
            # Mock prediction (in real implementation, use trained model)
            regional_scores = {
                'North Indian': np.random.uniform(0.1, 0.9),
                'South Indian': np.random.uniform(0.1, 0.9),
                'East Indian': np.random.uniform(0.1, 0.9),
                'West Indian': np.random.uniform(0.1, 0.9),
                'Northeast Indian': np.random.uniform(0.1, 0.9)
            }
            
            # Normalize scores
            total_score = sum(regional_scores.values())
            normalized_scores = {k: v/total_score for k, v in regional_scores.items()}
            
            primary_region = max(normalized_scores, key=normalized_scores.get)
            confidence = normalized_scores[primary_region]
            
            return {
                'primary_region': primary_region,
                'regional_breakdown': normalized_scores,
                'confidence': confidence,
                'dna_markers_analyzed': len(dna_markers)
            }
            
        except Exception as e:
            logger.error(f"Error in DNA-based prediction: {str(e)}")
            return {'error': str(e)}

    def _predict_from_names(self, names: List[str]) -> Dict[str, Any]:
        """Predict ancestry from names"""
        try:
            regional_scores = {region: 0.0 for region in self.regional_patterns.keys()}
            community_scores = {community: 0.0 for community in self.community_patterns.keys()}
            
            for name in names:
                # Check against regional patterns
                for region, patterns in self.regional_patterns.items():
                    for pattern in patterns['name_patterns']:
                        if pattern.lower() in name.lower():
                            regional_scores[region] += 1.0
                
                # Check against community patterns
                for community, patterns in self.community_patterns.items():
                    for pattern in patterns:
                        if pattern.lower() in name.lower():
                            community_scores[community] += 1.0
            
            # Normalize scores
            if sum(regional_scores.values()) > 0:
                total_regional = sum(regional_scores.values())
                regional_scores = {k: v/total_regional for k, v in regional_scores.items()}
            
            if sum(community_scores.values()) > 0:
                total_community = sum(community_scores.values())
                community_scores = {k: v/total_community for k, v in community_scores.items()}
            
            primary_region = max(regional_scores, key=regional_scores.get) if regional_scores else 'Unknown'
            primary_community = max(community_scores, key=community_scores.get) if community_scores else 'Unknown'
            
            return {
                'primary_region': primary_region,
                'primary_community': primary_community,
                'regional_breakdown': regional_scores,
                'community_breakdown': community_scores,
                'confidence': regional_scores.get(primary_region, 0.0),
                'names_analyzed': len(names)
            }
            
        except Exception as e:
            logger.error(f"Error in name-based prediction: {str(e)}")
            return {'error': str(e)}

    def _predict_from_locations(self, locations: List[str]) -> Dict[str, Any]:
        """Predict ancestry from historical locations"""
        try:
            regional_scores = {region: 0.0 for region in self.regional_patterns.keys()}
            
            for location in locations:
                for region, patterns in self.regional_patterns.items():
                    for state in patterns['states']:
                        if state.lower() in location.lower():
                            regional_scores[region] += 1.0
            
            # Normalize scores
            if sum(regional_scores.values()) > 0:
                total_score = sum(regional_scores.values())
                regional_scores = {k: v/total_score for k, v in regional_scores.items()}
            
            primary_region = max(regional_scores, key=regional_scores.get) if regional_scores else 'Unknown'
            
            return {
                'primary_region': primary_region,
                'regional_breakdown': regional_scores,
                'confidence': regional_scores.get(primary_region, 0.0),
                'locations_analyzed': len(locations)
            }
            
        except Exception as e:
            logger.error(f"Error in location-based prediction: {str(e)}")
            return {'error': str(e)}

    def _predict_from_historical_records(self, historical_records: List[Dict]) -> Dict[str, Any]:
        """Predict ancestry from historical records"""
        try:
            # Analyze historical records for patterns
            occupations = []
            languages = []
            regions = []
            
            for record in historical_records:
                if 'occupation' in record:
                    occupations.append(record['occupation'])
                if 'language' in record:
                    languages.append(record['language'])
                if 'region' in record:
                    regions.append(record['region'])
            
            # Score based on historical patterns
            regional_scores = {region: 0.0 for region in self.regional_patterns.keys()}
            
            for region, patterns in self.regional_patterns.items():
                for lang in languages:
                    if lang in patterns['languages']:
                        regional_scores[region] += 1.0
                
                for loc in regions:
                    if any(state.lower() in loc.lower() for state in patterns['states']):
                        regional_scores[region] += 1.0
            
            # Normalize scores
            if sum(regional_scores.values()) > 0:
                total_score = sum(regional_scores.values())
                regional_scores = {k: v/total_score for k, v in regional_scores.items()}
            
            primary_region = max(regional_scores, key=regional_scores.get) if regional_scores else 'Unknown'
            
            return {
                'primary_region': primary_region,
                'regional_breakdown': regional_scores,
                'confidence': regional_scores.get(primary_region, 0.0),
                'records_analyzed': len(historical_records),
                'occupations_found': occupations,
                'languages_found': languages
            }
            
        except Exception as e:
            logger.error(f"Error in historical records prediction: {str(e)}")
            return {'error': str(e)}

    def _ensemble_predict(self, predictions: Dict[str, Any]) -> Dict[str, Any]:
        """Combine all predictions using ensemble method"""
        try:
            # Weight different prediction sources
            weights = {
                'dna': 0.4,
                'names': 0.25,
                'locations': 0.2,
                'historical': 0.15
            }
            
            combined_scores = {region: 0.0 for region in self.regional_patterns.keys()}
            total_weight = 0.0
            
            for source, prediction in predictions.items():
                if 'error' not in prediction and source in weights:
                    weight = weights[source]
                    total_weight += weight
                    
                    if 'regional_breakdown' in prediction:
                        for region, score in prediction['regional_breakdown'].items():
                            combined_scores[region] += score * weight
            
            # Normalize by total weight used
            if total_weight > 0:
                combined_scores = {k: v/total_weight for k, v in combined_scores.items()}
            
            primary_region = max(combined_scores, key=combined_scores.get) if combined_scores else 'Unknown'
            confidence = combined_scores.get(primary_region, 0.0)
            
            return {
                'primary_region': primary_region,
                'breakdown': combined_scores,
                'confidence': confidence,
                'sources_used': list(predictions.keys())
            }
            
        except Exception as e:
            logger.error(f"Error in ensemble prediction: {str(e)}")
            return {'error': str(e)}

    def _encode_dna_markers(self, dna_markers: List[str]) -> np.ndarray:
        """Convert DNA markers to numerical features"""
        # Mock implementation - in reality, this would be much more complex
        features = np.zeros(50)  # 50 features for DNA markers
        
        for i, marker in enumerate(dna_markers[:50]):
            # Simple hash-based encoding
            features[i] = hash(marker) % 100 / 100.0
        
        return features

    def _analyze_migration_patterns(self, locations: List[str] = None, 
                                  historical_records: List[Dict] = None) -> Dict[str, Any]:
        """Analyze migration patterns from location data"""
        if not locations and not historical_records:
            return {}
        
        try:
            migration_data = {
                'likely_origin': 'Unknown',
                'migration_path': [],
                'time_periods': [],
                'reasons': []
            }
            
            if locations:
                # Simple migration pattern analysis
                migration_data['migration_path'] = locations
                if len(locations) > 1:
                    migration_data['likely_origin'] = locations[0]
            
            return migration_data
            
        except Exception as e:
            logger.error(f"Error in migration pattern analysis: {str(e)}")
            return {}

    def _generate_cultural_insights(self, prediction: Dict[str, Any]) -> Dict[str, Any]:
        """Generate cultural insights based on ancestry prediction"""
        try:
            primary_region = prediction.get('primary_region', 'Unknown')
            
            if primary_region in self.regional_patterns:
                patterns = self.regional_patterns[primary_region]
                
                return {
                    'traditional_languages': patterns['languages'],
                    'cultural_regions': patterns['states'],
                    'common_surnames': patterns['name_patterns'],
                    'cultural_practices': self._get_cultural_practices(primary_region),
                    'festivals': self._get_regional_festivals(primary_region),
                    'cuisine': self._get_regional_cuisine(primary_region)
                }
            
            return {}
            
        except Exception as e:
            logger.error(f"Error generating cultural insights: {str(e)}")
            return {}

    def _generate_recommendations(self, prediction: Dict[str, Any]) -> List[str]:
        """Generate recommendations for further ancestry research"""
        recommendations = []
        
        primary_region = prediction.get('primary_region', 'Unknown')
        confidence = prediction.get('confidence', 0.0)
        
        if confidence < 0.7:
            recommendations.append("Consider DNA testing for more accurate ancestry prediction")
            recommendations.append("Collect more family names and historical records")
        
        if primary_region != 'Unknown':
            recommendations.append(f"Research historical records from {primary_region} region")
            recommendations.append(f"Connect with genealogy groups from {primary_region}")
        
        recommendations.append("Interview elderly family members for oral history")
        recommendations.append("Search for historical documents and photographs")
        
        return recommendations

    def _get_cultural_practices(self, region: str) -> List[str]:
        """Get cultural practices for a region"""
        practices = {
            'North Indian': ['Punjabi folk dances', 'Holi celebrations', 'Wheat-based cuisine'],
            'South Indian': ['Classical dance forms', 'Temple festivals', 'Rice-based cuisine'],
            'East Indian': ['Durga Puja', 'Fish cuisine', 'Rabindra Sangeet'],
            'West Indian': ['Garba dance', 'Business traditions', 'Gujarati thali'],
            'Northeast Indian': ['Tribal festivals', 'Bamboo crafts', 'Jhum cultivation']
        }
        return practices.get(region, [])

    def _get_regional_festivals(self, region: str) -> List[str]:
        """Get regional festivals"""
        festivals = {
            'North Indian': ['Diwali', 'Holi', 'Karva Chauth', 'Baisakhi'],
            'South Indian': ['Onam', 'Pongal', 'Dussehra', 'Ugadi'],
            'East Indian': ['Durga Puja', 'Kali Puja', 'Poila Boishakh'],
            'West Indian': ['Navratri', 'Gudi Padwa', 'Ganesh Chaturthi'],
            'Northeast Indian': ['Bihu', 'Hornbill Festival', 'Wangala']
        }
        return festivals.get(region, [])

    def _get_regional_cuisine(self, region: str) -> List[str]:
        """Get regional cuisine characteristics"""
        cuisine = {
            'North Indian': ['Wheat rotis', 'Dairy products', 'Tandoor cooking'],
            'South Indian': ['Rice dishes', 'Coconut', 'Fermented foods'],
            'East Indian': ['Fish curry', 'Rice', 'Sweets'],
            'West Indian': ['Vegetarian dishes', 'Gujarati thali', 'Street food'],
            'Northeast Indian': ['Bamboo shoot', 'Fermented fish', 'Organic vegetables']
        }
        return cuisine.get(region, [])
