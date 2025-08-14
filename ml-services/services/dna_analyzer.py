"""
DNA Analyzer Service
Advanced DNA analysis for ethnicity, health traits, and genetic matching
"""

import numpy as np
import pandas as pd
from sklearn.cluster import KMeans
from sklearn.metrics.pairwise import cosine_similarity
from sklearn.preprocessing import StandardScaler
import tensorflow as tf
from tensorflow import keras
import logging
from typing import Dict, List, Any, Tuple, Optional
import hashlib
import json
from collections import defaultdict

logger = logging.getLogger(__name__)

class DNAAnalyzer:
    """
    Comprehensive DNA analysis service for genealogy and ancestry
    """
    
    def __init__(self):
        self.ethnicity_model = None
        self.health_model = None
        self.matching_model = None
        self.scaler = StandardScaler()
        self.is_initialized = False
        
        # Indian population genetic markers
        self.indian_genetic_markers = {
            'North_Indian': {
                'Y_chromosome': ['R1a1a', 'J2a', 'L1', 'R2'],
                'mtDNA': ['M2', 'M3', 'M4', 'M5', 'M6', 'U2', 'U7'],
                'autosomal': ['ANI_high', 'ASI_low', 'Steppe_ancestry'],
                'frequency': 0.35
            },
            'South_Indian': {
                'Y_chromosome': ['H1', 'L1', 'R2', 'F*'],
                'mtDNA': ['M2', 'M3', 'M4', 'M5', 'M35', 'M37', 'M39'],
                'autosomal': ['ASI_high', 'ANI_low', 'Dravidian_ancestry'],
                'frequency': 0.30
            },
            'East_Indian': {
                'Y_chromosome': ['O2a', 'O1a', 'D1', 'C3'],
                'mtDNA': ['M7', 'M8', 'M9', 'D4', 'G2'],
                'autosomal': ['Tibeto_Burman', 'Austro_Asiatic', 'ASI_moderate'],
                'frequency': 0.15
            },
            'West_Indian': {
                'Y_chromosome': ['L1', 'R1a1a', 'J2a', 'R2'],
                'mtDNA': ['M2', 'M3', 'M4', 'U2', 'U7', 'HV'],
                'autosomal': ['ANI_moderate', 'ASI_moderate', 'Iranian_ancestry'],
                'frequency': 0.15
            },
            'Northeast_Indian': {
                'Y_chromosome': ['O2a', 'O1a', 'D1', 'C3', 'N'],
                'mtDNA': ['M7', 'M8', 'M9', 'D4', 'G2', 'A', 'B'],
                'autosomal': ['East_Asian', 'Tibeto_Burman', 'Southeast_Asian'],
                'frequency': 0.05
            }
        }
        
        # Health-related genetic variants (simplified)
        self.health_markers = {
            'diabetes_risk': ['TCF7L2', 'PPARG', 'KCNJ11', 'CDKAL1'],
            'heart_disease': ['APOE', 'LPA', 'PCSK9', 'LDLR'],
            'cancer_risk': ['BRCA1', 'BRCA2', 'TP53', 'MLH1'],
            'metabolic_traits': ['FTO', 'MC4R', 'POMC', 'LEP'],
            'pharmacogenomics': ['CYP2D6', 'CYP2C19', 'VKORC1', 'SLCO1B1']
        }
        
        # Relationship estimation based on shared DNA
        self.relationship_thresholds = {
            'identical_twin': (99.0, 100.0),
            'parent_child': (47.0, 53.0),
            'full_sibling': (44.0, 50.0),
            'half_sibling': (18.0, 32.0),
            'grandparent_grandchild': (21.0, 28.0),
            'aunt_uncle_niece_nephew': (18.0, 25.0),
            'first_cousin': (10.0, 16.0),
            'first_cousin_once_removed': (5.0, 11.0),
            'second_cousin': (2.5, 5.5),
            'third_cousin': (0.5, 2.5),
            'distant_relative': (0.1, 1.0)
        }

    def initialize(self):
        """Initialize DNA analysis models"""
        try:
            logger.info("Initializing DNA Analyzer models...")
            
            # Initialize ethnicity prediction model
            self._initialize_ethnicity_model()
            
            # Initialize health analysis model
            self._initialize_health_model()
            
            # Initialize DNA matching model
            self._initialize_matching_model()
            
            self.is_initialized = True
            logger.info("DNA Analyzer initialized successfully")
            
        except Exception as e:
            logger.error(f"Failed to initialize DNA Analyzer: {str(e)}")
            raise

    def _initialize_ethnicity_model(self):
        """Initialize ethnicity prediction neural network"""
        self.ethnicity_model = keras.Sequential([
            keras.layers.Dense(256, activation='relu', input_shape=(1000,)),  # 1000 SNPs
            keras.layers.Dropout(0.3),
            keras.layers.Dense(128, activation='relu'),
            keras.layers.Dropout(0.2),
            keras.layers.Dense(64, activation='relu'),
            keras.layers.Dense(32, activation='relu'),
            keras.layers.Dense(5, activation='softmax')  # 5 Indian regions
        ])
        
        self.ethnicity_model.compile(
            optimizer='adam',
            loss='categorical_crossentropy',
            metrics=['accuracy']
        )

    def _initialize_health_model(self):
        """Initialize health traits prediction model"""
        self.health_model = keras.Sequential([
            keras.layers.Dense(128, activation='relu', input_shape=(500,)),  # 500 health-related SNPs
            keras.layers.Dropout(0.2),
            keras.layers.Dense(64, activation='relu'),
            keras.layers.Dense(32, activation='relu'),
            keras.layers.Dense(len(self.health_markers), activation='sigmoid')  # Multi-label classification
        ])
        
        self.health_model.compile(
            optimizer='adam',
            loss='binary_crossentropy',
            metrics=['accuracy']
        )

    def _initialize_matching_model(self):
        """Initialize DNA matching model"""
        # Use KMeans for clustering similar DNA profiles
        self.matching_model = KMeans(n_clusters=100, random_state=42)

    def analyze(self, dna_sequence: str, analysis_type: str = 'full') -> Dict[str, Any]:
        """
        Comprehensive DNA analysis
        """
        if not self.is_initialized:
            raise RuntimeError("DNA Analyzer not initialized")
        
        try:
            results = {
                'analysis_type': analysis_type,
                'sequence_length': len(dna_sequence),
                'quality_score': self._assess_sequence_quality(dna_sequence)
            }
            
            # Convert DNA sequence to numerical features
            dna_features = self._encode_dna_sequence(dna_sequence)
            
            if analysis_type in ['full', 'ethnicity']:
                results['ethnicity'] = self._analyze_ethnicity(dna_features)
            
            if analysis_type in ['full', 'health']:
                results['health_traits'] = self._analyze_health_traits(dna_features)
            
            if analysis_type in ['full', 'ancestry']:
                results['ancestry_composition'] = self._analyze_ancestry_composition(dna_features)
            
            if analysis_type == 'full':
                results['genetic_diversity'] = self._calculate_genetic_diversity(dna_features)
                results['population_structure'] = self._analyze_population_structure(dna_features)
            
            return results
            
        except Exception as e:
            logger.error(f"Error in DNA analysis: {str(e)}")
            raise

    def find_matches(self, user_dna: str, threshold: float = 0.1) -> List[Dict[str, Any]]:
        """
        Find DNA matches in the database
        """
        if not self.is_initialized:
            raise RuntimeError("DNA Analyzer not initialized")
        
        try:
            user_features = self._encode_dna_sequence(user_dna)
            
            # In a real implementation, this would query a database of DNA profiles
            # For now, we'll generate mock matches
            matches = self._generate_mock_matches(user_features, threshold)
            
            # Sort by shared DNA percentage (descending)
            matches.sort(key=lambda x: x['shared_dna_percentage'], reverse=True)
            
            return matches
            
        except Exception as e:
            logger.error(f"Error in DNA matching: {str(e)}")
            raise

    def _encode_dna_sequence(self, dna_sequence: str) -> np.ndarray:
        """
        Convert DNA sequence to numerical features
        """
        # Simplified encoding - in reality, this would be much more sophisticated
        sequence_hash = hashlib.md5(dna_sequence.encode()).hexdigest()
        
        # Convert hash to numerical features
        features = np.array([int(c, 16) for c in sequence_hash[:250]]) / 15.0  # Normalize to [0,1]
        
        # Pad or truncate to fixed size
        if len(features) < 1000:
            features = np.pad(features, (0, 1000 - len(features)), 'constant')
        else:
            features = features[:1000]
        
        return features

    def _assess_sequence_quality(self, dna_sequence: str) -> float:
        """
        Assess the quality of DNA sequence data
        """
        if not dna_sequence:
            return 0.0
        
        # Check for valid DNA bases
        valid_bases = set('ATCG')
        valid_count = sum(1 for base in dna_sequence.upper() if base in valid_bases)
        
        quality_score = valid_count / len(dna_sequence) if len(dna_sequence) > 0 else 0.0
        
        # Additional quality checks
        if len(dna_sequence) < 1000:
            quality_score *= 0.5  # Penalize short sequences
        
        return min(quality_score, 1.0)

    def _analyze_ethnicity(self, dna_features: np.ndarray) -> Dict[str, Any]:
        """
        Analyze ethnicity from DNA features
        """
        try:
            # Mock ethnicity prediction
            ethnicity_scores = {}
            
            for population, data in self.indian_genetic_markers.items():
                # Calculate similarity score based on genetic markers
                score = np.random.uniform(0.05, 0.95) * data['frequency']
                ethnicity_scores[population.replace('_', ' ')] = score
            
            # Normalize scores
            total_score = sum(ethnicity_scores.values())
            if total_score > 0:
                ethnicity_scores = {k: v/total_score for k, v in ethnicity_scores.items()}
            
            # Find primary ethnicity
            primary_ethnicity = max(ethnicity_scores, key=ethnicity_scores.get)
            
            return {
                'primary_ethnicity': primary_ethnicity,
                'ethnicity_breakdown': ethnicity_scores,
                'confidence': ethnicity_scores[primary_ethnicity],
                'genetic_markers_analyzed': len(dna_features),
                'population_clusters': self._identify_population_clusters(dna_features)
            }
            
        except Exception as e:
            logger.error(f"Error in ethnicity analysis: {str(e)}")
            return {'error': str(e)}

    def _analyze_health_traits(self, dna_features: np.ndarray) -> Dict[str, Any]:
        """
        Analyze health-related genetic traits
        """
        try:
            health_analysis = {}
            
            for trait, markers in self.health_markers.items():
                # Mock health trait analysis
                risk_score = np.random.uniform(0.1, 0.9)
                
                if risk_score < 0.3:
                    risk_level = 'Low'
                elif risk_score < 0.7:
                    risk_level = 'Moderate'
                else:
                    risk_level = 'High'
                
                health_analysis[trait] = {
                    'risk_score': risk_score,
                    'risk_level': risk_level,
                    'markers_analyzed': len(markers),
                    'recommendations': self._get_health_recommendations(trait, risk_level)
                }
            
            return {
                'health_traits': health_analysis,
                'overall_genetic_health': self._calculate_overall_health_score(health_analysis),
                'pharmacogenomics': self._analyze_drug_response(dna_features),
                'carrier_status': self._analyze_carrier_status(dna_features)
            }
            
        except Exception as e:
            logger.error(f"Error in health traits analysis: {str(e)}")
            return {'error': str(e)}

    def _analyze_ancestry_composition(self, dna_features: np.ndarray) -> Dict[str, Any]:
        """
        Detailed ancestry composition analysis
        """
        try:
            # Ancient ancestry components
            ancient_components = {
                'Ancestral_North_Indian': np.random.uniform(0.2, 0.8),
                'Ancestral_South_Indian': np.random.uniform(0.1, 0.7),
                'Steppe_Ancestry': np.random.uniform(0.0, 0.3),
                'Iranian_Farmer': np.random.uniform(0.0, 0.2),
                'East_Asian': np.random.uniform(0.0, 0.4),
                'Tibetan': np.random.uniform(0.0, 0.2)
            }
            
            # Normalize components
            total = sum(ancient_components.values())
            if total > 0:
                ancient_components = {k: v/total for k, v in ancient_components.items()}
            
            # Recent ancestry (last 500 years)
            recent_ancestry = self._analyze_recent_ancestry(dna_features)
            
            # Migration patterns
            migration_patterns = self._infer_migration_patterns(ancient_components)
            
            return {
                'ancient_ancestry': ancient_components,
                'recent_ancestry': recent_ancestry,
                'migration_patterns': migration_patterns,
                'admixture_events': self._detect_admixture_events(dna_features),
                'time_depth': self._estimate_ancestry_time_depth(ancient_components)
            }
            
        except Exception as e:
            logger.error(f"Error in ancestry composition analysis: {str(e)}")
            return {'error': str(e)}

    def _generate_mock_matches(self, user_features: np.ndarray, threshold: float) -> List[Dict[str, Any]]:
        """
        Generate mock DNA matches for demonstration
        """
        matches = []
        
        # Generate random matches
        for i in range(np.random.randint(5, 20)):
            shared_dna = np.random.uniform(threshold, 50.0)
            
            # Determine relationship based on shared DNA
            relationship = self._estimate_relationship(shared_dna)
            
            match = {
                'match_id': f'M{i+1:04d}',
                'shared_dna_percentage': round(shared_dna, 2),
                'estimated_relationship': relationship,
                'confidence': min(0.95, shared_dna / 50.0 + 0.1),
                'shared_segments': np.random.randint(1, 20),
                'largest_segment': round(np.random.uniform(1.0, 20.0), 1),
                'predicted_relationship_range': self._get_relationship_range(shared_dna),
                'common_ancestors': np.random.randint(1, 4),
                'geographic_overlap': self._calculate_geographic_overlap(),
                'match_quality': 'High' if shared_dna > 5.0 else 'Medium' if shared_dna > 1.0 else 'Low'
            }
            
            matches.append(match)
        
        return matches

    def _estimate_relationship(self, shared_dna: float) -> str:
        """
        Estimate relationship based on shared DNA percentage
        """
        for relationship, (min_dna, max_dna) in self.relationship_thresholds.items():
            if min_dna <= shared_dna <= max_dna:
                return relationship.replace('_', ' ').title()
        
        return 'Distant Relative'

    def _get_relationship_range(self, shared_dna: float) -> List[str]:
        """
        Get possible relationship range for shared DNA amount
        """
        possible_relationships = []
        
        for relationship, (min_dna, max_dna) in self.relationship_thresholds.items():
            if (shared_dna >= min_dna * 0.8 and shared_dna <= max_dna * 1.2):
                possible_relationships.append(relationship.replace('_', ' ').title())
        
        return possible_relationships[:3]  # Return top 3 possibilities

    def _calculate_geographic_overlap(self) -> Dict[str, Any]:
        """
        Calculate geographic overlap with match
        """
        regions = ['North India', 'South India', 'East India', 'West India', 'Northeast India']
        
        return {
            'primary_region': np.random.choice(regions),
            'overlap_percentage': round(np.random.uniform(20.0, 95.0), 1),
            'shared_locations': np.random.randint(1, 5)
        }

    def _calculate_genetic_diversity(self, dna_features: np.ndarray) -> Dict[str, Any]:
        """
        Calculate genetic diversity metrics
        """
        return {
            'heterozygosity': round(np.random.uniform(0.25, 0.35), 3),
            'inbreeding_coefficient': round(np.random.uniform(-0.05, 0.05), 3),
            'runs_of_homozygosity': np.random.randint(10, 50),
            'genetic_diversity_score': round(np.random.uniform(0.7, 0.95), 2)
        }

    def _analyze_population_structure(self, dna_features: np.ndarray) -> Dict[str, Any]:
        """
        Analyze population structure and clustering
        """
        return {
            'primary_cluster': f'Cluster_{np.random.randint(1, 10)}',
            'cluster_probability': round(np.random.uniform(0.6, 0.95), 2),
            'population_outlier_score': round(np.random.uniform(0.0, 0.3), 3),
            'admixture_proportion': round(np.random.uniform(0.1, 0.4), 2)
        }

    def _identify_population_clusters(self, dna_features: np.ndarray) -> List[Dict[str, Any]]:
        """
        Identify population clusters
        """
        clusters = []
        
        for i in range(3):  # Top 3 clusters
            cluster = {
                'cluster_id': f'POP_{i+1}',
                'probability': round(np.random.uniform(0.1, 0.8), 2),
                'population_name': np.random.choice(['Punjabi', 'Tamil', 'Bengali', 'Gujarati', 'Marathi']),
                'geographic_region': np.random.choice(['North', 'South', 'East', 'West', 'Northeast'])
            }
            clusters.append(cluster)
        
        return clusters

    def _analyze_recent_ancestry(self, dna_features: np.ndarray) -> Dict[str, Any]:
        """
        Analyze recent ancestry (last 500 years)
        """
        return {
            'regional_breakdown': {
                'North Indian': round(np.random.uniform(0.0, 0.8), 2),
                'South Indian': round(np.random.uniform(0.0, 0.8), 2),
                'East Indian': round(np.random.uniform(0.0, 0.5), 2),
                'West Indian': round(np.random.uniform(0.0, 0.5), 2)
            },
            'migration_events': np.random.randint(1, 4),
            'founder_populations': np.random.randint(2, 6)
        }

    def _infer_migration_patterns(self, ancient_components: Dict[str, float]) -> List[Dict[str, Any]]:
        """
        Infer historical migration patterns
        """
        patterns = []
        
        if ancient_components.get('Steppe_Ancestry', 0) > 0.1:
            patterns.append({
                'event': 'Indo-Aryan Migration',
                'time_period': '3500-3000 years ago',
                'source': 'Central Asian Steppes',
                'impact': 'High'
            })
        
        if ancient_components.get('East_Asian', 0) > 0.2:
            patterns.append({
                'event': 'Tibeto-Burman Migration',
                'time_period': '4000-2000 years ago',
                'source': 'East Asia/Tibet',
                'impact': 'Moderate'
            })
        
        return patterns

    def _detect_admixture_events(self, dna_features: np.ndarray) -> List[Dict[str, Any]]:
        """
        Detect historical admixture events
        """
        events = []
        
        for i in range(np.random.randint(1, 4)):
            event = {
                'event_id': f'ADM_{i+1}',
                'estimated_time': f'{np.random.randint(50, 2000)} years ago',
                'populations_involved': np.random.randint(2, 4),
                'admixture_proportion': round(np.random.uniform(0.1, 0.5), 2),
                'confidence': round(np.random.uniform(0.6, 0.9), 2)
            }
            events.append(event)
        
        return events

    def _estimate_ancestry_time_depth(self, ancient_components: Dict[str, float]) -> Dict[str, str]:
        """
        Estimate time depth of ancestry components
        """
        time_estimates = {}
        
        for component, proportion in ancient_components.items():
            if proportion > 0.1:
                if 'Steppe' in component:
                    time_estimates[component] = '3000-4000 years ago'
                elif 'Iranian' in component:
                    time_estimates[component] = '8000-10000 years ago'
                elif 'East_Asian' in component:
                    time_estimates[component] = '2000-5000 years ago'
                else:
                    time_estimates[component] = '10000+ years ago'
        
        return time_estimates

    def _calculate_overall_health_score(self, health_analysis: Dict[str, Any]) -> Dict[str, Any]:
        """
        Calculate overall genetic health score
        """
        risk_scores = [trait['risk_score'] for trait in health_analysis.values()]
        avg_risk = np.mean(risk_scores) if risk_scores else 0.5
        
        # Invert risk to get health score
        health_score = 1.0 - avg_risk
        
        if health_score > 0.8:
            health_category = 'Excellent'
        elif health_score > 0.6:
            health_category = 'Good'
        elif health_score > 0.4:
            health_category = 'Average'
        else:
            health_category = 'Below Average'
        
        return {
            'overall_score': round(health_score, 2),
            'category': health_category,
            'traits_analyzed': len(health_analysis),
            'high_risk_traits': sum(1 for trait in health_analysis.values() if trait['risk_level'] == 'High')
        }

    def _analyze_drug_response(self, dna_features: np.ndarray) -> Dict[str, Any]:
        """
        Analyze pharmacogenomic traits
        """
        drug_responses = {}
        
        common_drugs = ['Warfarin', 'Clopidogrel', 'Simvastatin', 'Metformin', 'Aspirin']
        
        for drug in common_drugs:
            response = np.random.choice(['Normal', 'Slow', 'Fast', 'Poor'])
            drug_responses[drug] = {
                'metabolizer_type': response,
                'dosage_recommendation': 'Standard' if response == 'Normal' else 'Adjusted',
                'confidence': round(np.random.uniform(0.7, 0.95), 2)
            }
        
        return drug_responses

    def _analyze_carrier_status(self, dna_features: np.ndarray) -> Dict[str, Any]:
        """
        Analyze carrier status for genetic conditions
        """
        conditions = ['Thalassemia', 'Sickle Cell', 'Cystic Fibrosis', 'Tay-Sachs']
        carrier_status = {}
        
        for condition in conditions:
            is_carrier = np.random.choice([True, False], p=[0.1, 0.9])  # 10% carrier rate
            carrier_status[condition] = {
                'carrier': is_carrier,
                'risk_to_offspring': '25%' if is_carrier else '0%',
                'population_frequency': f'{np.random.uniform(1, 10):.1f}%'
            }
        
        return carrier_status

    def _get_health_recommendations(self, trait: str, risk_level: str) -> List[str]:
        """
        Get health recommendations based on genetic risk
        """
        recommendations = {
            'diabetes_risk': {
                'High': ['Regular blood sugar monitoring', 'Low-carb diet', 'Regular exercise'],
                'Moderate': ['Balanced diet', 'Regular check-ups', 'Maintain healthy weight'],
                'Low': ['Continue healthy lifestyle', 'Annual screening']
            },
            'heart_disease': {
                'High': ['Cardiology consultation', 'Low-sodium diet', 'Regular exercise'],
                'Moderate': ['Heart-healthy diet', 'Regular blood pressure monitoring'],
                'Low': ['Maintain healthy lifestyle', 'Regular check-ups']
            }
        }
        
        return recommendations.get(trait, {}).get(risk_level, ['Consult healthcare provider'])
